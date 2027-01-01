import { CUSTOM_PROJECTS } from "@/lib/custom-projects";
import { randomBytes, createHash } from "node:crypto";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { sanitizeAttribution, type LeadAttribution } from "@/lib/attribution";
import { leadScoreRules, scoreColumns } from "./lead-scoring";
import { syncBrevoContact } from "./brevo";
import { getDb } from "@/db";
import { leads, quotes, agencyLeads } from "@/db/schema";
import {
  quoteRecords,
  quoteClaims,
  operationKeys,
  affiliateProfiles,
  affiliateConversions,
  emailOutbox,
  funnelEvents,
  leadActivities,
} from "@/db/platform-schema";
import { emitEvent } from "./crm-relations";
import { user } from "@/db/auth-schema";
import { preventivoSchema, contattoSchema, agenziaSchema, waitlistSchema } from "@/lib/validation";
import { adsMeasurementMode, validAdsGrant, sendConfirmedConversion } from "./openai-ads";
import { commercialFollowup } from "@/lib/quote-journey";
import { computeQuote } from "@/lib/pricing";
import { impaginaEmail, esc, destinatarioInterno, destinatariCommerciali } from "@/lib/email";
import { json, readBody, checkMutationOrigin, hashToken, unavailable, PlatformError, afterResponse } from "./http";
import { limitRequest, requestIdentity } from "./rate-limit";
import {
  mailConfigured,
  authConfigured,
  pricingVersion,
  commissionRuleSchema,
  appOrigin,
  defaultPaymentPolicy,
} from "./config";
import { getSetting, resolvePaymentPolicy, resolvePurchaseRule, resolveServiceCatalog } from "./crm";
import { initialCommercialState, purchasePath } from "./commercial";
import { buildRequestDetails, euroCents, withVat, quoteDetailsSchema, GENRES, PROCESSING, EDITING_LEVELS, JOURNEY_LABELS, COMMERCIAL_LANE_LABELS, BUDGET_LABELS, TIMING_LABELS, defaultServiceCatalog, type ServiceCatalog, type VatPolicy } from "@/lib/service-catalog";
import { recordFunnel } from "./funnel";
import { assignInboundLead } from "./inbound-routing";
import { routeLead } from "./crm-routing";

