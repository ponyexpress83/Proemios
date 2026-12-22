/**
 * SEO tecnico: robots, sitemap, llms.txt, metadata e dati strutturati.
 * Si provano le funzioni che generano le risposte: nessuna rete.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import robots, { AI_SEARCH_CRAWLERS, AI_TRAINING_CRAWLERS } from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET as llms } from "@/app/llms.txt/route";
import { metadatiPagina, organizationJsonLd, webSiteJsonLd } from "@/lib/seo";

const keys = ["VERCEL_ENV", "PROEMIOS_PRODUCTION_READY", "DEMO_MODE", "ROBOTS_BLOCK_AI_TRAINING", "NEXT_PUBLIC_SITE_URL"] as const;
let saved: Array<string | undefined>;
const live = () => Object.assign(process.env, { VERCEL_ENV: "production", PROEMIOS_PRODUCTION_READY: "1" });
beforeEach(() => { saved = keys.map((k) => process.env[k]); for (const k of keys) delete process.env[k]; });
afterEach(() => { keys.forEach((k, i) => { if (saved[i] === undefined) delete process.env[k]; else process.env[k] = saved[i]; }); });
const groups = () => { const r = robots().rules; return Array.isArray(r) ? r : [r]; };
const groupOf = (agent: string) => groups().find((g) => (Array.isArray(g.userAgent) ? g.userAgent.includes(agent) : g.userAgent === agent))!;

describe("robots: closed until launch, private areas never indexed, AI search separate from AI training", () => {
  it("blocks everything on previews, demos and before the launch flag", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    process.env.VERCEL_ENV = "production";
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
    process.env.PROEMIOS_PRODUCTION_READY = "1"; process.env.VERCEL_ENV = "preview";
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(sitemap()).toEqual([]);
  });
  it("opens public pages and keeps accounts, checkout, proposals and APIs out", () => {
    live();
    const all = groupOf("*");
    expect(all.allow).toBe("/");
    for (const path of ["/api/", "/area-autore", "/spazio", "/admin", "/accedi", "/registrati", "/proposta/", "/preventivo/grazie", "/collega-preventivo"]) expect(all.disallow).toContain(path);
    expect(robots().sitemap).toBe("https://proemios.io/sitemap.xml");
  });
  it("lets AI search crawlers in like any search engine and makes training crawlers a separate switch", () => {
    live();
    expect(AI_SEARCH_CRAWLERS).toEqual(expect.arrayContaining(["OAI-SearchBot", "ChatGPT-User"]));
    expect(AI_TRAINING_CRAWLERS).toContain("GPTBot");
    expect(AI_SEARCH_CRAWLERS.some((a) => AI_TRAINING_CRAWLERS.includes(a))).toBe(false);
    expect(groupOf("OAI-SearchBot").allow).toBe("/");
    expect(groupOf("GPTBot").allow).toBe("/");
    process.env.ROBOTS_BLOCK_AI_TRAINING = "1";
    expect(groupOf("GPTBot")).toMatchObject({ disallow: "/" });
    expect(groupOf("GPTBot").allow).toBeUndefined();
    // La ricerca resta aperta anche quando l'addestramento è escluso.
    expect(groupOf("OAI-SearchBot").allow).toBe("/");
  });
});

describe("sitemap, llms.txt, metadata and structured data", () => {
  it("lists public pages once, on the canonical domain, and no private ones", () => {
    live();
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain("https://proemios.io");
    expect(urls).toEqual(expect.arrayContaining(["https://proemios.io/servizi", "https://proemios.io/preventivo", "https://proemios.io/analisi-manoscritto", "https://proemios.io/servizi/editing"]));
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) {
      expect(url.startsWith("https://proemios.io")).toBe(true);
      expect(url).not.toMatch(/\/(api|area-autore|spazio|admin|accedi|registrati|proposta)(\/|$)/);
    }
  });
  it("serves llms.txt only when the site is indexable, with public facts and no private paths", async () => {
    expect(llms().status).toBe(404);
    live();
    const res = llms();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    const text = await res.text();
    expect(text.startsWith("# Proemios")).toBe(true);
    expect(text).toContain("Smart Content S.r.l.s. Processo");
    expect(text).toContain("https://proemios.io/preventivo");
    expect(text).toContain("1.800 battute");
    expect(text).toContain("IVA esclusa");
    expect(text).not.toMatch(/area-autore|\/spazio|\/api\//);
    expect(text).toContain("https://proemios.io/blog/editing-o-correzione-bozze");
  });
  it("gives every page a canonical, unique title data and noindex when not live", () => {
    const blocked = metadatiPagina({ titolo: "Editing", descrizione: "Editing professionale del manoscritto.", path: "/servizi/editing" });
    expect(blocked.robots).toEqual({ index: false, follow: false });
    live();
    const page = metadatiPagina({ titolo: "Editing", descrizione: "Editing professionale del manoscritto.", path: "/servizi/editing" });
    expect(page.alternates?.canonical).toBe("https://proemios.io/servizi/editing");
    expect(page.robots).toEqual({ index: true, follow: true });
    expect(page.openGraph).toMatchObject({ title: "Editing · Proemios", url: "https://proemios.io/servizi/editing", locale: "it_IT" });
    expect(page.openGraph?.images).toEqual(["https://proemios.io/opengraph-image"]);
    expect(metadatiPagina({ titolo: "Area", descrizione: "Area riservata del cliente.", path: "/area-autore", noindex: true }).robots).toEqual({ index: false, follow: false });
    expect(metadatiPagina({ titolo: "Home", descrizione: "Servizi editoriali per autori." }).openGraph?.title).toBe("Proemios — Dall'idea al lettore");
  });
  it("describes the organization and the site truthfully, without ratings or reviews", () => {
    const org = organizationJsonLd(), site = webSiteJsonLd();
    expect(org).toMatchObject({ "@type": "Organization", name: "Proemios", url: "https://proemios.io" });
    expect(site).toMatchObject({ "@type": "WebSite", url: "https://proemios.io", inLanguage: "it-IT" });
    const json = JSON.stringify([org, site]);
    for (const invented of ["aggregateRating", "review", "ratingValue", "award"]) expect(json).not.toContain(invented);
  });
});
