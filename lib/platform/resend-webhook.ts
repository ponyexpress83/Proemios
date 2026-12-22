/**
 * Notifiche di Resend (consegnata, in ritardo, rimbalzata, bloccata, segnalata
 * come spam) collegate all'outbox tramite l'id del messaggio.
 *
 * - Firma Svix verificata con RESEND_WEBHOOK_SECRET; richieste più vecchie di 5
 *   minuti rifiutate; ogni notifica (svix-id) si applica una volta sola.
 * - Un'email non consegnata avvisa chi gestisce i collegamenti e chi segue la
 *   richiesta; una segnalazione di spam revoca anche le promozioni.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { emailOutbox, leadActivities, leadOwnership, webhookEvents } from "@/db/platform-schema";
import { changeConsent } from "./consent";
import { notifyIntegrations } from "./crm-notify";
import { PlatformError } from "./http";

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

const STATUS: Record<string, string> = { "email.delivered": "delivered", "email.delivery_delayed": "delayed", "email.bounced": "bounced", "email.failed": "bounced", "email.suppressed": "bounced", "email.complained": "complained" };
const PROBLEM: Record<string, string> = { "email.bounced": "Rimbalzata", "email.failed": "Invio non riuscito", "email.suppressed": "Bloccata da Resend dopo un problema precedente", "email.complained": "Segnalata come spam dal destinatario" };
type ResendEvent = { type?: string; created_at?: string; data?: { email_id?: string; bounce?: { message?: string }; failed?: { reason?: string }; suppressed?: { message?: string } } };

/** Applica una notifica verificata. `deliveryId` è lo svix-id: la stessa notifica ripetuta non cambia niente. */
export async function applyResendEvent(event: ResendEvent, deliveryId: string, now = new Date()) {
  const type = event.type ?? "", status = STATUS[type], providerId = event.data?.email_id;
  if (!status || !providerId) return { ignored: true };
  const problem = PROBLEM[type];
  const outcome = await getDb().transaction(async (tx) => {
    const [first] = await tx.insert(webhookEvents).values({ eventId: `resend:${deliveryId}`, type: `resend.${type}` }).onConflictDoNothing().returning();
    if (!first) return { duplicate: true };
    const [mail] = await tx.select().from(emailOutbox).where(eq(emailOutbox.providerId, providerId)).for("update");
    if (!mail) {
      // La notifica può arrivare prima che l'invio sia registrato: per un minuto si chiede a Resend di ripeterla.
      if (event.created_at && now.getTime() - Date.parse(event.created_at) < 60_000) throw new PlatformError(503, "MAIL_NOT_RECORDED_YET", "Email non ancora registrata: riprovare.");
      await tx.update(webhookEvents).set({ status: "unmatched" }).where(eq(webhookEvents.eventId, `resend:${deliveryId}`));
      return { unmatched: true };
    }
    const reason = event.data?.bounce?.message ?? event.data?.failed?.reason ?? event.data?.suppressed?.message;
    const lastError = problem ? `${problem}${reason ? `: ${reason.slice(0, 200)}` : ""}` : null;
    // Le notifiche arrivano in ordine sparso: un problema non si cancella con una consegna, una consegna non torna «in ritardo».
    const from = problem ? undefined : inArray(emailOutbox.status, status === "delayed" ? ["accepted", "delayed"] : ["accepted", "delayed", "delivered"]);
    const [changed] = await tx.update(emailOutbox).set({ status, ...(lastError ? { lastError } : {}) }).where(and(eq(emailOutbox.id, mail.id), from)).returning({ id: emailOutbox.id });
    // Un avviso che rimbalza non ne genera un altro.
    if (!problem || mail.status === status || mail.eventKey.startsWith("crm:mail_problem:")) return { updated: changed ? 1 : 0, status };
    const [lead] = await tx.select({ id: leads.id, owner: leadOwnership.assignedTo }).from(leads).leftJoin(leadOwnership, eq(leadOwnership.leadId, leads.id)).where(eq(leads.email, mail.recipient.toLowerCase())).orderBy(desc(leads.createdAt)).limit(1);
    if (lead) await tx.insert(leadActivities).values({ leadId: lead.id, kind: "email", channel: "email", direction: "outbound", body: `${lastError} · «${mail.subject}»`, outcome: status });
    await notifyIntegrations(tx, "mail_problem", { key: mail.id, title: status === "complained" ? "Email segnalata come spam" : "Email non consegnata", body: `«${mail.subject}»: ${lastError}. ${lead ? "Contatta la persona in un altro modo." : "Controlla l'indirizzo del destinatario."}`, href: lead ? `/spazio?lead=${lead.id}` : "/spazio?tab=crm-settings&section=diagnostics" }, [lead?.owner]);
    return { updated: 1, status, complaintFrom: status === "complained" ? mail.recipient : null };
  });
  const { complaintFrom, ...result } = { complaintFrom: null, ...outcome };
  // Chi segnala spam non vuole promozioni: la revoca passa dal registro, come le altre.
  if (complaintFrom) await changeConsent({ email: complaintFrom, purpose: "marketing", channel: "all", status: "revoked", source: "segnalazione-spam" });
  return result;
}