/** Tipo di origine dalla sessione: campagna, social o modulo del sito. */
export function sourceKindOf(attribution: LeadAttribution | null): "campaign" | "social" | "form" {
  if (!attribution) return "form";
  if (attribution.fbclid || /social|instagram|facebook|tiktok|linkedin/i.test(`${attribution.utmMedium ?? ""} ${attribution.utmSource ?? ""}`)) return attribution.campaignId || attribution.utmMedium === "cpc" || attribution.utmMedium === "paid" ? "campaign" : "social";
  return attribution.gclid || attribution.campaignId || attribution.utmCampaign ? "campaign" : "form";
}
import { protectMailHtml } from "./mail";
import { formChoices, preferencesFooter, recordChoices } from "./consent";
import { notify } from "./crm-notify";
import { CONSULTATION_LABELS } from "@/lib/consultations";
const PROMO_LABELS = { pubblicato: "libro già pubblicato", "in-uscita": "libro in uscita", "da-pubblicare": "libro ancora da pubblicare" } as const;

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
/** Il venditore assegnato lo sa subito: notifica nello spazio e email con il link. */
async function notifySeller(tx: Tx, sellerId: string | null, leadId: string, title: string, body: string, recipients = destinatariCommerciali()) {
  if (!sellerId) return;
  const [seller] = await tx.select({ email: user.email }).from(user).where(eq(user.id, sellerId));
  const suppressEmail = !!seller && recipients.some(recipient => recipient.toLowerCase() === seller.email.toLowerCase());
  await notify(tx, sellerId, "lead_assigned", { title, body, href: `/area-team?lead=${leadId}`, key: leadId, suppressEmail });
}
/** Copia di servizio al titolare, senza duplicare la notifica alla casella commerciale. */
async function notifyOwner(tx: Tx, leadId: string, sellerId: string | null, recipients = destinatariCommerciali()) {
  const owner = process.env.PROEMIOS_OWNER_EMAIL?.trim().toLowerCase();
  if (!owner || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(owner) || recipients.some(recipient => recipient.toLowerCase() === owner)) return;
  const [seller] = sellerId ? await tx.select({ email: user.email }).from(user).where(eq(user.id, sellerId)) : [];
  if (seller?.email.toLowerCase() === owner) return;
  await tx.insert(emailOutbox).values({
    eventKey: `lead:${leadId}:owner`, recipient: owner, subject: "Nuova richiesta sul sito · Proemios",
    html: await protectMailHtml(impaginaEmail("Nuova richiesta", `<p>Una nuova richiesta è stata acquisita. <a href="${esc(appOrigin())}/area-team?lead=${esc(leadId)}">Aprila nello spazio commerciale</a>.</p>`)),
  }).onConflictDoNothing();
}
/** Ricezione automatica anche durante le festività, senza promettere orari non verificati. */
export function holidayAcknowledgement(now = new Date()) {
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", month: "2-digit", day: "2-digit" }).format(now);
  return ["24/12", "25/12", "26/12", "31/12", "01/01"].includes(day)
    ? "<p>Durante le festività i tempi di risposta potrebbero essere più lunghi. La tua richiesta è registrata: puoi rispondere a questa email per aggiungere informazioni.</p>" : "";
}
export function publicFormReady() {
  return Boolean(
    process.env.DATABASE_URL &&
    authConfigured() &&
    mailConfigured() &&
    (process.env.VERCEL_ENV !== "production" || process.env.CRON_SECRET),
  );
}
/** Catalogo (solo voci attive) e IVA da mostrare nel preventivatore: senza database valgono le proposte iniziali. */
export async function publicQuoteSettings(): Promise<{ catalog: ServiceCatalog; vat: VatPolicy }> {
  let catalog = defaultServiceCatalog, vat: VatPolicy = { vatMode: defaultPaymentPolicy.vatMode, vatRateBps: defaultPaymentPolicy.vatRateBps };
  if (process.env.DATABASE_URL) {
    try {
      const [savedCatalog, tax] = await Promise.all([resolveServiceCatalog(), resolvePaymentPolicy()]);
      catalog = savedCatalog;
      vat = { vatMode: tax.vatMode, vatRateBps: tax.vatRateBps };
    } catch {
      /* il preventivatore resta utilizzabile con le proposte iniziali */
    }
  }
  return { catalog: { ...catalog, items: catalog.items.filter((i) => i.active) }, vat };
}
export async function publicQuote(request: Request) {
  checkMutationOrigin(request);
  if (!publicFormReady() || !authConfigured()) throw unavailable();
  await limitRequest("public-quote", requestIdentity(request), 10, 3600);
  const body = await readBody(
    request,
    preventivoSchema.extend({
      ref: z
        .string()
        .regex(/^[a-z0-9]{16}$/)
        .optional(),
    }),
  );
  const key = request.headers.get("idempotency-key");
  if (!key || !z.string().uuid().safeParse(key).success)
    throw new PlatformError(400, "IDEMPOTENCY_REQUIRED", "Aggiorna la pagina e riprova.");
  const result = computeQuote(body.input),
    selected = (body.preferredTier ? result.packages.find(p => p.tier === body.preferredTier) : undefined) ?? result.packages.find((p) => p.recommended)!;
  if (body.preferredTier && selected.tier !== body.preferredTier) throw new PlatformError(422, "INVALID_PACKAGE", "Seleziona un pacchetto valido.");
  const tax = await resolvePaymentPolicy(),
    rule = commissionRuleSchema.safeParse(await getSetting("commission-rule")),
    purchase = await resolvePurchaseRule();
  // Servizi aggiuntivi e percorso: prezzi dal catalogo approvato, mai dal browser.
  const catalog = await resolveServiceCatalog();
  const details = buildRequestDetails({ details: quoteDetailsSchema.parse(body.dettagli ?? {}), catalog, wordCount: result.wordCount, baseCents: Math.round(selected.total * 100), complex: purchasePath(body.input) === "complex", vat: tax });
  const followup = commercialFollowup(details);
  // Stima o proposta acquistabile: lo decide la regola, mai il browser. Con servizi
  // aggiuntivi o un colloquio previsto resta una stima: la proposta la prepara il team.
  // Una proposta automatica non può avere un altro pacchetto sopra soglia:
  // non basta scegliere l'opzione più economica sul browser per aggirare la revisione.
  const everyPackageDirect = result.packages.every(p => buildRequestDetails({ details: quoteDetailsSchema.parse(body.dettagli ?? {}), catalog, wordCount: result.wordCount, baseCents: Math.round(p.total * 100), complex: purchasePath(body.input) === "complex", vat: tax }).journey === "direct");
  const commercialState = details.extrasSummary.lines.length || !everyPackageDirect ? "estimate" : initialCommercialState(body.input, purchase);
  // Con un solo servizio il motore ripete lo stesso pacchetto tre volte: nelle email basta una riga.
  const stime = [...new Map(result.packages.map((p) => [p.name, p])).values()];
  const extrasText = details.extrasSummary.lines.map((l) => `${l.name}: ${l.amountCents === null ? "su preventivo" : euroCents(l.amountCents)}`);
  const choicesText = [details.introCallRequested ? "Richiede un breve colloquio conoscitivo" : "", details.genre ? `Genere: ${GENRES[details.genre]}` : "", details.editingLevel ? EDITING_LEVELS[details.editingLevel].split(":")[0]! : "", details.processing !== "no_preference" ? `Lavorazione: ${PROCESSING[details.processing].replace(/^./, (c) => c.toLowerCase())}` : "", details.budget ? `Budget indicato: ${BUDGET_LABELS[details.budget]}` : "", details.timing ? `Tempi: ${TIMING_LABELS[details.timing]}` : ""].filter(Boolean);
  const totalsText = `${euroCents(details.totals.grossCents)}${tax.vatMode === "exempt" ? "" : " IVA inclusa"}`;
  const priceText = (p: typeof selected) => euroCents(withVat(Math.round(p.total * 100) + details.extrasSummary.pricedCents, tax).grossCents);
  const { adsMeasurement, ...quoteBody } = body;
  const grant = adsMeasurementMode() !== "off" && request.headers.get("dnt") !== "1" && request.headers.get("sec-gpc") !== "1" && validAdsGrant(adsMeasurement) ? adsMeasurement : null;
  const token = randomBytes(32).toString("base64url"),
    requestHash = createHash("sha256").update(JSON.stringify(quoteBody)).digest("hex");
  const outcome = await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`quote:${key}`}))`);
    const [previous] = await tx
      .select()
      .from(operationKeys)
      .where(eq(operationKeys.key, `public-quote:${key}`));
    if (previous) {
      if (previous.requestHash !== requestHash)
        throw new PlatformError(
          409,
          "REQUEST_CHANGED",
          "Questa richiesta è cambiata. Aggiorna la pagina e riprova.",
        );
      return { response: previous.result, conversionKey: null };
    }
    const { ricontatto: askedCallback, marketingWhatsapp, canalePreferito, consensoPrivacy: _notice, ...contatto } = body.contatto;
    const hasPhone = Boolean(contatto.telefono);
    const ricontatto = askedCallback || (canalePreferito === "telefono" && hasPhone);
    const whatsappContact = canalePreferito === "whatsapp" && hasPhone;
    const attribution = sanitizeAttribution(body.attribution);
    const [lead] = await tx
      .insert(leads)
      .values({
        ...contatto,
        // Informativa resa (nota sotto il modulo): non è un consenso.
        consensoPrivacy: true,
        note: [ricontatto ? `[Chiede di essere ricontattato${contatto.telefono ? ` al ${contatto.telefono}` : ""}]` : "", contatto.note ?? ""].filter(Boolean).join(" ") || null,
        email: body.contatto.email.toLowerCase(),
        fonte: "preventivo",
        stage: "new",
        attribution,
        sourceDetail: attribution?.utmCampaign ?? attribution?.utmSource ?? null,
        marketingConsentAt: contatto.consensoMarketing ? new Date() : null,
        contactPreferences: { email: true, phone: ricontatto && hasPhone, whatsapp: whatsappContact, sms: false, ...(canalePreferito ? { preferred: canalePreferito === "telefono" ? "phone" as const : canalePreferito } : {}) },
        sourceKind: sourceKindOf(attribution),
        priority: body.input.urgency === "prioritaria" ? "high" : followup.priority,
        nextAction: followup.nextAction,
        requiredSkill: body.input.singleService ?? null,
        ...scoreColumns({ hasPhone: Boolean(contatto.telefono), callbackRequested: ricontatto || Boolean(details.introCallRequested), projectComplete: true, wordCount: body.input.wordCount, services: body.input.requestedServices.length, urgent: body.input.urgency === "prioritaria", noteLength: contatto.note?.length ?? 0, quoteGenerated: true, quoteTotalCents: details.totals.grossCents, declaredBudgetCents: followup.budgetCeilingCents }, await leadScoreRules(tx)),
      })
      .returning();
    await recordChoices(tx, { email: lead!.email, leadId: lead!.id, source: "preventivo", choices: formChoices({ marketingEmail: contatto.consensoMarketing, marketingWhatsapp, phone: hasPhone, callback: ricontatto, whatsappContact }) });
    const routed = await routeLead(tx, lead!.id, { notifyAssignee: false });
    const seller = routed.assignee;
    const [quote] = await tx
      .insert(quotes)
      .values({
        leadId: lead!.id,
        input: body.input,
        pacchettiGenerati: result.packages,
        requestDetails: details,
        prezzoTotale: selected.total,
        acconto: selected.deposit,
        stato: "draft",
      })
      .returning();
    await tx
      .insert(quoteRecords)
      .values({
        quoteId: quote!.id,
        dealId: routed.dealId,
        pricingVersion,
        preferredTier: selected.tier,
        taxPolicy: tax,
        commissionPolicy: rule.success ? rule.data : null,
        commercialState,
        offeredAt: commercialState === "offer" ? new Date() : null,
        expiresAt: commercialState === "offer" ? new Date(Date.now() + purchase.validityDays * 86400_000) : null,
      });
    await recordFunnel(tx, "quote_saved", quote!.id, { state: commercialState, path: body.input.singleService ? "single" : "full", journey: details.journey, lane: details.commercialLane, extras: details.extrasSummary.lines.length, ...(grant ? { adsMeasurementConsent: grant.version, adsMeasurementConsentAt: grant.acceptedAt } : {}) });
    await tx
      .insert(quoteClaims)
      .values({
        quoteId: quote!.id,
        email: body.contatto.email.toLowerCase(),
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 30 * 86400_000),
      });
    if (body.ref && rule.success) {
      const [referral] = await tx
        .select({ id: affiliateProfiles.userId, email: user.email })
        .from(affiliateProfiles)
        .innerJoin(user, eq(user.id, affiliateProfiles.userId))
        .where(and(eq(affiliateProfiles.code, body.ref), eq(affiliateProfiles.active, true)));
      if (referral && referral.email.toLowerCase() !== body.contatto.email.toLowerCase())
        await tx
          .insert(affiliateConversions)
          .values({ affiliateId: referral.id, quoteId: quote!.id, ruleVersion: rule.data.version });
    }
    await notifySeller(tx, seller, lead!.id, "Nuovo preventivo da seguire", `${body.contatto.nome} (${body.contatto.email}) ha chiesto un preventivo: ${stime.map((p) => `${p.name} ${priceText(p)}`).join(", ")}. ${extrasText.length ? `Servizi aggiuntivi: ${extrasText.join(", ")}. ` : ""}${choicesText.length ? `${choicesText.join(" · ")}. ` : ""}Scelto: ${selected.name}. ${followup.nextAction} Percorso: ${JOURNEY_LABELS[details.journey].toLowerCase()}. ${details.commercialLane ? COMMERCIAL_LANE_LABELS[details.commercialLane] + ". " : ""} ${body.contatto.note ? `Nota: ${body.contatto.note}` : ""}`.trim());
    await notifyOwner(tx, lead!.id, seller);
    const link = `${appOrigin()}/collega-preventivo?token=${token}`;
    await tx.insert(emailOutbox).values(await Promise.all([
      {
        eventKey: `quote:${quote!.id}:author`,
        recipient: body.contatto.email,
        subject: "Il tuo preventivo · Proemios",
        html: impaginaEmail(
          stime.length === 1 ? "Il tuo preventivo" : "Tre percorsi per il tuo libro",
          `<p>Ciao ${esc(body.contatto.nome)}, abbiamo ricevuto la tua richiesta.</p>${holidayAcknowledgement()}<p>Le stime sono ${stime.map((p) => `${esc(p.name)}: ${priceText(p)}`).join(" · ")}. Il team confermerà condizioni e servizi dopo aver esaminato il progetto.</p>${extrasText.length ? `<p>Servizi aggiuntivi richiesti: ${extrasText.map(esc).join(" · ")}.</p>` : ""}${choicesText.length ? `<p>${choicesText.map(esc).join(" · ")}.</p>` : ""}<p>Percorso scelto (${esc(selected.name)})${details.totals.extrasCents ? " con i servizi aggiuntivi a prezzo fisso" : ""}: ${esc(totalsText)}.${details.extrasSummary.onRequest.length ? " I servizi «su preventivo» non sono compresi: l’importo te lo indichiamo nella proposta." : ""}</p><p>${details.journey === "direct" ? "Verifichiamo la fattibilità e ti inviamo la proposta per iscritto. Se desideri un breve colloquio, possiamo concordarlo." : "Verifichiamo progetto, budget e tempi per iscritto e concordiamo un colloquio di approfondimento commerciale se utile."}</p><p>Il confronto operativo con l’editor verrà organizzato dopo la conferma e il pagamento concordato.</p><p><a href="${esc(link)}">Collega il preventivo al tuo account</a></p><p>Usa questo indirizzo verificato. Il collegamento vale 30 giorni. Se crei l’account con lo stesso indirizzo, il preventivo compare da solo nella tua area autore.</p>${preferencesFooter(lead!.id)}`,
        ),
      },
      {
        eventKey: `quote:${quote!.id}:team`,
        recipient: destinatarioInterno("commerciale"),
        subject: "Nuova richiesta di preventivo · Proemios",
        html: impaginaEmail(
          "Nuova richiesta",
          `<p>${esc(body.contatto.nome)} · ${esc(body.contatto.email)}${body.contatto.telefono ? ` · ${esc(body.contatto.telefono)}` : ""}</p><p>${esc(body.contatto.note ?? "")}</p><p>${stime.map((p) => `${esc(p.name)}: ${priceText(p)}`).join(" · ")} (prezzi di listino, ${result.wordCount.toLocaleString("it-IT")} parole).</p>${extrasText.length ? `<p>Servizi aggiuntivi: ${extrasText.map(esc).join(" · ")}</p>` : ""}${choicesText.length ? `<p>${choicesText.map(esc).join(" · ")}</p>` : ""}<p>Percorso scelto (${esc(selected.name)}): ${esc(totalsText)} · ${esc(JOURNEY_LABELS[details.journey])}</p><p>${esc(followup.nextAction)}</p><p>${seller ? "Assegnata a un venditore." : "Nessun venditore attivo: resta nella coda del team."} <a href="${esc(appOrigin())}/area-team?preventivo=${esc(quote!.id)}">Apri la proposta</a></p>`,
        ),
      },
    ].flatMap(m => m.eventKey.endsWith(":team") ? destinatariCommerciali().map((recipient, i) => ({ ...m, recipient, eventKey: i === 0 ? m.eventKey : `${m.eventKey}:copy:${i}` })) : [m]).map(async m => ({ ...m, html: await protectMailHtml(m.html) }))));
    const saved = { quoteId: quote!.id, preventivo: result, dettagli: details, preferredTier: selected.tier, emailStatus: "queued", commercialState, expiresAt: commercialState === "offer" ? new Date(Date.now() + purchase.validityDays * 86400_000).toISOString() : null };
    await tx
      .insert(operationKeys)
      .values({
        key: `public-quote:${key}`,
        requestHash,
        result: saved,
        expiresAt: new Date(Date.now() + 86400_000),
      });
    return { response: saved, conversionKey: quote!.id };
  });
  if (grant && outcome.conversionKey) {
    const eventKey = outcome.conversionKey, at = Date.now();
    afterResponse(() => sendConfirmedConversion({ kind: "lead_created", eventKey, at }, grant));
  }
  if (body.contatto.consensoMarketing) afterResponse(() => getDb().select({ id: leads.id }).from(leads).where(eq(leads.email, body.contatto.email.toLowerCase())).then((rows) => Promise.all(rows.map((r) => syncBrevoContact(r.id)))).catch(() => undefined));
  return json(outcome.response, 201);
}
export async function publicContact(request: Request, agency = false) {
  checkMutationOrigin(request);
  if (!publicFormReady()) throw unavailable();
  await limitRequest(
    agency ? "public-agency" : "public-contact",
    requestIdentity(request),
    5,
    3600,
  );
  const body = agency
    ? await readBody(request, agenziaSchema)
    : await readBody(request, contattoSchema);
  const agencyBody = agenziaSchema.safeParse(body),
    contact = contattoSchema.safeParse(body);
  const name = agencyBody.success
      ? agencyBody.data.referente
      : contact.success
        ? contact.data.nome
        : "",
    message = agencyBody.success
      ? (agencyBody.data.serviziEsternalizzati ?? "")
      : contact.success
        ? contact.data.messaggio
        : "";
  // Assistenza su un progetto in corso: va all'area operativa, non al commerciale.
  const assistenza = !agency && contact.success && contact.data.motivo === "assistenza";
  const preferred = !agency && contact.success ? contact.data.canalePreferito : undefined;
  const consulenza = !agency && contact.success && contact.data.motivo === "consulenza" ? (contact.data.consulenza ?? "conoscitivo") : null;
  const stats = !agency && contact.success && contact.data.motivo === "report-analisi" ? (contact.data.statistiche ?? null) : null;
  const promozione = !agency && contact.success && contact.data.motivo === "promozione";
  const progetto = !agency && contact.success && contact.data.motivo === "progetto" ? (contact.data.progetto ?? "archivio") : null;
  const volume = progetto && contact.success && contact.data.volume !== undefined ? CUSTOM_PROJECTS[progetto].volume[contact.data.volume] : null;
  const topic = progetto ? `Progetto su misura: ${CUSTOM_PROJECTS[progetto].label}.${volume ? ` Volume indicato: ${volume}.` : ""} Nessun prezzo automatico: valutazione commerciale e operativa prima del preventivo definitivo.\n` : consulenza ? `Richiesta di consulenza: ${CONSULTATION_LABELS[consulenza]}.\n` : stats ? "Report dell'analisi gratuita richiesto (solo statistiche, nessun testo ricevuto).\n" : promozione ? `Richiesta di promozione del libro (${PROMO_LABELS[contact.data.statoLibro ?? "pubblicato"]}).\n` : "";
  const requestHash = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  const suppliedKey = request.headers.get("idempotency-key");
  if (suppliedKey && !z.string().uuid().safeParse(suppliedKey).success) throw new PlatformError(400, "INVALID_KEY", "Richiesta non valida.");
  const key = `contact:${agency}:${suppliedKey ?? `${Math.floor(Date.now() / 3600_000)}:${requestHash}`}`;
  const result = await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key}))`);
    const [previous] = await tx.select().from(operationKeys).where(eq(operationKeys.key, key));
    if (previous) {
      if (previous.requestHash !== requestHash) throw new PlatformError(409, "REQUEST_CHANGED", "La richiesta è cambiata. Aggiorna e riprova.");
      return previous.result;
    }
    const [lead] = await tx
      .insert(leads)
      .values({
        nome: name,
        email: body.email.toLowerCase(),
        telefono: body.telefono,
        fonte: agency ? "agenzie" : stats ? "analisi" : "contatto",
        // Informativa resa (nota sotto il modulo): non è un consenso.
        consensoPrivacy: true,
        consensoMarketing: contact.success ? contact.data.consensoMarketing : false,
        contactPreferences: { email: true, phone: preferred === "telefono" && Boolean(body.telefono), whatsapp: preferred === "whatsapp" && Boolean(body.telefono), sms: false, ...(preferred ? { preferred: preferred === "telefono" ? "phone" as const : preferred } : {}) },
        marketingConsentAt: contact.success && contact.data.consensoMarketing ? new Date() : null,
        attribution: contact.success ? sanitizeAttribution(contact.data.attribution) : null,
        sourceDetail: contact.success ? sanitizeAttribution(contact.data.attribution)?.utmCampaign ?? null : null,
        sourceKind: agency ? "partner" : sourceKindOf(contact.success ? sanitizeAttribution(contact.data.attribution) : null),
        note: topic + message,
      })
      .returning();
    await recordChoices(tx, { email: lead!.email, leadId: lead!.id, source: agency ? "agenzie" : assistenza ? "assistenza" : consulenza ? "consulenza" : promozione ? "promozione" : progetto ? "progetto" : stats ? "analisi-gratuita" : "contatto", choices: formChoices({ marketingEmail: contact.success && !agency ? contact.data.consensoMarketing : false, marketingWhatsapp: contact.success && !agency ? contact.data.marketingWhatsapp : false, phone: Boolean(body.telefono), callback: preferred === "telefono", whatsappContact: preferred === "whatsapp" }) });
    const seller = await assignInboundLead(tx, lead!.id);
    if (agencyBody.success)
      await tx.insert(agencyLeads).values({ ...agencyBody.data, leadId: lead!.id });
    await notifyOwner(tx, lead!.id, seller, assistenza ? [destinatarioInterno("operativo")] : destinatariCommerciali());
    await notifySeller(tx, seller, lead!.id, agency ? "Nuova richiesta da un'agenzia" : consulenza ? "Nuova richiesta di consulenza" : promozione ? "Nuova richiesta di promozione" : progetto ? "Nuovo progetto su misura" : stats ? "Report dell'analisi gratuita richiesto" : "Nuovo contatto da seguire", `${name} (${body.email}${body.telefono ? `, ${body.telefono}` : ""}): ${topic}${message}`, assistenza ? [destinatarioInterno("operativo")] : destinatariCommerciali());
    await tx.insert(emailOutbox).values(await Promise.all([
      {
        eventKey: `contact:${lead!.id}:author`,
        recipient: body.email,
        subject: stats ? "Il report del tuo estratto · Proemios" : consulenza ? "Richiesta di consulenza ricevuta · Proemios" : "Richiesta ricevuta · Proemios",
        html: impaginaEmail(
          stats ? "Il report del tuo estratto" : "Richiesta ricevuta",
          stats
            ? `<p>Ciao ${esc(name)}, ecco le statistiche calcolate nel tuo browser. Il testo non ci è stato inviato.</p>${statsTable(stats)}<p>Sono misure, non una valutazione editoriale. Se vuoi un parere professionale o una stima, rispondi a questa email oppure <a href="${esc(appOrigin())}/preventivo">calcola il preventivo</a> indicando la lunghezza del libro completo.</p>${preferencesFooter(lead!.id)}`
            : `<p>Ciao ${esc(name)}, abbiamo registrato ${consulenza ? `la tua richiesta di ${esc(CONSULTATION_LABELS[consulenza].toLowerCase())}. Ti scriviamo per concordare giorno e modalità` : "il tuo messaggio. Il team ti risponderà appena possibile"}.</p>${holidayAcknowledgement()}${preferencesFooter(lead!.id)}`,
        ),
      },
      {
        eventKey: `contact:${lead!.id}:team`,
        recipient: destinatarioInterno(assistenza ? "operativo" : "commerciale"),
        replyTo: body.email,
        subject: consulenza ? `Richiesta di consulenza (${CONSULTATION_LABELS[consulenza]}) · Proemios` : stats ? "Report analisi gratuita · Proemios" : "Nuovo contatto · Proemios",
        html: impaginaEmail(
          consulenza ? "Richiesta di consulenza" : stats ? "Report dell'analisi gratuita" : "Nuovo contatto",
          `<p>${esc(name)} · ${esc(body.email)}${body.telefono ? ` · ${esc(body.telefono)}` : ""}</p>${topic ? `<p>${esc(topic)}</p>` : ""}${stats ? statsTable(stats) : ""}${agencyBody.success ? `<p>Agenzia: ${esc(agencyBody.data.nomeAgenzia)}${agencyBody.data.sito ? ` · ${esc(agencyBody.data.sito)}` : ""}${agencyBody.data.volumeStimato ? ` · volume: ${esc(agencyBody.data.volumeStimato)}` : ""}</p>` : ""}<p>${esc(message)}</p><p><a href="${esc(appOrigin())}/area-team?lead=${esc(lead!.id)}">Apri il contatto</a></p>`,
        ),
      },
    ].flatMap(m => !assistenza && m.eventKey.endsWith(":team") ? destinatariCommerciali().map((recipient, i) => ({ ...m, recipient, eventKey: i === 0 ? m.eventKey : `${m.eventKey}:copy:${i}` })) : [m]).map(async m => ({ ...m, html: await protectMailHtml(m.html) }))));
    const saved = { ok: true, requestId: lead!.id, emailStatus: "queued" };
    await tx.insert(operationKeys).values({ key, requestHash, result: saved, expiresAt: new Date(Date.now() + 86400_000) });
    return saved;
  });
  return json(result, 201);
}

