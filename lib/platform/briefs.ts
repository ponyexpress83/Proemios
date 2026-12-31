/**
 * Fascicolo del progetto (Prompt 06B §6): il briefing operativo che autore e
 * responsabile di produzione compilano insieme dopo l'acquisto.
 *
 * - Parte già compilato dal preventivo: il cliente non riscrive ciò che ha dato.
 * - I dati contrattuali (servizio, importi, tempi, modalità AI) si leggono dal
 *   contratto e qui non si modificano: il fascicolo dettaglia l'esecuzione.
 * - Ogni salvataggio è una versione nuova con blocco ottimistico; un
 *   salvataggio su una versione superata riceve un conflitto.
 * - Approva solo chi ha `project.assign` (responsabile di produzione,
 *   amministratore, titolare). Nessuna lavorazione AI parte senza fascicolo
 *   approvato; una modifica dopo l'approvazione lo rimette da approvare.
 */
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { leadActivities, projectBriefs, projects, notifications, type BriefStatus } from "@/db/platform-schema";
import { quotes } from "@/db/schema";
import { audit, projectAccess, type Actor } from "./access";
import { can } from "./permissions";
import { json, notFound, PlatformError, readBody } from "./http";
import { projectContract } from "./documents/service";

const field = z.string().trim().max(4000);
/** Campi comuni e specifici per servizio. Solo testo: niente HTML, niente file (gli allegati passano dal Vault). */
export const BRIEF_FIELDS = {
  titoloProvvisorio: "Titolo provvisorio",
  genere: "Tipologia e genere",
  obiettivo: "Obiettivo del libro",
  pianoConcordato: "Piano concordato con il team (puoi integrare o precisare)",
  pubblico: "Pubblico",
  materiali: "Materiali disponibili",
  riferimenti: "Riferimenti e libri modello",
  stileTono: "Stile e tono",
  voce: "Voce da preservare",
  intoccabili: "Parti da non modificare",
  esigenze: "Esigenze particolari",
  scadenze: "Scadenze e tappe desiderate",
  decisioniAperte: "Decisioni ancora da prendere",
  editing: "Editing: livello, coerenza di personaggi, trama e stile",
  bozze: "Correzione di bozze: criteri editoriali e convenzioni",
  ghostwriting: "Ghostwriting: sinossi, scaletta, fonti e licenze",
  copertina: "Copertina: formati, genere, indicazioni di colore, immagini autorizzate",
  flussoRevisioni: "Revisioni: editor riservato Proemios o documenti DOCX/PDF versionati nella piattaforma (da concordare con il team)",
  impaginazione: "Impaginazione: font, indice, parti del libro, dedica e preferenze tipografiche",
  quartaCopertina: "Quarta di copertina: testo, eventuale biografia e indicazioni",
  pubblicazione: "Pubblicazione: formati, metadati e permessi",
  isbnPubblicazione: "KDP: ISBN gratuito se previsto per il formato cartaceo, oppure ISBN proprio",
  modalitaPubblicazione: "KDP: pubblicazione autonoma o assistita (autorizzazione separata; non inserire password)",
  provaFinale: "Prova finale: preferenze, controlli per cartaceo ed ebook, note per l’approvazione",
  promozione: "Promozione: obiettivi, budget e canali",
} as const;
type BriefKey = keyof typeof BRIEF_FIELDS;
const dataSchema = z.object(Object.fromEntries(Object.keys(BRIEF_FIELDS).map((k) => [k, field.optional()])) as Record<BriefKey, z.ZodOptional<typeof field>>).strict();
const REQUIRED: BriefKey[] = ["obiettivo", "pubblico", "materiali"];

type Brief = typeof projectBriefs.$inferSelect;
async function latest(projectId: string): Promise<Brief | null> {
  const [row] = await getDb().select().from(projectBriefs).where(eq(projectBriefs.projectId, projectId)).orderBy(desc(projectBriefs.version)).limit(1);
  return row ?? null;
}
export async function briefApproved(projectId: string) {
  return (await latest(projectId))?.status === "approved";
}
/** Prima bozza dal progetto e dal preventivo: titolo, genere, misure e note già date. */
async function prefill(project: typeof projects.$inferSelect): Promise<Record<string, string>> {
  const [quote] = project.quoteId ? await getDb().select({ details: quotes.requestDetails, leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, project.quoteId)) : [];
  const d = (quote?.details ?? {}) as { genre?: string; note?: string; timing?: string };
  // Only explicitly customer-facing briefings for this quote’s lead, not general sales notes.
  const [shared] = quote ? await getDb().select({ structured: leadActivities.structured }).from(leadActivities).where(and(eq(leadActivities.leadId, quote.leadId), sql`${leadActivities.structured}->>'sharedBrief' = 'true'`)).orderBy(desc(leadActivities.createdAt)).limit(1) : [];
  const plan = shared?.structured ? [shared.structured.summary, ...(shared.structured.decisions ?? []), ...(shared.structured.nextSteps ?? [])].filter(Boolean).join("\n").slice(0,4000) : undefined;
  return Object.fromEntries(Object.entries({ titoloProvvisorio: project.title, genere: d.genre, esigenze: d.note, scadenze: d.timing, pianoConcordato: plan }).filter(([, v]) => typeof v === "string" && v.trim())) as Record<string, string>;
}
async function contractFacts(project: typeof projects.$inferSelect) {
  const contract = await projectContract(project);
  if (!contract) return null;
  const s = contract.orderSheet;
  return { service: s.service, packageName: s.packageName, wordCount: s.quantity.wordCount, revisions: s.revisions, deliveries: s.deliveries, deadlines: s.deadlines, aiMode: s.aiMode?.label ?? null, acceptedAt: contract.acceptedAt };
}
function view(row: Brief | null, history: Array<{ version: number; status: BriefStatus; createdAt: Date; note: string | null }>, fallback: Record<string, string>) {
  return {
    version: row?.version ?? 0,
    status: (row?.status ?? "draft") as BriefStatus,
    data: row?.data ?? fallback,
    note: row?.note ?? null,
    missing: REQUIRED.filter((k) => !(row?.data ?? fallback)[k]?.trim()),
    history,
  };
}

