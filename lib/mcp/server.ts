/**
 * Server MCP di Proemios: tre strumenti informativi in sola lettura, costruiti
 * sull'SDK ufficiale. Ogni richiesta ha un server e un trasporto propri
 * (nessuna sessione, nessuno stato): adatto a una funzione serverless.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { BRAND } from "@/config/brand";
import { editorialServices_, estimateInputShape, estimateQuote, guidanceInputShape, publishingGuidance } from "./tools";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
const reply = <T extends Record<string, unknown>>(result: T) => ({ content: [{ type: "text" as const, text: JSON.stringify(result) }], structuredContent: result });

const serviceShape = z.object({ slug: z.string(), name: z.string(), description: z.string(), includes: z.array(z.string()), priceFrom: z.number().nullable(), priceTo: z.number().nullable(), url: z.string() });
const packageShape = z.object({ tier: z.string(), name: z.string(), recommended: z.boolean(), total: z.number(), deposit: z.number(), lineItems: z.array(z.object({ label: z.string(), amount: z.number() })), includes: z.array(z.string()), excludes: z.array(z.string()) });

export function createMcpServer() {
  const server = new McpServer({ name: "proemios", title: BRAND.name, version: "1.0.0" }, { instructions: "Strumenti informativi di Proemios, servizi editoriali per autori. Solo lettura: non salvano dati e non ricevono manoscritti. I prezzi sono stime a listino, IVA esclusa; il preventivo definitivo e l'acquisto avvengono sul sito." });
  server.registerTool("get_editorial_services", {
    title: "Servizi editoriali di Proemios",
    description: "Elenco dei servizi editoriali di Proemios con descrizione, cosa includono, fascia di prezzo pubblica quando esiste e link alla pagina. Da usare quando l'utente chiede cosa offre Proemios o quale servizio fa al caso suo.",
    outputSchema: { brand: z.string(), priceNote: z.string(), services: z.array(serviceShape), quoteUrl: z.string() },
    annotations: READ_ONLY,
  }, async () => reply(editorialServices_()));
  server.registerTool("estimate_editorial_quote", {
    title: "Stima di un preventivo editoriale",
    description: "Calcola una stima a listino per un progetto editoriale (editing, correzione di bozze, impaginazione, EPUB, copertina, pubblicazione) e restituisce tre pacchetti a confronto con le voci di costo. Usa lo stesso motore dei prezzi del sito. Non è un'offerta vincolante e non salva nulla. Non inviare il testo del manoscritto: basta il numero di parole.",
    inputSchema: estimateInputShape,
    outputSchema: { priceNote: z.string(), length: z.string(), binding: z.boolean(), reviewNote: z.string(), packages: z.array(packageShape), quoteUrl: z.string() },
    annotations: READ_ONLY,
  }, async (args) => reply(estimateQuote(args)));
  server.registerTool("get_publishing_guidance", {
    title: "Guide su pubblicazione ed editing",
    description: "Guide pubblicate da Proemios su editing, ISBN, Amazon KDP, impaginazione, costi e pubblicazione, con titolo, descrizione e link. Con un argomento restituisce quelle pertinenti.",
    inputSchema: guidanceInputShape,
    outputSchema: { guides: z.array(z.object({ title: z.string(), description: z.string(), category: z.string(), url: z.string() })), matched: z.boolean(), note: z.string() },
    annotations: READ_ONLY,
  }, async (args) => reply(publishingGuidance(args)));
  return server;
}

export function mcpEnabled() {
  return process.env.MCP_ENABLED === "1";
}
/** Gestisce una richiesta MCP su HTTP (Streamable HTTP, risposte JSON, senza sessioni). */
export async function handleMcpRequest(request: Request): Promise<Response> {
  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: 64 * 1024 });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    // In modalità JSON la risposta è già completa: si può chiudere subito.
    await server.close().catch(() => undefined);
  }
}
