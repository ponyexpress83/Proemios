/**
 * Azioni proposte da Ernesto: niente parte da sola. Ogni proposta ha un token
 * monouso legato a persona, azione e dati, scade in 10 minuti e viene rifiutata
 * se la trattativa è cambiata nel frattempo. L'esecuzione passa dagli stessi
 * handler (e permessi) che usa il venditore a mano.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { crmApprovals, crmDeals, ernestoActions } from "@/db/crm-schema";
import { pricingInputSchema } from "@/lib/validation";
import { computeQuote } from "@/lib/pricing";
import { audit, type Actor } from "../access";
import { json, notFound, PlatformError, readBody } from "../http";
import { dealAccess, dealUpdate } from "../crm-deals";
import { createQuoteForLead, leadNote, quoteSend } from "../crm";
import { notify } from "../crm-notify";

const TTL_MS = 10 * 60_000;
export const ACTION_KINDS = ["note", "next_action", "quote_create", "quote_send", "approval"] as const;
export type ActionKind = (typeof ACTION_KINDS)[number];

const payloads = {
  note: z.object({ body: z.string().trim().min(1).max(3000) }).strict(),
  next_action: z.object({ nextAction: z.string().trim().min(3).max(300), nextActionAt: z.string().datetime() }).strict(),
  quote_create: z.object({ input: pricingInputSchema }).strict(),
  quote_send: z.object({ quoteId: z.string().uuid() }).strict(),
  approval: z.object({ reason: z.string().trim().min(10).max(1000), quoteId: z.string().uuid().nullable() }).strict(),
} satisfies Record<ActionKind, z.ZodTypeAny>;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const internal = (body: unknown, method = "POST") => new Request("http://ernesto.internal", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

/** Riassunto leggibile di cosa succederà alla conferma, calcolato dal server. */
function describe(kind: ActionKind, payload: Record<string, unknown>) {
  switch (kind) {
    case "note": return `Aggiungere una nota alla trattativa: «${String(payload.body).slice(0, 140)}»`;
    case "next_action": return `Impostare la prossima azione «${payload.nextAction}» per il ${new Date(String(payload.nextActionAt)).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}`;
    case "quote_create": {
      const r = computeQuote(payload.input as Parameters<typeof computeQuote>[0]);
      return `Creare un preventivo dal calcolatore ufficiale: ${[...new Map(r.packages.map((p) => [p.name, p])).values()].map((p) => `${p.name} € ${p.total.toLocaleString("it-IT")}`).join(" · ")} (imponibile, listino)`;
    }
    case "quote_send": return "Inviare al cliente il link alla proposta (email transazionale dal sistema).";
    case "approval": return `Chiedere a Valerio un'eccezione: ${String(payload.reason).slice(0, 160)}`;
  }
}