export async function projectBrief(request: Request, actor: Actor, projectId: string) {
  if (request.method === "GET") {
    const { project } = await projectAccess(actor, projectId, "project.read");
    const rows = await getDb().select({ version: projectBriefs.version, status: projectBriefs.status, createdAt: projectBriefs.createdAt, note: projectBriefs.note }).from(projectBriefs).where(eq(projectBriefs.projectId, projectId)).orderBy(desc(projectBriefs.version)).limit(50);
    return json({ brief: view(await latest(projectId), rows, await prefill(project)), fields: BRIEF_FIELDS, contract: await contractFacts(project), canApprove: can(actor.grants, "project.assign", { assigned: true }) });
  }
  if (request.method !== "POST") throw notFound();
  const body = await readBody(
    request,
    z.object({ expectedVersion: z.number().int().min(0), action: z.enum(["save", "submit", "clarify", "approve"]), data: dataSchema.optional(), note: z.string().trim().max(1000).optional() }).strict(),
  );
  // Salvare e inviare: chi scrive sul progetto (autore, editor e responsabile assegnati). Chiarimento e approvazione: solo chi organizza la produzione.
  const reviewing = body.action === "clarify" || body.action === "approve";
  const { project } = await projectAccess(actor, projectId, reviewing ? "project.assign" : "project.write");
  const current = await latest(projectId);
  if ((current?.version ?? 0) !== body.expectedVersion) throw new PlatformError(409, "BRIEF_CONFLICT", "Il fascicolo è stato aggiornato da qualcun altro: ricarica e riprova.");
  const data = body.data ? Object.fromEntries(Object.entries(body.data).filter(([, v]) => v)) as Record<string, string> : (current?.data ?? (await prefill(project)));
  if (reviewing && body.data) throw new PlatformError(422, "BRIEF_REVIEW_ONLY", "Chiarimento e approvazione non modificano i contenuti: salva prima le modifiche.");
  if (body.action === "clarify" && !body.note) throw new PlatformError(422, "NOTE_REQUIRED", "Scrivi cosa serve chiarire.");
  if (body.action === "approve" && current?.status !== "submitted" && current?.status !== "change_requested") throw new PlatformError(409, "BRIEF_NOT_SUBMITTED", "Si approva un fascicolo inviato.");
  if (body.action === "submit" && REQUIRED.some((k) => !data[k]?.trim())) throw new PlatformError(422, "BRIEF_INCOMPLETE", `Mancano: ${REQUIRED.filter((k) => !data[k]?.trim()).map((k) => BRIEF_FIELDS[k]).join(", ")}.`);
  // Una modifica a un fascicolo già approvato è una richiesta di modifica: le lavorazioni si fermano finché non torna approvato.
  const status: BriefStatus = body.action === "approve" ? "approved" : body.action === "clarify" ? "needs_clarification" : body.action === "submit" ? "submitted" : current?.status === "approved" ? "change_requested" : (current?.status ?? "draft");
  const version = body.expectedVersion + 1;
  // L'indice unico (progetto, versione) chiude anche la corsa fra due salvataggi contemporanei.
  const inserted = await getDb().insert(projectBriefs).values({ projectId, version, status, data, note: body.note ?? null, createdBy: actor.id }).onConflictDoNothing().returning();
  if (!inserted.length) throw new PlatformError(409, "BRIEF_CONFLICT", "Il fascicolo è stato aggiornato da qualcun altro: ricarica e riprova.");
  // Notify only the named coordinator or author, with a private link and no manuscript/brief contents.
  if ((body.action === "submit" || status === "change_requested") && project.opsLeadId && project.opsLeadId !== actor.id)
    await getDb().insert(notifications).values({ userId: project.opsLeadId, title: "Fascicolo da validare", body: "Il cliente ha inviato o aggiornato il briefing. Aprilo nello spazio operativo per validarlo.", href: `/area-team?progetto=${projectId}` });
  if (reviewing && project.authorId !== actor.id)
    await getDb().insert(notifications).values({ userId: project.authorId, title: body.action === "approve" ? "Fascicolo approvato" : "Il team ha chiesto un chiarimento", body: "Apri il fascicolo del tuo progetto per leggere lo stato e le indicazioni.", href: `/area-autore?progetto=${projectId}` });
  await audit(actor, `brief.${body.action}`, "project", projectId, { version, status });
  return json({ version, status });
}
