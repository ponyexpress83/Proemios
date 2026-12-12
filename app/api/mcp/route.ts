import { handleMcpRequest, mcpEnabled } from "@/lib/mcp/server";
import { limitRequest, requestIdentity } from "@/lib/platform/rate-limit";
import { PlatformError } from "@/lib/platform/http";
import { verificaLimite } from "@/lib/rate-limit";

/**
 * Endpoint MCP pubblico e in sola lettura (catalogo, stima, guide). Spento
 * finché MCP_ENABLED non vale 1. Nessuna autenticazione: non espone dati
 * personali e non scrive nulla. Limite: 120 richieste l'ora per indirizzo.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request) {
  if (!mcpEnabled()) return new Response("Not found", { status: 404 });
  const who = requestIdentity(request);
  try {
    await limitRequest("mcp", who, 120, 3600);
  } catch (error) {
    if (error instanceof PlatformError && error.status === 429) return Response.json({ jsonrpc: "2.0", error: { code: -32000, message: "Troppe richieste. Riprova più tardi." }, id: null }, { status: 429, headers: { "retry-after": "600" } });
    // Database non raggiungibile: il limite in memoria basta per uno strumento che non scrive nulla.
    if (!verificaLimite(`mcp:${who}`, 2000).consentito) return Response.json({ jsonrpc: "2.0", error: { code: -32000, message: "Troppe richieste. Riprova più tardi." }, id: null }, { status: 429 });
  }
  return handleMcpRequest(request);
}
export { handle as GET, handle as POST, handle as DELETE };
