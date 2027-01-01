"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CONSENT_TEXTS } from "@/config/consent-texts";
import { readAdsMeasurementGrant } from "@/lib/ads-measurement-client";
import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, Check, Clock3, CreditCard, FileText, ShieldCheck, UserRound } from "lucide-react";
import { platformApi } from "@/components/platform/workspace";
import { JOURNEY_LABELS, type JourneyStage, type PurchasePath } from "@/lib/platform/commercial";
import { QuoteMaterials } from "./quote-materials";
import { BillingFields, billingPayload, billingSummary, emptyBilling, type Billing } from "./billing";
type Money = { grossCents: number; netCents: number; taxCents: number };
type Package = { tier: string; name: string; headline: string; recommended: boolean; total: number; deposit: number; includes: string[]; excludes: string[]; lineItems: { key: string; label: string; amount: number }[]; rushSurcharge: number; volumeDiscount: number; minimumApplied: boolean; money: Money; depositMoney: Money };
type Detail = {
  quote: { id: string; input: { projectType: string; textState: string; wordCount: number; singleService?: string; requestedServices?: string[]; urgency?: string }; createdAt: string };
  packages: Package[];
  record: { version: number; acceptedAt: string | null; selectedTier: string | null; termsVersion: string | null; expiresAt: string | null; commercialState: string; reviewRequestedAt: string | null; offeredAt: string | null; preferredTier: string | null; paymentPlan: { installments: number } | null };
  contract: { id: string; version: number; termsVersion: string; acceptedAt: string; acceptances: { earlyStart: boolean; marketing: boolean }; consumer: boolean; withdrawalDeadline: string | null; withdrawalRequestedAt: string | null; stableCopy: boolean; pdfUrl: string } | null;
  terms: { version: string; updated: string; status: string };
  attachment: { name: string; hash: string; uploadedAt: string } | null;
  paymentPolicy: { version: string; vatMode: string; vatRateBps: number; termsVersion: string; checkoutMode?: "paypal_full" } | null;
  journey: JourneyStage;
  purchasePath: PurchasePath;
  referente: { name: string } | null;
};
type Schedule = { kind: "deposit" | "balance" | "full"; sequence: number; amountCents: number; label: string; status: string; orderId: string | null };
type Payments = { project: { id: string; stage: string; startedAt: string | null; startCondition: string } | null; contract: { id: string; withdrawn: boolean; pdfUrl: string } | null; plan: { installments: number; kind: string }; schedule: Schedule[]; checkoutAvailable: boolean; paymentEnvironment?: "sandbox" | "live" | null; contractsAvailable?: boolean; methods: string[]; deposit: { grossCents: number | null; paid: boolean }; balance: { grossCents: number | null; paid: boolean }; orders: { id: string; kind: string; status: string }[]; invoices: { id: string; kind: string; number: string | null; status: string; grossCents: number }[] };
const cents = (v: number) => new Intl.NumberFormat("it-IT", { useGrouping: "always", style: "currency", currency: "EUR" }).format(v / 100);
const euro = (v: number) => new Intl.NumberFormat("it-IT", { useGrouping: "always", style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v);
const date = (s: string) => new Date(s).toLocaleDateString("it-IT");
const serviceNames: Record<string, string> = { proofreading: "Correzione bozze", editing: "Editing", layout: "Impaginazione", epub: "EPUB", cover: "Copertina", kdp: "Pubblicazione KDP", isbn: "Assistenza ISBN", amazonListing: "Scheda Amazon" };
const projectNames: Record<string, string> = { romanzo: "Romanzo", saggio: "Saggio", memoir: "Memoir", "libro-professionale": "Libro professionale", "solo-grafica": "Solo grafica" };
const PATH_COPY: Record<PurchasePath, string> = {
  standard: "Servizio con perimetro e prezzo di listino verificabili.",
  evaluation: "Il prezzo dipende dalla lettura del testo: il team lo conferma prima della proposta definitiva.",
  complex: "Progetto da costruire insieme: brief, confronto e proposta per fasi.",
};
/**
 * La proposta dell’autore, dalla stima al pagamento, in una sola pagina.
 * Ogni importo arriva dal server con la policy fiscale della proposta: qui non
 * si calcola l’IVA, si mostra.
 */
export function PurchaseConfirm({ quoteId, user, initialTier, payment, paypalOrder, paypalToken }: { quoteId: string; user: { id: string; name: string; email: string }; initialTier?: string; payment?: string; paypalOrder?:string; paypalToken?:string }) {
  const [detail, setDetail] = useState<Detail | null>(null), [payments, setPayments] = useState<Payments | null>(null), [billing, setBilling] = useState<Billing | null | undefined>(undefined);
  const [tier, setTier] = useState<string | null>(null), [terms, setTerms] = useState(false), [sheet, setSheet] = useState(false), [earlyStart, setEarlyStart] = useState(false), [marketing, setMarketing] = useState(false), [editBilling, setEditBilling] = useState(false), [form, setForm] = useState<Billing>(emptyBilling(user.name));
  const [withdrawalOpen, setWithdrawalOpen] = useState(false), [withdrawalNote, setWithdrawalNote] = useState("");
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false), [missing, setMissing] = useState(false), [reload, setReload] = useState(0), [note, setNote] = useState("");
  useEffect(() => {
    if (payment === "annullato") setNotice("Se hai annullato il pagamento, puoi riprenderlo da qui. Lo stato dipende dalla conferma del provider.");
  }, [payment]);
  useEffect(() => {
    let live = true;
    Promise.all([platformApi<Detail>(`quotes/${quoteId}`), platformApi<Payments>(`quotes/${quoteId}/payments`), platformApi<{ billing: Billing | null }>("me/billing")])
      .then(([d, p, b]) => {
        if (!live) return;
        setDetail(d); setPayments(p); setBilling(b.billing);
        if (b.billing) setForm({ ...b.billing, taxCode: b.billing.taxCode ?? "", vatNumber: b.billing.vatNumber ?? "", province: b.billing.province ?? "", sdiCode: b.billing.sdiCode ?? "", pec: b.billing.pec ?? "" });
        const tiers = d.packages.map((x) => x.tier);
        const wanted = [d.record.selectedTier, initialTier, d.record.preferredTier, d.packages.find((x) => x.recommended)?.tier, tiers[0]].find((t) => t && tiers.includes(t));
        setTier(wanted ?? null);
        fetch("/api/eventi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "proposal_viewed", quoteId }) }).catch(() => {});
      })
      .catch((e: Error & { status?: number }) => { if (!live) return; if (e.status === 404) setMissing(true); else setError(e.message); });
    return () => { live = false; };
  }, [quoteId, initialTier, reload]);
  const pkg = useMemo(() => detail?.packages.find((p) => p.tier === tier) ?? null, [detail, tier]);
  const distinct = useMemo(() => detail ? detail.packages.filter((p, i, all) => all.findIndex((o) => o.tier === p.tier) === i) : [], [detail]);
  async function run(work: () => Promise<unknown>) {
    setBusy(true); setError("");
    try { await work(); } catch (e) {
      const err = e as Error & { code?: string };
      if (err.code === "STALE_QUOTE" || err.code === "POLICY_REVIEW_REQUIRED") { setNotice("La proposta è stata aggiornata dal team mentre la leggevi: ecco la versione attuale."); setReload((x) => x + 1); }
      else if (err.code === "CHECKOUT_EXPIRED") { setNotice("La sessione di pagamento era scaduta: ne apriamo una nuova."); setReload((x) => x + 1); }
      else setError(err.message || "Operazione non riuscita.");
    } finally { setBusy(false); }
  }
  const captureStarted=useRef(false);
  useEffect(()=>{if(payment!=="paypal"||!paypalOrder||!paypalToken||!detail||detail.paymentPolicy?.checkoutMode!=="paypal_full"||captureStarted.current)return;captureStarted.current=true;void run(async()=>{const result=await platformApi<{ok:boolean;sandbox:boolean}>(`checkout/${paypalOrder}/capture`,"POST",{token:paypalToken,adsConsent:readAdsMeasurementGrant()});setNotice(result.sandbox?"Pagamento di prova verificato: nessun denaro reale.":"Pagamento confermato. Trovi l’ordine nella tua area autore.");setReload(x=>x+1);});},[payment,paypalOrder,paypalToken,detail]);
  function choose(next: string) {
    setTier(next);
    if (detail && !detail.record.acceptedAt) platformApi(`quotes/${quoteId}/prefer`, "POST", { tier: next }).catch(() => {});
  }
  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || !pkg || !detail.paymentPolicy) return;
    await run(async () => {
      const result = await platformApi<{ accepted: boolean; url: string | null; checkoutAvailable: boolean; message?: string }>(`quotes/${quoteId}/confirm`, "POST", {
        tier: pkg.tier, version: detail.record.version, policyVersion: detail.paymentPolicy!.version, termsAccepted: true, orderSheetAccepted: true, earlyStart, marketingConsent: marketing,
        ...(billing && !editBilling ? {} : { billing: billingPayload(form) }),
      });
      if (result.url) { fetch("/api/eventi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "checkout_opened", quoteId }) }).catch(() => {}); window.location.assign(result.url); return; }
      setNotice(result.message ?? "Proposta accettata."); setReload((x) => x + 1);
    });
  }
  const pay = (kind: "deposit" | "balance" | "full") => run(async () => { const r = await platformApi<{ url: string }>("checkout", "POST", { quoteId, kind }); if (r.url) window.location.assign(r.url); });
  if (missing) return <Shell><article className="workspace-card"><span className="eyebrow">PROPOSTA</span><h2>Questa proposta non è collegata al tuo account.</h2><p>Succede quando il preventivo è stato richiesto con un altro indirizzo email. Apri il collegamento personale che hai ricevuto via email con l’indirizzo giusto, oppure scrivici.</p><div className="author-approval"><Link className="author-cta" href="/area-autore">La tua area <ArrowRight size={16} /></Link><Link className="author-text-link" href="/contatti">Scrivi al team →</Link></div></article></Shell>;
  if (!detail || !payments || billing === undefined) return <Shell>{error ? <p role="alert" className="platform-error">{error}</p> : <p role="status">Caricamento della proposta…</p>}</Shell>;
  const stage = detail.journey, label = JOURNEY_LABELS[stage];
  const full = detail.paymentPolicy?.checkoutMode==="paypal_full";
  const sandbox = payments.paymentEnvironment==="sandbox";
  const termsHref = full ? `/termini?version=${detail.terms.version}` as Route : "/termini";
  const policy = detail.paymentPolicy, vat = policy ? (policy.vatMode === "exempt" ? "operazione esente IVA" : `IVA ${policy.vatRateBps / 100}%`) : "";
  const business = (editBilling || !billing ? form.kind : billing.kind) === "business";
  const input = detail.quote.input;
  const service = input.singleService ? serviceNames[input.singleService] ?? input.singleService : "Percorso editoriale";
  const pending = payments.orders.find((o) => o.status === "pending");
  return (
    <Shell>
      <header className="author-confirm-head">
        <span className={`status-pill ${["paid", "deposit_paid"].includes(stage) ? "peach" : "lavender"}`}>{label.label}</span>
        <h1>{service} · {projectNames[input.projectType] ?? input.projectType}</h1>
        <p>{full && ["offer","accepted","processing"].includes(stage) ? (sandbox?"Conferma la proposta e procedi al pagamento integrale in ambiente di prova.":"Conferma la proposta e procedi al pagamento tramite PayPal.") : label.hint}</p>{full&&sandbox&&<p className="platform-notice">Sandbox PayPal · solo collaudo, nessun denaro reale né documento fiscale.</p>}
        <ul className="author-confirm-meta">
          <li><FileText size={16} /> {input.wordCount.toLocaleString("it-IT")} parole{input.urgency === "prioritaria" ? " · tempi prioritari" : ""}</li>
          {detail.referente && <li><UserRound size={16} /> Ti segue {detail.referente.name}</li>}
          {detail.record.expiresAt && stage === "offer" && <li><Clock3 size={16} /> Valida fino al {date(detail.record.expiresAt)}</li>}
          <li><ShieldCheck size={16} /> {PATH_COPY[detail.purchasePath]}</li>
        </ul>
      </header>
      {error && <p role="alert" className="platform-error">{error}</p>}
      {notice && <p role="status" className="platform-notice">{notice}</p>}

      {["estimate","review"].includes(stage) && detail.purchasePath !== "standard" && <QuoteMaterials quoteId={quoteId} onChange={()=>setReload(x=>x+1)} />}
      {(stage === "estimate" || stage === "expired") && (
        <article className="workspace-card">
          <span className="eyebrow">{stage === "expired" ? "PROPOSTA SCADUTA" : "STIMA INDICATIVA"}</span>
          <h2>{stage === "expired" ? "Serve una nuova versione." : "Non è ancora una proposta acquistabile."}</h2>
          <p>{stage === "expired" ? "La validità è terminata. Chiedi al team una nuova versione: non perdi nulla di quanto inserito." : detail.purchasePath === "complex" ? "Per questo tipo di progetto il team legge i materiali e costruisce con te una proposta per fasi. Il prezzo qui sotto è un ordine di grandezza dal listino." : "Il prezzo qui sotto è calcolato dal listino sui dati inseriti. Dopo la verifica del testo diventa definitivo e potrai confermarlo: se il lavoro è meno di quanto stimato, scende."}</p>
          <div className="author-real-grid">{distinct.map((p) => <PackageCard key={p.tier} p={p} chosen={p.tier === tier} estimate vat={vat} full={full} onChoose={() => choose(p.tier)} />)}</div>
          <form className="author-upload" onSubmit={(e) => { e.preventDefault(); run(async () => { await platformApi(`quotes/${quoteId}/review`, "POST", note.trim() ? { note: note.trim() } : {}); setNotice("Richiesta inviata: il team ti risponde con la proposta definitiva. Non devi fare altro."); setReload((x) => x + 1); }); }}>
            <label>Note su obiettivi e scadenze (facoltative, non inserire brani)<textarea rows={3} maxLength={3000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Scadenze, dubbi, cosa ti preme di più…" /></label>
            <div className="author-approval"><button className="author-cta" disabled={busy}>{stage === "expired" ? "Chiedi una nuova versione" : "Richiedi la proposta definitiva senza documento"} <ArrowRight size={16} /></button><Link className="author-text-link" href="/contatti?motivo=editor">Preferisco parlarne con un editor →</Link></div>
          </form>
        </article>
      )}

      {stage === "review" && (
        <article className="workspace-card">
          <span className="eyebrow">IN VALUTAZIONE</span>
          <h2>Il team sta esaminando il progetto.</h2>
          <p>Richiesta inviata{detail.record.reviewRequestedAt ? ` il ${date(detail.record.reviewRequestedAt)}` : ""}. {detail.referente ? `${detail.referente.name} verifica testo, quantità e servizi` : "Il team verifica testo, quantità e servizi"} e ti manda la proposta definitiva via email e qui. Puoi integrare il documento riservato se richiesto.</p>
          <div className="author-real-grid">{distinct.map((p) => <PackageCard key={p.tier} p={p} chosen={p.tier === tier} estimate vat={vat} full={full} />)}</div>
          <Link className="author-text-link" href="/area-autore">Torna alla tua area →</Link>
        </article>
      )}

      {stage === "offer" && pkg && policy && payments?.contractsAvailable === false && (
        <section className="workspace-card" data-testid="conferma-assistita">
          <span className="eyebrow">CONFERMA CON IL TEAM</span>
          <h2>La proposta è pronta: la confermi con il nostro consulente.</h2>
          <p>Per ora l’accettazione e il pagamento online non sono attivi. Il consulente che segue la tua richiesta ti contatta per confermare pacchetto, condizioni e modalità di pagamento. Non devi fare altro.</p>
        </section>
      )}

      {stage === "offer" && pkg && policy && payments?.contractsAvailable !== false && (
        <form className="workspace-card" onSubmit={confirm} aria-busy={busy}>
          <span className="eyebrow">CONFERMA E PAGAMENTO</span>
          <h2>Tutto quello che conferma questa proposta.</h2>
          {distinct.length > 1 && <fieldset className="author-tier-choice"><legend>Il pacchetto</legend><div className="author-real-grid">{distinct.map((p) => <PackageCard key={p.tier} p={p} chosen={p.tier === tier} vat={vat} full={full} onChoose={() => choose(p.tier)} />)}</div></fieldset>}
          <dl className="author-confirm-table">
            <div><dt>Servizio e pacchetto</dt><dd>{service} · {pkg.name}{pkg.recommended ? " (consigliato)" : ""}</dd></div>
            <div><dt>Quantità e materiali</dt><dd>{input.wordCount.toLocaleString("it-IT")} parole dichiarate{input.textState === "finito-revisionato" ? ", testo finito e revisionato" : input.textState === "finito-da-revisionare" ? ", testo finito da revisionare" : ""}. Il conteggio è stato verificato dal team con la proposta definitiva.</dd></div>
            <div><dt>Prestazioni e file inclusi</dt><dd><ul>{pkg.lineItems.map((li) => <li key={li.key}>{li.label} · {euro(li.amount)}</li>)}</ul></dd></div>
            {pkg.excludes.length > 0 && <div><dt>Non incluso</dt><dd>{pkg.excludes.join(" · ")}</dd></div>}
            <div><dt>Revisioni comprese</dt><dd>I giri di revisione indicati nelle voci sopra{pkg.lineItems.some((li) => li.key === "extraRevisionRound") ? ", con un giro aggiuntivo" : ""}. Ogni consegna passa dalla tua approvazione nell’area autore.</dd></div>
            <div><dt>Tempi e avvio</dt><dd>Tempi {input.urgency === "prioritaria" ? "prioritari, con maggiorazione già inclusa" : "standard"}. {full ? "La lavorazione parte dopo la conferma del pagamento e la ricezione dei materiali, nel rispetto delle condizioni di recesso." : "La lavorazione parte dopo l’acconto e il caricamento dei materiali; il saldo è dovuto alla consegna."}</dd></div>
            <div><dt>Importi</dt><dd>
              {business ? (
                <ul className="author-amounts"><li>Imponibile <strong>{cents(pkg.money.netCents)}</strong></li><li>{vat} <strong>{cents(pkg.money.taxCents)}</strong></li><li>Totale <strong>{cents(pkg.money.grossCents)}</strong></li></ul>
              ) : (
                <ul className="author-amounts"><li>Totale, {policy.vatMode === "exempt" ? "esente IVA" : "IVA inclusa"} <strong>{cents(pkg.money.grossCents)}</strong></li>{policy.vatMode !== "exempt" && <li><small>di cui {vat}: {cents(pkg.money.taxCents)}</small></li>}</ul>
              )}
              {!full&&<><ul className="author-amounts"><li>Da pagare ora (acconto) <strong>{cents(pkg.depositMoney.grossCents)}</strong></li>{payments.schedule.filter((i) => i.kind === "balance").length > 1 ? payments.schedule.filter((i) => i.kind === "balance").map((i) => <li key={i.sequence}>{i.label} <strong>{cents(i.amountCents)}</strong></li>) : <li>Residuo alla consegna <strong>{cents(pkg.money.grossCents - pkg.depositMoney.grossCents)}</strong></li>}</ul>
              {payments.schedule.filter((i) => i.kind === "balance").length > 1 && <small>Rateizzazione del saldo concessa da Proemios, senza interessi: è distinta dalle eventuali rate offerte dal metodo di pagamento (Klarna, Scalapay) sulla singola operazione.</small>}</>}{full&&<p>Pagamento tramite PayPal. Eventuali modalità dilazionate saranno proposte dal provider se disponibili e idonee.</p>}
            </dd></div>
            <div><dt>Documenti</dt><dd>Scheda d’ordine con i dati qui sopra e <Link href={termsHref} target="_blank" rel="noopener">condizioni generali versione {detail.terms.version}</Link> (aggiornate il {detail.terms.updated}). <a href={`/api/platform/quotes/${quoteId}/pdf`}>Scarica la proposta in PDF</a>.{detail.attachment ? <> Allegato specifico per questo lavoro: <a href={`/api/platform/quotes/${quoteId}/attachment`}>{detail.attachment.name}</a> (fa parte della scheda d’ordine).</> : null} Dopo la conferma ricevi il contratto via email e lo trovi sempre qui.</dd></div>
            <div><dt>Recesso</dt><dd>Se acquisti come persona fisica puoi recedere entro 14 giorni dalla conferma, dalla tua area o per email. Se chiedi di iniziare subito, in caso di recesso paghi solo il lavoro già svolto.</dd></div>
          </dl>
          <section className="author-billing">
            <h3>Dati di fatturazione</h3>
            {billing && !editBilling ? <><p>{billingSummary(billing)}</p><button type="button" className="author-text-link" onClick={() => setEditBilling(true)}>Modifica →</button></> : <div className="author-upload"><BillingFields form={form} onChange={setForm} />{billing && <button type="button" className="author-text-link" onClick={() => setEditBilling(false)}>Annulla la modifica</button>}</div>}
          </section>
          <label className="author-terms"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} required /> Ho letto e accetto le <Link href={termsHref} target="_blank" rel="noopener">condizioni generali di contratto e di pagamento</Link> (versione {detail.terms.version}).</label>
          <label className="author-terms"><input type="checkbox" checked={sheet} onChange={(e) => setSheet(e.target.checked)} required /> Ho verificato la scheda d’ordine: servizio, quantità, importi, tempi e condizioni di avvio sono corretti.</label>
          <label className="author-terms"><input type="checkbox" checked={earlyStart} onChange={(e) => setEarlyStart(e.target.checked)} /> Facoltativo: chiedo che la lavorazione inizi subito, anche durante i 14 giorni di recesso. So che in caso di recesso pagherò il lavoro già svolto e che, a servizio completato, il recesso non sarà più esercitabile.</label>
          <label className="author-terms"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} /> {CONSENT_TEXTS.marketingEmail} Non incide sul contratto.</label>
          <div className="author-approval">
            <button className="author-cta" disabled={busy || !terms || !sheet}>{payments.checkoutAvailable ? `Ordine con obbligo di pagare: ${cents(full?pkg.money.grossCents:pkg.depositMoney.grossCents)} ora` : "Ordine con obbligo di pagare"} <ArrowRight size={16} /></button>
            <small>{payments.checkoutAvailable ? (full ? (sandbox?"Pagamento di prova su PayPal, senza denaro reale.":"Pagamento su PayPal; l’incasso è verificato dal server.") : "Pagamento sulla pagina sicura di Stripe con i metodi disponibili. La conferma arriva da Stripe, non dal ritorno a questa pagina.") : "Il pagamento online non è ancora attivo: dopo l’accettazione il team ti indica come procedere."}</small>
          </div>
        </form>
      )}

      {["accepted", "processing", "deposit_paid", "paid"].includes(stage) && pkg && (
        <article className="workspace-card">
          <span className="eyebrow">PAGAMENTI</span>
          <h2>{stage === "paid" ? "Tutto pagato." : stage === "deposit_paid" ? "Acconto confermato." : stage === "processing" ? "Stiamo aspettando la conferma." : full ? "Completa il pagamento." : "Manca solo l’acconto."}</h2>
          <p>Proposta accettata{detail.record.acceptedAt ? ` il ${date(detail.record.acceptedAt)}` : ""}: {pkg.name}, {cents(pkg.money.grossCents)} {policy?.vatMode === "exempt" ? "esente IVA" : "IVA inclusa"}. Le condizioni sono bloccate.</p>
          {payments.contract?.withdrawn && <p className="platform-notice">Hai esercitato il recesso: nessun altro pagamento è dovuto. Il team ti scrive per il rimborso.</p>}
          {payments.schedule.map((item, index) => {
            const nextDue = payments.schedule.findIndex((i) => i.status !== "paid") === index;
            return (
              <div className="author-action-line author-payment-row" key={`${item.kind}-${item.sequence}`}><CreditCard size={20} /><span><strong>{item.label}</strong><small>{cents(item.amountCents)}{item.status === "paid" ? " · confermato" : item.status === "pending" ? " · in elaborazione" : item.kind === "balance" ? " · dopo l’acconto" : ""}</small></span>{item.status === "paid" ? <span className="status-pill peach"><Check size={14} /> Pagato</span> : nextDue && !payments.contract?.withdrawn ? <button className="author-cta" disabled={busy || !payments.checkoutAvailable} onClick={() => pay(item.kind)}>{item.status === "pending" ? "Riprendi il pagamento" : `Paga ${item.kind === "full" ? "ora" : item.kind === "deposit" ? "l’acconto" : "la rata"}`} <ArrowRight size={16} /></button> : <small>{item.kind === "balance" ? "Più avanti" : ""}</small>}</div>
            );
          })}
          {pending && <p className="platform-notice">{full ? "Pagamento in attesa: riprendi la stessa sessione oppure verifica lo stato con il team." : "Un pagamento è in attesa di conferma. Con bonifico o addebito SEPA servono alcuni giorni lavorativi: non ripetere l’operazione, ti avvisiamo noi."}</p>}
          {payments.invoices.length > 0 && <div className="author-invoices">{payments.invoices.map((f) => <div className="author-action-line" key={f.id}><FileText size={18} /><span><strong>{f.status==="sandbox" ? "Registrazione di prova (non fiscale)" : f.number ? `Fattura n. ${f.number}` : "Fattura"} · {f.kind === "full" ? "pagamento integrale" : f.kind === "deposit" ? "acconto" : "saldo"}</strong><small>{cents(f.grossCents)}</small></span>{f.number && <a href={`/api/platform/invoices/${f.id}/pdf`}>Scarica PDF</a>}</div>)}</div>}
          {payments.project && <Link className="author-cta" href={`/area-autore?progetto=${payments.project.id}` as Route}>Vai al progetto <ArrowRight size={16} /></Link>}
          {payments.project && !payments.project.startedAt && <small>Puoi già caricare i materiali. Per questo servizio la lavorazione parte dopo il {payments.project.startCondition === "balance" ? "saldo" : "l’acconto"} confermato.</small>}
        </article>
      )}
      {detail.contract && (
        <article className="workspace-card">
          <span className="eyebrow">IL TUO CONTRATTO</span>
          <h2>Scheda d’ordine e condizioni generali versione {detail.contract.termsVersion}.</h2>
          <p>Accettato il {date(detail.contract.acceptedAt)}{detail.contract.acceptances.earlyStart ? ", con richiesta di avvio immediato" : ""}. {detail.contract.stableCopy ? "La copia archiviata è identica a quella inviata via email." : "La copia viene rigenerata dai dati registrati al momento dell’accettazione."}</p>
          <div className="author-approval">
            <a className="author-cta" href={detail.contract.pdfUrl}><FileText size={16} /> Scarica il contratto (PDF)</a>
            {detail.contract.consumer && !detail.contract.withdrawalRequestedAt && detail.contract.withdrawalDeadline && new Date(detail.contract.withdrawalDeadline).getTime() > Date.now() && (
              <button type="button" className="author-text-link" aria-expanded={withdrawalOpen} aria-controls="withdrawal-declaration" disabled={busy} onClick={() => setWithdrawalOpen(open => !open)}>Recedere dal contratto qui (entro il {date(detail.contract.withdrawalDeadline)}) →</button>
            )}
            {detail.contract.withdrawalRequestedAt && <small>Recesso richiesto il {date(detail.contract.withdrawalRequestedAt)}.</small>}
          </div>
          {withdrawalOpen && detail.contract.consumer && !detail.contract.withdrawalRequestedAt && detail.contract.withdrawalDeadline && new Date(detail.contract.withdrawalDeadline).getTime() > Date.now() && (
            <form id="withdrawal-declaration" className="platform-form mt-6" onSubmit={(event) => {
              event.preventDefault();
              run(async () => {
                await platformApi(`contracts/${detail.contract!.id}/withdraw`, "POST", { ...(withdrawalNote.trim() ? { note: withdrawalNote.trim() } : {}) });
                setWithdrawalOpen(false);
                setWithdrawalNote("");
                setNotice("Dichiarazione di recesso ricevuta. Riceverai per email la ricevuta con data, ora e contenuto della richiesta.");
                setReload(x => x + 1);
              });
            }}>
              <h3>Conferma la dichiarazione di recesso</h3>
              <p>Richiedente: {user.name}<br/>Contratto: {detail.contract.id}</p>
              <p>Con la conferma dichiari di voler recedere da questo contratto. Nessuna motivazione è obbligatoria.</p>
              <label>Nota facoltativa<textarea value={withdrawalNote} maxLength={2000} onChange={event => setWithdrawalNote(event.target.value)} rows={3}/></label>
              <div className="author-approval">
                <button type="submit" className="author-cta" disabled={busy}>Conferma il recesso</button>
                <button type="button" className="author-text-link" disabled={busy} onClick={() => setWithdrawalOpen(false)}>Annulla</button>
              </div>
            </form>
          )}
        </article>
      )}
    </Shell>
  );
}
function PackageCard({ p, chosen, estimate = false, vat, full=false, onChoose }: { p: Package; chosen: boolean; estimate?: boolean; vat: string; full?:boolean; onChoose?: () => void }) {
  const body = (
    <>
      <strong>{p.name}{p.recommended ? " · consigliato" : ""}</strong>
      <h3>{cents(p.money.grossCents)}</h3>
      <small>{estimate ? "stima " : ""}{vat ? `${vat} inclusa` : ""}{!estimate&&!full?` · acconto ${cents(p.depositMoney.grossCents)}`:""}</small>
      <ul>{p.lineItems.map((li) => <li key={li.key}>{li.label}</li>)}</ul>
    </>
  );
  return onChoose ? <button type="button" className={`author-quote-card${chosen ? " chosen" : ""}`} aria-pressed={chosen} onClick={onChoose}>{body}</button> : <div className={`author-quote-card${chosen ? " chosen" : ""}`}>{body}</div>;
}
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="author-workspace proemios-author-real author-confirm">
      <div className="author-main">
        <header className="author-topbar"><Link href="/area-autore" className="author-text-link">← La tua area</Link><Link href="/" className="author-logo">proemios</Link></header>
        <main id="contenuto" className="author-content">{children}</main>
      </div>
    </div>
  );
}