/** Le statistiche del report: solo numeri, nessuna parola del testo. */
function statsTable(s: { parole: number; frasi: number; parolePerFrase: number; gulpease: number; varietaLessicale: number; avverbiMentePerMille: number; quotaDialogo: number; quotaFrasiLunghe: number }) {
  const n = (v: number) => new Intl.NumberFormat("it-IT", { useGrouping: "always", maximumFractionDigits: 1 }).format(v);
  const rows: [string, string][] = [
    ["Lunghezza", `${n(s.parole)} parole`],
    ["Frasi", `${n(s.frasi)} · ${n(s.parolePerFrase)} parole in media · ${n(s.quotaFrasiLunghe)}% oltre 35 parole`],
    ["Indice Gulpease", `${n(s.gulpease)} su 100`],
    ["Varietà lessicale", `${n(s.varietaLessicale)} parole diverse su 100`],
    ["Avverbi in -mente", `${n(s.avverbiMentePerMille)} ogni mille parole`],
    ["Righe di dialogo", `${n(s.quotaDialogo)}%`],
  ];
  return `<table>${rows.map(([k, v]) => `<tr><td><strong>${esc(k)}</strong></td><td>${esc(v)}</td></tr>`).join("")}</table>`;
}

/** An interest request is not a subscription or a general marketing consent. */
export async function publicWaitlist(request: Request) {
  checkMutationOrigin(request);
  if (!publicFormReady()) throw unavailable();
  await limitRequest("public-waitlist", requestIdentity(request), 5, 3600);
  const body = await readBody(request, waitlistSchema);
  const email = body.email.toLowerCase();
  const key = `waitlist:${createHash("sha256").update(`${email}:${body.piano}:${body.periodo}`).digest("hex")}`;
  const result = await getDb().transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key}))`);
    const [previous] = await tx.select().from(operationKeys).where(eq(operationKeys.key, key));
    if (previous) return previous.result;
    const [saved] = await tx.insert(leads).values({ nome: "Richiesta strumenti AI", email, fonte: "contatto", consensoPrivacy: true, consensoMarketing: false, note: `Interesse strumenti AI: ${body.piano} / ${body.periodo}` }).returning();
    await tx.insert(emailOutbox).values({ eventKey: key, recipient: email, subject: "Interesse registrato · Proemios", html: await protectMailHtml(impaginaEmail("Interesse registrato", "<p>Abbiamo registrato il tuo interesse per gli strumenti AI. Non è stato attivato un abbonamento e non è previsto alcun addebito. Ti contatteremo per questa richiesta quando saranno definite disponibilità e condizioni.</p>")) });
    const response = { ok: true, requestId: saved!.id, emailStatus: "queued" };
    await tx.insert(operationKeys).values({ key, requestHash: key, result: response, expiresAt: new Date(Date.now() + 365 * 86400_000) });
    return response;
  });
  return json(result, 201);
}

/**
 * POST /api/preventivo/scelta: il pacchetto scelto nella pagina del risultato,
 * prima di avere un account. Si conserva sulla proposta e viene riproposto
 * dopo registrazione o accesso. Nessun dato personale, nessuna conseguenza
 * economica: è una preferenza.
 */
export async function publicQuotePreference(request: Request) {
  checkMutationOrigin(request);
  if (!process.env.DATABASE_URL) throw unavailable();
  await limitRequest("quote-preference", requestIdentity(request), 60, 3600);
  const body = await readBody(request, z.object({ quoteId: z.string().uuid(), tier: z.enum(["essenziale", "consigliato", "signature"]) }).strict());
  // Solo un pacchetto che esiste davvero su quella proposta (un servizio singolo ne ha uno).
  const [quote] = await getDb().select({ packages: quotes.pacchettiGenerati }).from(quotes).where(eq(quotes.id, body.quoteId));
  if (!quote || !(quote.packages as Array<{ tier: string }>).some((p) => p.tier === body.tier))
    throw new PlatformError(422, "INVALID_PACKAGE", "Seleziona un pacchetto valido.");
  const rows = await getDb()
    .update(quoteRecords)
    .set({ preferredTier: body.tier })
    .where(and(eq(quoteRecords.quoteId, body.quoteId), sql`${quoteRecords.acceptedAt} is null`))
    .returning({ quoteId: quoteRecords.quoteId });
  await getDb().insert(funnelEvents).values({ name: "package_chosen", kind: "ui", quoteId: body.quoteId, meta: { tier: body.tier } });
  return json({ ok: true, stored: rows.length > 0 });
}

/** Motivi che la persona può indicare, se vuole, quando la proposta non fa per lei. */
export const FEEDBACK_REASONS = {
  prezzo: "Il prezzo supera il mio budget",
  non_pronto: "Il testo non è ancora pronto",
  servizio_incerto: "Non sono sicuro del servizio adatto",
  rate: "Preferirei pagare a rate",
  altre_proposte: "Sto valutando altre proposte",
  informazioni: "Mi servono più informazioni",
  altro: "Altro",
} as const;
/**
 * POST /api/preventivo/motivo: risposta volontaria a «Possiamo trovare una
 * soluzione più adatta al tuo progetto?». Si registra solo se data, non cambia
 * prezzi né stato della trattativa, non fa partire offerte o sconti: il
 * venditore la vede e decide; va su HubSpot come motivo indicato dal cliente.
 */
export async function publicQuoteFeedback(request: Request) {
  checkMutationOrigin(request);
  if (!process.env.DATABASE_URL) throw unavailable();
  await limitRequest("quote-feedback", requestIdentity(request), 10, 3600);
  const body = await readBody(request, z.object({ quoteId: z.string().uuid(), reason: z.enum(Object.keys(FEEDBACK_REASONS) as [keyof typeof FEEDBACK_REASONS, ...Array<keyof typeof FEEDBACK_REASONS>]), note: z.string().trim().max(300).optional() }).strict());
  const [quote] = await getDb().select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, body.quoteId));
  if (!quote?.leadId) throw new PlatformError(404, "NOT_FOUND", "Proposta non trovata.");
  const label = FEEDBACK_REASONS[body.reason];
  await getDb().transaction(async (tx) => {
    const inserted = await tx.insert(leadActivities).values({ leadId: quote.leadId!, kind: "feedback", channel: "web", direction: "inbound", purpose: "request", body: `Motivo indicato dal cliente: ${label}.${body.note ? ` Nota: ${body.note}` : ""}`, outcome: body.reason, eventKey: `feedback:${body.quoteId}:${body.reason}` }).onConflictDoNothing().returning({ id: leadActivities.id });
    if (inserted.length) await emitEvent(tx, "lead.feedback", `${body.quoteId}:${body.reason}`, quote.leadId!, { leadId: quote.leadId, quoteId: body.quoteId, reason: label });
  });
  return json({ ok: true });
}
