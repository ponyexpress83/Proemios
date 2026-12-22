/**
 * Collegamento verificabile persona del team ↔ responsabile (owner) HubSpot.
 * proemios_user_id → portale autorizzato → hubspot_owner_id, verificato con
 * l'API Owners (mai con lo userId HubSpot); l'email serve solo a suggerire.
 * Ogni modifica passa da un amministratore e finisce nel registro.
 */
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { user } from "@/db/auth-schema";
import { crmHubspotOwners } from "@/db/crm-schema";
import { memberships } from "@/db/platform-schema";
import { authorizedPortalId, createHubSpotClient, HubSpotError, inspectHubSpot, ownerIdByEmail, type HubSpotFetch } from "./hubspot";
import { can } from "./permissions";
import { audit, demand, demandRecent, type Actor } from "./access";
import { forbidden, json, notFound, PlatformError, readBody } from "./http";

let fetchImpl: HubSpotFetch | undefined;
/** Solo per i test: HubSpot simulato. */
export function setHubSpotOwnersFetch(f: HubSpotFetch | undefined) {
  fetchImpl = f;
  readiness = null;
}
let readiness: { at: number; value: Awaited<ReturnType<typeof inspectHubSpot>> } | null = null;
/** Controllo in sola lettura del portale per la diagnostica. Un esito riuscito vale cinque minuti; un errore si ricontrolla subito. */
export async function hubSpotReadiness() {
  if (!readiness || Date.now() - readiness.at > 5 * 60_000) readiness = { at: Date.now(), value: await inspectHubSpot(client()) };
  return readiness.value;
}

function client() {
  const token = process.env.HUBSPOT_ACCESS_TOKEN?.trim();
  if (!token) throw new PlatformError(409, "HUBSPOT_NOT_CONFIGURED", "HubSpot non è collegato: manca il token dell'app privata.");
  if (!authorizedPortalId()) throw new PlatformError(409, "HUBSPOT_PORTAL_MISSING", "Dichiarare HUBSPOT_PORTAL_ID (il portale Proemios) prima di collegare i responsabili.");
  return createHubSpotClient(token, fetchImpl);
}

/** Owner HubSpot verificato e attivo per una persona, solo sul portale autorizzato. */
export async function mappedOwnerId(userId: string | null | undefined) {
  const portal = authorizedPortalId();
  if (!userId || !portal) return null;
  const [row] = await getDb().select({ ownerId: crmHubspotOwners.ownerId }).from(crmHubspotOwners).where(and(eq(crmHubspotOwners.userId, userId), eq(crmHubspotOwners.portalId, portal), eq(crmHubspotOwners.active, true)));
  return row?.ownerId ?? null;
}

function canRead(actor: Actor) {
  return can(actor.grants, "role.manage") || can(actor.grants, "integrations.manage");
}

/** Elenco: persone del team (non autori) con il loro collegamento e lo stato. */
export async function hubspotOwnersCollection(request: Request, actor: Actor) {
  if (request.method !== "GET") throw notFound();
  if (!canRead(actor)) throw forbidden();
  const portal = authorizedPortalId();
  const people = await getDb().selectDistinct({ id: user.id, name: user.name, email: user.email }).from(memberships).innerJoin(user, eq(user.id, memberships.userId)).where(and(eq(memberships.active, true)));
  const staff = [];
  for (const p of people) {
    const roles = await getDb().select({ role: memberships.role }).from(memberships).where(and(eq(memberships.userId, p.id), eq(memberships.active, true)));
    if (roles.every((r) => r.role === "author")) continue;
    staff.push({ ...p, roles: roles.map((r) => r.role) });
  }
  const rows = await getDb().select().from(crmHubspotOwners);
  return json({
    portal: { authorized: portal, configured: Boolean(process.env.HUBSPOT_ACCESS_TOKEN?.trim()) },
    people: staff.map((p) => {
      const m = rows.find((r) => r.userId === p.id);
      return { ...p, mapping: m ? { ownerId: m.ownerId, ownerEmail: m.ownerEmail, portalId: m.portalId, active: m.active, verifiedAt: m.verifiedAt, otherPortal: m.portalId !== portal } : null };
    }),
  });
}

const mappingInput = z.object({ ownerId: z.string().trim().regex(/^\d{1,20}$/, "Id del responsabile HubSpot non valido") }).strict();

/** GET: suggerimento per email (solo aiuto) · PUT: collega con verifica · DELETE: disattiva (la riga resta). */
export async function hubspotOwnerMapping(request: Request, actor: Actor, userId: string) {
  if (request.method === "GET") {
    if (!canRead(actor)) throw forbidden();
    const [person] = await getDb().select({ email: user.email }).from(user).where(eq(user.id, userId));
    if (!person) throw notFound();
    return json({ suggestion: await ownerIdByEmail(client(), person.email), note: "Suggerimento per email: va confermato da un amministratore." });
  }
  if (request.method !== "PUT" && request.method !== "DELETE") throw notFound();
  demand(actor, "role.manage");
  demandRecent(actor);
  const staff = await getDb().select({ role: memberships.role }).from(memberships).where(and(eq(memberships.userId, userId), eq(memberships.active, true)));
  if (!staff.some((m) => m.role !== "author")) throw new PlatformError(422, "NOT_STAFF", "Si collegano a HubSpot solo le persone del team.");
  if (request.method === "DELETE") {
    const [row] = await getDb().update(crmHubspotOwners).set({ active: false, updatedBy: actor.id, updatedAt: new Date() }).where(eq(crmHubspotOwners.userId, userId)).returning();
    if (!row) throw notFound();
    await audit(actor, "hubspot.owner_unlinked", "user", userId, { portalId: row.portalId, ownerId: row.ownerId });
    return json({ ok: true });
  }
  const body = await readBody(request, mappingInput);
  const portal = authorizedPortalId()!;
  let owner: { id: string; email?: string; archived?: boolean };
  try {
    owner = await client().call("GET", `/crm/v3/owners/${body.ownerId}?idProperty=id`);
  } catch (error) {
    if (error instanceof HubSpotError && error.status === 404) throw new PlatformError(422, "OWNER_NOT_FOUND", "Nessun responsabile con questo id nel portale autorizzato.");
    if (error instanceof HubSpotError && error.status === 412) throw new PlatformError(409, "HUBSPOT_WRONG_PORTAL", error.message);
    throw error;
  }
  if (String(owner.id) !== body.ownerId || owner.archived) throw new PlatformError(422, "OWNER_NOT_ACTIVE", "Il responsabile HubSpot non è attivo.");
  const taken = await getDb().select({ userId: crmHubspotOwners.userId }).from(crmHubspotOwners).where(and(eq(crmHubspotOwners.portalId, portal), eq(crmHubspotOwners.ownerId, body.ownerId)));
  if (taken.some((t) => t.userId !== userId)) throw new PlatformError(409, "OWNER_TAKEN", "Questo responsabile HubSpot è già collegato a un'altra persona.");
  const values = { portalId: portal, ownerId: body.ownerId, ownerEmail: owner.email ?? null, active: true, verifiedAt: new Date(), updatedBy: actor.id, updatedAt: new Date() };
  await getDb().insert(crmHubspotOwners).values({ userId, ...values }).onConflictDoUpdate({ target: crmHubspotOwners.userId, set: values });
  await audit(actor, "hubspot.owner_linked", "user", userId, { portalId: portal, ownerId: body.ownerId });
  return json({ ok: true, ownerId: body.ownerId, ownerEmail: owner.email ?? null });
}
