import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { PlatformError, checkMutationOrigin, json, readBody, unavailable } from "./http";
import { limitRequest, requestIdentity } from "./rate-limit";
import { changeConsent, consentState, promotionalAllowed, requestContactAllowed, verifyPreferenceToken, type ConsentState } from "./consent";

/**
 * Pagina delle preferenze raggiunta dal link firmato nelle email: nessun
 * accesso richiesto, nessun dato personale nell'URL. Mostra solo le scelte
 * (mai nome completo, telefono o testi della richiesta) e le cambia per tutte
 * le richieste della stessa persona.
 */
async function personFor(token: string) {
  const leadId = verifyPreferenceToken(token);
  if (!leadId) throw new PlatformError(400, "INVALID_LINK", "Link non valido o scaduto. Scrivici e provvediamo noi.");
  const [lead] = await getDb().select({ email: leads.email }).from(leads).where(eq(leads.id, leadId));
  if (!lead) throw new PlatformError(400, "INVALID_LINK", "Link non valido o scaduto. Scrivici e provvediamo noi.");
  const email = lead.email.toLowerCase();
  const withPhone = await getDb().select({ telefono: leads.telefono }).from(leads).where(eq(leads.email, email)).orderBy(desc(leads.createdAt));
  return { email, hasPhone: withPhone.some((l) => Boolean(l.telefono)) };
}
function view(state: ConsentState, hasPhone: boolean) {
  return {
    marketingEmail: promotionalAllowed(state, "email"),
    marketingWhatsapp: promotionalAllowed(state, "whatsapp"),
    callbackPhone: requestContactAllowed(state, "phone"),
    opposed: state.opposed,
    doNotContact: state.doNotContact,
    hasPhone,
    // Email mascherata: basta a riconoscersi, non espone l'indirizzo intero.
    emailHint: "",
  };
}
function mask(email: string) {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 2)}${"•".repeat(Math.max(1, Math.min(6, user.length - 2)))}@${domain}`;
}
export async function preferencesEndpoint(request: Request) {
  if (!process.env.DATABASE_URL) throw unavailable();
  await limitRequest("preferences", requestIdentity(request), 30, 3600);
  if (request.method === "GET") {
    const token = new URL(request.url).searchParams.get("t")?.slice(0, 200) ?? "";
    const person = await personFor(token);
    return json({ ...view(await consentState(person.email), person.hasPhone), emailHint: mask(person.email) });
  }
  if (request.method !== "POST") throw new PlatformError(405, "METHOD", "Metodo non supportato.");
  checkMutationOrigin(request);
  const body = await readBody(request, z.object({
    t: z.string().min(10).max(200),
    action: z.enum(["save", "oppose", "stop"]),
    marketingEmail: z.boolean().optional(),
    marketingWhatsapp: z.boolean().optional(),
    callbackPhone: z.boolean().optional(),
  }).strict());
  const person = await personFor(body.t);
  const source = "preferenze";
  if (body.action === "oppose") await changeConsent({ email: person.email, purpose: "marketing", channel: "all", status: "opposed", source });
  else if (body.action === "stop") {
    await changeConsent({ email: person.email, purpose: "marketing", channel: "all", status: "revoked", source });
    await changeConsent({ email: person.email, purpose: "contact_request", channel: "all", status: "revoked", source });
  } else {
    const current = view(await consentState(person.email), person.hasPhone);
    if (body.marketingEmail !== undefined && body.marketingEmail !== current.marketingEmail)
      await changeConsent({ email: person.email, purpose: "marketing", channel: "email", status: body.marketingEmail ? "granted" : "revoked", source });
    if (body.marketingWhatsapp !== undefined && body.marketingWhatsapp !== current.marketingWhatsapp && (person.hasPhone || !body.marketingWhatsapp))
      await changeConsent({ email: person.email, purpose: "marketing", channel: "whatsapp", status: body.marketingWhatsapp ? "granted" : "revoked", source });
    if (body.callbackPhone !== undefined && body.callbackPhone !== current.callbackPhone && (person.hasPhone || !body.callbackPhone))
      await changeConsent({ email: person.email, purpose: "contact_request", channel: "phone", status: body.callbackPhone ? "granted" : "revoked", source });
  }
  return json({ ...view(await consentState(person.email), person.hasPhone), emailHint: mask(person.email) });
}