/** Crea un'azione in attesa di conferma. Restituisce il token una sola volta. */
export async function proposeAction(actor: Actor, dealId: string, kind: ActionKind, raw: unknown, basis?: string) {
  const deal = await dealAccess(actor, dealId, "crm.write");
  const parsed = payloads[kind].safeParse(raw);
  if (!parsed.success) throw new PlatformError(422, "INVALID_ACTION", `Dati non validi per l'azione: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
  const payload = parsed.data as Record<string, unknown>;
  const token = randomBytes(24).toString("base64url");
  const summary = describe(kind, payload);
  const [row] = await getDb().insert(ernestoActions).values({ actorId: actor.id, dealId: deal.id, kind, payload, summary, basis: basis ?? deal.updatedAt.toISOString(), tokenHash: hash(token), expiresAt: new Date(Date.now() + TTL_MS) }).returning();
  return { id: row!.id, kind, summary, token, expiresAt: row!.expiresAt };
}

async function execute(actor: Actor, deal: typeof crmDeals.$inferSelect, kind: ActionKind, p: Record<string, unknown>) {
  switch (kind) {
    case "note":
      if (!deal.originLeadId) throw new PlatformError(409, "NO_LEAD", "La trattativa non ha una richiesta collegata per la nota.");
      return leadNote(internal({ body: `${p.body}\n— preparata con Ernesto, confermata dal venditore` }), actor, deal.originLeadId);
    case "next_action":
      return dealUpdate(internal({ nextAction: p.nextAction, nextActionAt: p.nextActionAt }, "PATCH"), actor, deal.id);
    case "quote_create":
      if (!deal.originLeadId) throw new PlatformError(409, "NO_LEAD", "La trattativa non ha una richiesta collegata per il preventivo.");
      return createQuoteForLead(internal({ input: p.input }), actor, deal.originLeadId);
    case "quote_send":
      return quoteSend(internal({}), actor, String(p.quoteId));
    case "approval": {
      const [row] = await getDb().insert(crmApprovals).values({ kind: "exception", quoteId: (p.quoteId as string | null) ?? null, dealId: deal.id, requestedBy: actor.id, payload: { reason: p.reason, via: "ernesto" } }).returning();
      return new Response(JSON.stringify({ approvalId: row!.id }), { status: 201 });
    }
  }
}

/** Conferma esplicita del venditore: token giusto, stessa persona, non scaduto, dati invariati. */
export async function decideAction(request: Request, actor: Actor, id: string) {
  if (request.method !== "POST") throw notFound();
  const body = await readBody(request, z.object({ token: z.string().min(20).max(80), decision: z.enum(["confirm", "reject"]) }).strict());
  const db = getDb();
  // Riserva atomica: una sola conferma passa anche con due clic contemporanei.
  const [claimed] = await db.update(ernestoActions).set({ status: "running", decidedAt: new Date() }).where(and(eq(ernestoActions.id, id), eq(ernestoActions.actorId, actor.id), eq(ernestoActions.status, "pending"))).returning();
  if (!claimed) throw new PlatformError(409, "ACTION_USED", "Questa azione non è più disponibile: è già stata decisa, è scaduta o non è tua.");
  const fail = async (status: string, code: string, message: string, http = 409) => {
    await db.update(ernestoActions).set({ status, result: { code } }).where(eq(ernestoActions.id, id));
    throw new PlatformError(http, code, message);
  };
  const a = Buffer.from(hash(body.token)), b = Buffer.from(claimed.tokenHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) await fail("rejected", "BAD_TOKEN", "Conferma non valida.", 403);
  if (body.decision === "reject") {
    await db.update(ernestoActions).set({ status: "rejected" }).where(eq(ernestoActions.id, id));
    await audit(actor, "ernesto.action_rejected", "deal", claimed.dealId ?? undefined, { action: id, kind: claimed.kind });
    return json({ ok: true, status: "rejected" });
  }
  if (claimed.expiresAt.getTime() < Date.now()) await fail("expired", "ACTION_EXPIRED", "La proposta di Ernesto è scaduta: chiedila di nuovo.");
  if (!claimed.dealId) await fail("failed", "NO_DEAL", "Azione senza trattativa.");
  const deal = await dealAccess(actor, claimed.dealId!, "crm.write");
  if (deal.updatedAt.toISOString() !== claimed.basis) await fail("stale", "DATA_CHANGED", "La trattativa è cambiata dopo la proposta: Ernesto deve rivalutarla.");
  let response: Response;
  try {
    response = await execute(actor, deal, claimed.kind as ActionKind, claimed.payload as Record<string, unknown>);
  } catch (error) {
    await db.update(ernestoActions).set({ status: "failed", result: { code: error instanceof PlatformError ? error.code : "ERROR" } }).where(eq(ernestoActions.id, id));
    throw error;
  }
  const result = await response.clone().json().catch(() => ({}));
  await db.update(ernestoActions).set({ status: "executed", result: { status: response.status } }).where(eq(ernestoActions.id, id));
  await audit(actor, "ernesto.action_confirmed", "deal", deal.id, { action: id, kind: claimed.kind });
  if (claimed.kind === "approval") {
    const { memberships } = await import("@/db/platform-schema");
    const owners = await db.select({ userId: memberships.userId }).from(memberships).where(and(eq(memberships.role, "owner"), eq(memberships.active, true)));
    await db.transaction(async (tx) => { for (const o of owners) if (o.userId !== actor.id) await notify(tx, o.userId, "approval_requested", { key: `ernesto:${id}`, title: "Richiesta di eccezione", body: String((claimed.payload as { reason?: string }).reason ?? "").slice(0, 200), href: "/spazio?vista=approvazioni" }); });
  }
  return json({ ok: true, status: "executed", result });
}

/** Azioni in attesa del venditore su una trattativa (senza token). */
export async function pendingActions(actor: Actor, dealId: string) {
  return getDb().select({ id: ernestoActions.id, kind: ernestoActions.kind, summary: ernestoActions.summary, status: ernestoActions.status, expiresAt: ernestoActions.expiresAt, createdAt: ernestoActions.createdAt }).from(ernestoActions).where(and(eq(ernestoActions.actorId, actor.id), eq(ernestoActions.dealId, dealId)));
}
