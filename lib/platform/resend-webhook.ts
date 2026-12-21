/**
 * Notifiche di Resend (consegnata, rimbalzata, segnalata come spam) collegate
 * all'outbox tramite l'id del messaggio. Firma Svix verificata con
 * RESEND_WEBHOOK_SECRET; richieste più vecchie di 5 minuti rifiutate.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { emailOutbox } from "@/db/platform-schema";

export function verifySvix(raw: string, headers: Headers, secret: string, now = Date.now()): boolean {
  const id = headers.get("svix-id"), timestamp = headers.get("svix-timestamp"), signature = headers.get("svix-signature");
  if (!id || !timestamp || !signature || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${raw}`).digest();
  return signature.split(" ").some((part) => {
    const [version, value] = part.split(",");
    if (version !== "v1" || !value) return false;
    const given = Buffer.from(value, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

const STATUS: Record<string, string> = { "email.delivered": "delivered", "email.bounced": "bounced", "email.complained": "complained", "email.delivery_delayed": "delayed" };
/** Aggiorna lo stato dell'email. Un rimbalzo o una segnalazione non vengono sovrascritti da notifiche successive. */
export async function applyResendEvent(event: { type?: string; data?: { email_id?: string; bounce?: { message?: string } } }) {
  const status = event.type ? STATUS[event.type] : undefined;
  const providerId = event.data?.email_id;
  if (!status || !providerId) return { ignored: true };
  const final = ["bounced", "complained"];
  const rows = await getDb()
    .update(emailOutbox)
    .set({ status, ...(status === "bounced" ? { lastError: `Rimbalzata${event.data?.bounce?.message ? `: ${event.data.bounce.message.slice(0, 200)}` : ""}` } : status === "complained" ? { lastError: "Segnalata come spam dal destinatario" } : {}) })
    .where(and(eq(emailOutbox.providerId, providerId), final.includes(status) ? undefined : inArray(emailOutbox.status, ["accepted", "delayed", "delivered"])))
    .returning({ id: emailOutbox.id });
  return { updated: rows.length, status };
}
