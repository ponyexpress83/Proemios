import { route, json, PlatformError, unavailable } from "@/lib/platform/http";
import { applyResendEvent, verifySvix } from "@/lib/platform/resend-webhook";
export const runtime = "nodejs";
/** Webhook Resend: firma Svix, corpo massimo 256 KB, ogni notifica applicata una volta sola. */
export const POST = route(async (request) => {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret || !process.env.DATABASE_URL) throw unavailable();
  const raw = await request.text();
  if (raw.length > 256_000) throw new PlatformError(413, "TOO_LARGE", "Richiesta troppo grande.");
  if (!verifySvix(raw, request.headers, secret)) throw new PlatformError(401, "INVALID_SIGNATURE", "Firma non valida.");
  let event: unknown;
  try { event = JSON.parse(raw); } catch { throw new PlatformError(400, "INVALID_JSON", "Corpo non valido."); }
  return json(await applyResendEvent((event ?? {}) as Parameters<typeof applyResendEvent>[0], request.headers.get("svix-id")!));
});
