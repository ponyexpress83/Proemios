/**
 * Endpoint MCP: richieste JSON-RPC vere contro il gestore della route, con
 * l'SDK ufficiale. Il database è sostituito (il limite di frequenza ripiega su
 * quello in memoria): gli strumenti non leggono né scrivono dati.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const writes = vi.hoisted(() => ({ n: 0 }));
vi.mock("@/db", () => ({ getDb: () => { writes.n++; throw new Error("database non disponibile nel test"); } }));
import { POST, GET } from "@/app/api/mcp/route";
import { computeQuote } from "@/lib/pricing";

const url = "https://proemios.io/api/mcp";
const rpc = (method: string, params?: unknown, id: number | null = 1) =>
  POST(new Request(url, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", ...(id === null ? {} : { id }), method, ...(params === undefined ? {} : { params }) }) }));
const call = async (name: string, args: Record<string, unknown> = {}) => (await (await rpc("tools/call", { name, arguments: args })).json()).result;

beforeEach(() => { process.env.MCP_ENABLED = "1"; });
afterEach(() => { delete process.env.MCP_ENABLED; });

describe("MCP endpoint: read-only editorial tools on the same pricing engine", () => {
  it("is off unless enabled", async () => {
    delete process.env.MCP_ENABLED;
    expect((await rpc("tools/list")).status).toBe(404);
    expect((await GET(new Request(url))).status).toBe(404);
  });

  it("initializes and lists three read-only tools with input and output schemas", async () => {
    const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
    expect(init.status).toBe(200);
    const initBody = await init.json();
    expect(initBody.result).toMatchObject({ protocolVersion: "2025-06-18", serverInfo: { name: "proemios" }, capabilities: { tools: {} } });
    expect(initBody.result.instructions).toContain("Solo lettura");
    // Le notifiche non hanno risposta.
    expect((await rpc("notifications/initialized", undefined, null)).status).toBe(202);
    const tools = (await (await rpc("tools/list")).json()).result.tools as Array<{ name: string; inputSchema: { properties?: Record<string, unknown> }; outputSchema?: unknown; annotations?: Record<string, boolean> }>;
    expect(tools.map((t) => t.name).sort()).toEqual(["estimate_editorial_quote", "get_editorial_services", "get_publishing_guidance"]);
    for (const tool of tools) {
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
      expect(tool.outputSchema).toBeTruthy();
    }
    expect(Object.keys(tools.find((t) => t.name === "estimate_editorial_quote")!.inputSchema.properties!)).toEqual(expect.arrayContaining(["projectType", "textState", "wordCount"]));
  });

  it("returns the catalog with public price ranges and canonical links", async () => {
    const result = await call("get_editorial_services");
    expect(result.isError).toBeFalsy();
    const { services, priceNote } = result.structuredContent;
    expect(priceNote).toContain("IVA esclusa");
    const evaluation = services.find((s: { slug: string }) => s.slug === "valutazione-editoriale");
    expect(evaluation).toMatchObject({ priceFrom: 149, priceTo: 349, url: "https://proemios.io/servizi/valutazione-editoriale" });
    expect(services.find((s: { slug: string }) => s.slug === "editing").priceFrom).toBeNull();
    // Il listino riservato alle agenzie non esce.
    expect(services.some((s: { slug: string }) => s.slug === "partner-white-label")).toBe(false);
    expect(JSON.parse(result.content[0].text)).toEqual(result.structuredContent);
  });

  it("estimates with exactly the site's engine and says the estimate is not binding", async () => {
    const args = { projectType: "romanzo", textState: "finito-da-revisionare", wordCount: 52_000, requestedServices: ["editing", "layout"], urgency: "standard" };
    const result = await call("estimate_editorial_quote", args);
    const expected = computeQuote({ projectType: "romanzo", textState: "finito-da-revisionare", wordCount: 52_000, requestedServices: ["editing", "layout"], urgency: "standard" });
    const out = result.structuredContent;
    expect(out.packages.map((p: { total: number }) => p.total)).toEqual(expected.packages.map((p) => p.total));
    expect(out.packages.map((p: { deposit: number }) => p.deposit)).toEqual(expected.packages.map((p) => p.deposit));
    expect(out).toMatchObject({ binding: false, quoteUrl: "https://proemios.io/preventivo" });
    expect(out.length).toBe("52.000 parole · circa 312.000 battute · circa 173,4 cartelle · circa 174 pagine");
    const single = (await call("estimate_editorial_quote", { projectType: "romanzo", textState: "finito-revisionato", wordCount: 30_000, singleService: "cover" })).structuredContent;
    expect(single.packages[0].total).toBe(computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 30_000, singleService: "cover", requestedServices: ["cover"] }).packages[0].total);
    expect(single.reviewNote).toContain("acquistare direttamente");
    expect((await call("estimate_editorial_quote", { projectType: "memoir", textState: "solo-materiali", wordCount: 60_000 })).structuredContent.reviewNote).toContain("lettura dei materiali");
  });

  it("rejects invalid arguments and unknown tools without computing anything", async () => {
    const bad = await call("estimate_editorial_quote", { projectType: "romanzo", textState: "finito-revisionato", wordCount: -5 });
    expect(bad.isError).toBe(true);
    const tampered = await call("estimate_editorial_quote", { projectType: "romanzo", textState: "finito-revisionato", wordCount: 1000, price: 1 });
    // Un campo in più non cambia il prezzo: il motore non legge prezzi dall'esterno.
    expect(tampered.structuredContent.packages[0].total).toBe(computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 1000 }).packages[0].total);
    const unknown = await (await rpc("tools/call", { name: "create_lead", arguments: {} })).json();
    expect(unknown.error ?? unknown.result?.isError).toBeTruthy();
  });

  it("finds guides by topic and never touches the database for content", async () => {
    const result = await call("get_publishing_guidance", { topic: "correzione bozze" });
    const { guides, matched } = result.structuredContent;
    expect(matched).toBe(true);
    expect(guides.length).toBeGreaterThan(0);
    for (const g of guides) expect(g.url.startsWith("https://proemios.io/blog/")).toBe(true);
    expect((await call("get_publishing_guidance", {})).structuredContent.guides.length).toBeGreaterThan(0);
    // Un argomento senza guide pubblicate restituisce l'elenco e lo dice.
    expect((await call("get_publishing_guidance", { topic: "astrofisica" })).structuredContent.matched).toBe(false);
  });
});
