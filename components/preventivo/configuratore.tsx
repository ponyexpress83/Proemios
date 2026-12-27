"use client";
import { readSessionAttribution, sessionVisitorKey } from "@/lib/attribution-client";
import { readAdsMeasurementGrant } from "@/lib/ads-measurement-client";
import { trackEvent, type ConversionEvent } from "@/lib/analytics";

import { contattoPreventivoSchema } from "@/lib/validation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bottone } from "@/components/ui/bottone";
import { Campo, InputFile, Input, AreaTesto } from "@/components/ui/campi";
import { Filetto, cx } from "@/components/ui/primitivi";
import { RisultatoPreventivo } from "./risultato";
import { ScelteContatto, sceltaIniziale, scelteDaInviare, type SceltaContatto } from "@/components/moduli/scelte-contatto";
import { Costi, Importi } from "./costi";
import { VoiceBrief } from "./voice-brief";
import { TIPI_PROGETTO, STATI_TESTO, QUANTITA_MATERIALE, PRESET_PAROLE, SERVIZI, TEMPI } from "./opzioni";
import { computeQuote, type ProjectType, type TextState, type ServiceKey, type QuoteResult, type PackageTier } from "@/lib/pricing";
import { FlussoAnalisi } from "@/components/analisi/flusso";
import { Report } from "@/components/analisi/report";
import type { ReportCompleto } from "@/lib/ai";
import { hasManuscript, applyAnalysisWords, type QuotePrefill } from "@/lib/quote-brief";
import { purchasePath } from "@/lib/platform/commercial";
import { suggestedExtras } from "@/lib/quote-journey";
import { wordsFromFile } from "@/lib/word-count";
import { describeLength, estimateFromWords, measureText, type TextLength } from "@/lib/length";
import type { MaterialAmount } from "@/config/pricing";
import { UI } from "@/config/copy";
import { numero } from "@/lib/format";
import { buildRequestDetails, defaultServiceCatalog, euroCents, vatLabel, withVat, wordsFrom, wordsTo, EDITING_LEVELS, EXTRA_CATEGORIES, GENRES, BUDGET_LABELS, TIMING_LABELS, LENGTH_UNITS, PROCESSING, type ExtraCategory, type ExtraItem, type LengthUnit, type QuoteDetails, type QuoteRequestDetails, type ServiceCatalog, type VatPolicy } from "@/lib/service-catalog";

interface Stato {
  tipo: ProjectType | null;
  statoTesto: TextState | null;
  parole: number;
  materiale: MaterialAmount;
  servizi: ServiceKey[];
  soloServizio: boolean;
  writingOnly: boolean;
  preferredTier: PackageTier | null;
  introCallRequested: boolean;
  tempi: "standard" | "prioritaria";
  unita: LengthUnit;
  extras: string[];
  genere: keyof typeof GENRES | "";
  lavorazione: QuoteDetails["processing"];
  livelloEditing: "" | "standard" | "approfondito";
  nome: string;
  email: string;
  telefono: string;
  note: string;
  budget: "" | NonNullable<QuoteDetails["budget"]>;
  tempiProgetto: "" | NonNullable<QuoteDetails["timing"]>;
  contatti: SceltaContatto;
}
type Question = "tipo" | "testo" | "dimensione" | "servizi" | "tempi" | "extra";
const QUESTIONS: Question[] = ["tipo", "testo", "dimensione", "servizi", "tempi", "extra"];
const DEFAULT_VAT: VatPolicy = { vatMode: "excluded", vatRateBps: 2200 };
const PROCESSING_NOTES: Record<QuoteDetails["processing"], string> = {
  no_preference: "Decide il team in base al lavoro: ogni intervento resta comunque di un professionista.",
  human_only: "Nessuno strumento di AI generativa sul tuo testo. Lo registriamo sul progetto e vale per tutta la lavorazione.",
  ai_assisted: "Strumenti di AI a supporto dell'editor, che decide e verifica ogni intervento.",
};
/** «50.000» sono cinquantamila, «173,4» o «173.4» centosettantatré virgola quattro. */
export const parseLength = (raw: string) => { const n = Number(raw.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const priceLabel = (item: ExtraItem) => (item.priceCents === null ? "su preventivo" : item.unit === "per_cartella" ? `${euroCents(item.priceCents)} a cartella` : euroCents(item.priceCents));
const TITLES: Record<Question, string> = {
  tipo: "Che tipo di libro vuoi realizzare?",
  testo: "A che punto è il testo?",
  dimensione: "Quanto sarà lungo il libro?",
  servizi: "Di quali servizi hai bisogno?",
  tempi: "Hai una scadenza?",
  extra: "Vuoi aggiungere altro?",
};
const MEMORIA = "proemios:preventivo:v1";
type Memoria = { v: 1; search: string; stato: Omit<Stato, "nome" | "email" | "telefono" | "note" | "contatti">; answered: string[]; atProposal: boolean; lenText: string | null };
const MOMENTS = ["Il tuo progetto", "La tua proposta", "Conferma"] as const;
function track(name: string, quoteId?: string) {
  try {
    if (typeof navigator !== "undefined" && navigator.doNotTrack === "1") return;
    const visitor = sessionVisitorKey();
    trackEvent(name as ConversionEvent);
    void fetch("/api/eventi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, ...(quoteId ? { quoteId } : {}), ...(visitor ? { visitor } : {}) }), keepalive: true }).catch(() => {});
  } catch {
    /* la misurazione non deve mai bloccare il percorso */
  }
}
/**
 * Il preventivatore in tre momenti: il progetto (domande progressive, solo
 * quelle senza risposta), la proposta (stima dal listino e contatti), la
 * conferma (sulla piattaforma, o la richiesta di valutazione al team).
 * Le risposte già date, dall'assistente o da una pagina servizio, restano
 * modificabili e non si chiedono due volte. Importi e acquistabilità li
 * decide sempre il server.
 */
export function Configuratore({ precompilato, demoMode = false, analysisReady = false, accountsReady = true, purchaseReady = true, leadCaptureReady = true, calendarUrl = null, whatsappUrl = null, retention = 30, catalog = defaultServiceCatalog, vat = DEFAULT_VAT }: { demoMode?: boolean; analysisReady?: boolean; accountsReady?: boolean; purchaseReady?: boolean; leadCaptureReady?: boolean; calendarUrl?: string | null; whatsappUrl?: string | null; retention?: number; precompilato?: QuotePrefill; catalog?: ServiceCatalog; vat?: VatPolicy }) {
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [analysisReport, setAnalysisReport] = useState<ReportCompleto | null>(null);
  const [analysisBusy, setAnalysisBusy] = useState(false);
  const [answered, setAnswered] = useState<Set<Question>>(() => {
    const set = new Set<Question>();
    if (precompilato?.tipo) set.add("tipo");
    if (precompilato?.statoTesto || precompilato?.tipo === "memoir" || precompilato?.tipo === "solo-grafica") set.add("testo");
    if (precompilato?.parole) set.add("dimensione");
    if (precompilato?.servizi?.length) set.add("servizi");
    if (precompilato?.tempi) set.add("tempi");
    return set;
  });
  const [editing, setEditing] = useState<Question | null>(null);
  const [atProposal, setAtProposal] = useState(false);
  const question = useRef<HTMLHeadingElement>(null);
  const submissionKey = useRef<string | null>(null);
  const started = useRef(false);
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [trap, setTrap] = useState("");
  const [pasted, setPasted] = useState("");
  const [countNote, setCountNote] = useState("");
  // Misura esatta dell'ultimo testo contato: vale finché il numero di parole resta quello.
  const [measured, setMeasured] = useState<TextLength | null>(null);
  const [risultato, setRisultato] = useState<{ esito: QuoteResult; quoteId: string; demo: boolean; commercialState: "estimate" | "offer"; expiresAt: string | null; dettagli: QuoteRequestDetails | null; preferredTier?: PackageTier } | null>(null);
  // Ciò che l'utente ha scritto nell'unità scelta; null = si ricava dalle parole.
  const [lenText, setLenText] = useState<string | null>(null);
  const [s, setS] = useState<Stato>({
    tipo: precompilato?.tipo ?? null,
    statoTesto: precompilato?.statoTesto ?? (precompilato?.tipo === "memoir" ? "solo-materiali" : precompilato?.tipo === "solo-grafica" ? "finito-revisionato" : null),
    parole: precompilato?.parole ?? 50_000,
    materiale: precompilato?.materiale ?? "parziale",
    servizi: precompilato?.servizi ?? [],
    soloServizio: precompilato?.soloServizio ?? Boolean(precompilato?.servizi?.length === 1),
    writingOnly: true,
    preferredTier: null,
    introCallRequested: false,
    tempi: precompilato?.tempi ?? "standard",
    unita: "parole",
    extras: [],
    genere: "",
    lavorazione: "no_preference",
    livelloEditing: "",
    nome: "",
    email: "",
    telefono: "",
    note: precompilato?.contesto ?? "",
    budget: "",
    tempiProgetto: "",
    contatti: sceltaIniziale,
  });
  function agg<K extends keyof Stato>(k: K, v: Stato[K]) {
    setS((prec) => ({ ...prec, [k]: v }));
    setFieldErrors((e) => ({ ...e, [k]: "" }));
  }
  const soloMateriali = s.statoTesto === "solo-materiali";
  const manuscript = s.tipo && s.statoTesto ? hasManuscript({ projectType: s.tipo, textState: s.statoTesto }) : false;
  const soloGrafica = s.tipo === "solo-grafica";
  const pricingInput = useMemo(() => (s.tipo && s.statoTesto && s.parole >= 1 ? {
    projectType: s.tipo,
    textState: s.statoTesto,
    wordCount: s.parole,
    materialAmount: soloMateriali ? s.materiale : undefined,
    requestedServices: soloMateriali && s.writingOnly ? [] : !soloMateriali && s.soloServizio ? [] : s.servizi,
    singleService: !soloMateriali && s.soloServizio && s.servizi.length === 1 ? s.servizi[0] : undefined,
    ...(soloMateriali && s.writingOnly ? { writingOnly: true } : {}),
    urgency: s.tempi,
  } : null), [s, soloMateriali]);
  // Anteprima calcolata in locale: stesso motore puro del server, mai un prezzo inventato.
  const anteprima: QuoteResult | null = useMemo(() => {
    if (!pricingInput) return null;
    try { return computeQuote(pricingInput); } catch { return null; }
  }, [pricingInput]);
  const pacchettiAnteprima = anteprima ? anteprima.packages.filter((p, i, all) => all.findIndex((o) => o.tier === p.tier) === i) : [];
  const selectedPreview = pacchettiAnteprima.find(p => p.tier === s.preferredTier) ?? pacchettiAnteprima.find(p => p.recommended);
  const pathKind = pricingInput ? purchasePath(pricingInput) : null;
  const editingAsked = s.servizi.includes("editing") || (!s.soloServizio && manuscript && s.statoTesto !== "finito-revisionato");
  const scelte: QuoteDetails = useMemo(() => ({ extras: s.extras, processing: s.lavorazione, lengthUnit: s.unita, ...(s.genere ? { genre: s.genere } : {}), ...(s.livelloEditing && editingAsked ? { editingLevel: s.livelloEditing } : {}), ...(s.budget ? { budget: s.budget } : {}), ...(s.tempiProgetto ? { timing: s.tempiProgetto } : {}), ...(s.introCallRequested ? { introCallRequested: true } : {}) }), [s.extras, s.lavorazione, s.unita, s.genere, s.livelloEditing, editingAsked, s.budget, s.tempiProgetto, s.introCallRequested]);
  // Riepilogo dei costi: stessa funzione pura che usa il server quando salva il preventivo.
  const dettagli: QuoteRequestDetails | null = useMemo(() => {
    return anteprima && selectedPreview ? buildRequestDetails({ details: scelte, catalog, wordCount: anteprima.wordCount, baseCents: Math.round(selectedPreview.total * 100), complex: pathKind === "complex", vat }) : null;
  }, [anteprima, selectedPreview, scelte, catalog, pathKind, vat]);
  const recommendedExtras = pricingInput ? suggestedExtras(catalog, pricingInput, selectedPreview) : [];
  const extraItems = catalog.items.filter((i) => i.active && !recommendedExtras.some(r => r.key === i.key));
  const firstMissing = QUESTIONS.find((q) => !answered.has(q)) ?? null;
  const current: Question | null = editing ?? (atProposal ? null : firstMissing);
  const moment = risultato ? 3 : current ? 1 : 2;
  const stepIndex = current ? QUESTIONS.indexOf(current) : QUESTIONS.length;
  useEffect(() => {
    if (!started.current) { started.current = true; track("quote_started"); }
  }, []);
  // Le risposte (mai nome, email, telefono o note) restano nella scheda del browser:
  // una ricarica o il tasto Indietro non fanno ripartire da capo. Solo se la pagina
  // è stata aperta con gli stessi parametri, così un link nuovo vale sempre.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const n = (window.history.state as { proemiosPreventivo?: unknown } | null)?.proemiosPreventivo;
    if (typeof n === "number") histN.current = n;
    try {
      const raw = sessionStorage.getItem(MEMORIA);
      if (!raw) return;
      const salvato = JSON.parse(raw) as Memoria;
      if (salvato.v !== 1 || salvato.search !== window.location.search) return;
      setS((prev) => ({ ...prev, ...salvato.stato }));
      setAnswered(new Set(salvato.answered.filter((q): q is Question => (QUESTIONS as string[]).includes(q))));
      setAtProposal(salvato.atProposal);
      setLenText(salvato.lenText);
    } catch {
      /* memoria non disponibile: si riparte dal primo passo */
    }
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    try {
      if (risultato) { sessionStorage.removeItem(MEMORIA); return; }
      const { nome: _n, email: _e, telefono: _t, note: _no, contatti: _c, ...stato } = s;
      const memoria: Memoria = { v: 1, search: window.location.search, stato, answered: [...answered], atProposal, lenText };
      sessionStorage.setItem(MEMORIA, JSON.stringify(memoria));
    } catch {
      /* navigazione privata o spazio pieno: il preventivo funziona lo stesso */
    }
  }, [s, answered, atProposal, lenText, risultato]);
  useEffect(() => {
    if (moment === 2 && !risultato) track("estimate_viewed");
  }, [moment, risultato]);
  const previousKey = useRef<string>("");
  const fromHistory = useRef(false);
  const backRef = useRef<() => boolean>(() => false);
  const forwardRef = useRef<() => boolean>(() => false);
  const histN = useRef(0);
  useEffect(() => {
    const key = `${moment}:${current ?? "proposta"}`;
    if (previousKey.current === key) return;
    const firstRender = previousKey.current === "";
    previousKey.current = key;
    // All'apertura la pagina resta in cima: fuoco e scorrimento solo al cambio di passo.
    if (firstRender) return;
    // Ogni passo entra nella cronologia: il tasto Indietro del browser torna al passo prima.
    if (fromHistory.current) fromHistory.current = false;
    else if (!risultato) { histN.current += 1; window.history.pushState({ proemiosPreventivo: histN.current }, ""); }
    question.current?.focus({ preventScroll: true });
    question.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [moment, current, risultato]);
  const valid = (q: Question): boolean => {
    switch (q) {
      case "tipo": return s.tipo !== null;
      case "testo": return s.statoTesto !== null;
      case "dimensione": return Number.isInteger(s.parole) && s.parole > 0 && s.parole <= 2_000_000;
      case "servizi": return soloMateriali || !s.soloServizio || s.servizi.length === 1;
      case "tempi": return true;
      case "extra": return true;
    }
  };
  function answer(q: Question) {
    setAnswered((prev) => new Set(prev).add(q));
    setEditing(null);
    setErrore("");
  }
  /** Torna al passo precedente; false se si è già al primo. */
  function back(): boolean {
    if (current) {
      const index = QUESTIONS.indexOf(current);
      if (index > 0) { const prev = QUESTIONS[index - 1]!; setAnswered((set) => { const next = new Set(set); next.delete(prev); return next; }); setEditing(null); return true; }
      return false;
    }
    // Dalla proposta si torna all'ultima domanda, senza perdere niente.
    setAtProposal(false);
    setEditing("extra");
    return true;
  }
  backRef.current = back;
  forwardRef.current = () => (current && valid(current) ? (answer(current), true) : false);
  useEffect(() => {
    // Indietro del browser = passo precedente; Avanti = conferma il passo, se valido.
    const onPop = (e: PopStateEvent) => {
      const n = typeof (e.state as { proemiosPreventivo?: unknown } | null)?.proemiosPreventivo === "number" ? (e.state as { proemiosPreventivo: number }).proemiosPreventivo : 0;
      const avanti = n > histN.current;
      histN.current = n;
      fromHistory.current = avanti ? forwardRef.current() : backRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const chips = QUESTIONS.filter((q) => answered.has(q) && q !== current).map((q) => ({
    q,
    label: q === "tipo" ? TIPI_PROGETTO.find((o) => o.valore === s.tipo)?.label : q === "testo" ? STATI_TESTO.find((o) => o.valore === s.statoTesto)?.label : q === "dimensione" ? `${numero(s.parole)} parole` : q === "servizi" ? (soloMateriali && s.writingOnly ? "Solo stesura" : s.servizi.length ? `${s.soloServizio ? "Solo " : ""}${s.servizi.map((k) => SERVIZI.find((o) => o.valore === k)?.label).filter(Boolean).join(", ")}` : "Servizi dal percorso") : q === "tempi" ? TEMPI.find((o) => o.valore === s.tempi)?.label : [s.extras.length ? `${s.extras.length} ${s.extras.length === 1 ? "servizio aggiuntivo" : "servizi aggiuntivi"}` : "Nessun servizio aggiuntivo", s.lavorazione === "human_only" ? "senza AI" : s.lavorazione === "ai_assisted" ? "assistita dall'AI" : ""].filter(Boolean).join(" · "),
  }));
  async function countFile(file: File | undefined) {
    if (!file) return;
    setCountNote("");
    try {
      const result = await wordsFromFile(file);
      agg("parole", result.words);
      setLenText(null);
      setMeasured(result.length);
      setCountNote(`${describeLength(result.length)}, contate nel browser (${result.method.toUpperCase()}). Il file non è stato inviato.`);
    } catch (e) {
      setCountNote(e instanceof Error ? e.message : "Conteggio non riuscito: indica il numero a mano.");
    }
  }
  async function calcola() {
    if (!pricingInput || !leadCaptureReady) return;
    const validation = contattoPreventivoSchema.safeParse(s);
    if (!validation.success) {
      const errors: Record<string, string> = {};
      for (const issue of validation.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      setErrore("Controlla i campi evidenziati: servono nome ed email.");
      const first = validation.error.issues[0]?.path[0];
      document.getElementById(first === "nome" ? "pv-nome" : first === "email" ? "pv-email" : "pv-tel")?.focus();
      return;
    }
    setFieldErrors({});
    setInvio(true);
    setErrore("");
    try {
      submissionKey.current ??= crypto.randomUUID();
      const ref = new URL(window.location.href).searchParams.get("ref");
      const adsGrant = readAdsMeasurementGrant();
      const res = await fetch("/api/preventivo", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": submissionKey.current },
        body: JSON.stringify({
          sito: trap,
          ...(ref && /^[a-z0-9]{16}$/.test(ref) ? { ref } : {}),
          input: pricingInput,
          ...(selectedPreview ? { preferredTier: selectedPreview.tier } : {}),
          dettagli: scelte,
          contatto: { nome: s.nome, email: s.email, telefono: s.telefono, note: s.note, ...scelteDaInviare(s.contatti, Boolean(s.telefono.trim())) },
          ...(readSessionAttribution() ? { attribution: readSessionAttribution() } : {}),
          ...(adsGrant ? { adsMeasurement: adsGrant } : {}),
        }),
      });
      const dati = (await res.json()) as { quoteId?: string; demo?: boolean; preventivo?: QuoteResult; errore?: string; commercialState?: "estimate" | "offer"; expiresAt?: string | null; dettagli?: QuoteRequestDetails; preferredTier?: PackageTier };
      if (!res.ok || !dati.quoteId || !dati.preventivo) throw new Error(dati.errore ?? UI.erroreGenerico);
      setRisultato({ esito: dati.preventivo, quoteId: dati.quoteId, demo: dati.demo === true, commercialState: dati.commercialState ?? "estimate", expiresAt: dati.expiresAt ?? null, dettagli: dati.dettagli ?? dettagli, preferredTier: dati.preferredTier ?? selectedPreview?.tier });
      track("proposal_viewed", dati.quoteId);
    } catch (err) {
      setErrore(err instanceof Error ? err.message : UI.erroreGenerico);
    } finally {
      setInvio(false);
    }
  }
  const progress = (
    <div className="mb-8" aria-label="Avanzamento">
      <ol className="quote-moments" aria-label="I tre momenti del preventivo">
        {MOMENTS.map((m, i) => <li key={m} aria-current={moment === i + 1 ? "step" : undefined} className={moment > i + 1 ? "done" : moment === i + 1 ? "current" : ""}><span>{i + 1}</span>{m}</li>)}
      </ol>
      {moment === 1 && (
        <>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="apparato text-ottone">{UI.passo} {stepIndex + 1} {UI.di} {QUESTIONS.length}</span>
            <span className="apparato text-stampa">{current ? ({ tipo: "Progetto", testo: "Testo", dimensione: "Dimensione", servizi: "Servizi", tempi: "Tempi", extra: "Extra e lavorazione" })[current] : ""}</span>
          </div>
          <div className="bg-filetto-notte mt-3 h-px w-full"><div className="bg-ottone h-px transition-all duration-300" style={{ width: `${((stepIndex + 1) / QUESTIONS.length) * 100}%` }} /></div>
        </>
      )}
      {chips.length > 0 && (
        <div className="quote-chips mt-4" aria-label="Le tue risposte">
          {chips.map((c) => <button type="button" key={c.q} onClick={() => { setAtProposal(false); setEditing(c.q); }} title="Modifica questa risposta">{c.label} <span aria-hidden="true">✎</span><span className="sr-only">, modifica</span></button>)}
        </div>
      )}
    </div>
  );

  // ── Momento 3: proposta salvata ───────────────────────────────────────
  if (risultato) {
    return (
      <div>
        {progress}
        <div className="mb-10">
          <p className="apparato text-ottone">{risultato.commercialState === "offer" && accountsReady && purchaseReady ? "Acquisto diretto · proposta acquistabile" : risultato.commercialState === "offer" ? "Prezzo di listino · la conferma con il nostro consulente" : "Stima indicativa · il preventivo definitivo arriva dopo la verifica"}</p>
          <h2 className="font-display text-inchiostro mt-3 text-3xl font-medium">
            {new Set(risultato.esito.packages.map((p) => p.tier)).size === 1 ? "La proposta per il tuo servizio" : "Tre modi di fare questo libro"}
          </h2>
          <p className="prosa text-stampa mt-3 max-w-2xl">
            {risultato.demo
              ? "Questo è un preventivo dimostrativo: nessuna email è stata inviata e nessun pagamento viene addebitato."
              : risultato.commercialState === "offer"
                ? accountsReady && purchaseReady ? "Prezzo e condizioni sono quelli di listino per questo servizio: puoi confermare e pagare l'acconto dopo aver creato l'account." : "Prezzo e condizioni sono quelli di listino per questo servizio: il nostro consulente ti contatta per la conferma."
                : accountsReady
                  ? "È una stima dal listino sui dati inseriti. Per renderla definitiva il team verifica il progetto: lo chiedi con un clic dalla tua area, dopo aver creato l'account."
                  : "È una stima dal listino sui dati inseriti. Per renderla definitiva il team verifica il progetto e ti ricontatta."}
          </p>
        </div>
        <RisultatoPreventivo esito={risultato.esito} quoteId={risultato.quoteId} commercialState={risultato.commercialState} expiresAt={risultato.expiresAt} demo={risultato.demo} dettagli={risultato.dettagli} accountsReady={accountsReady} purchaseReady={purchaseReady} initialTier={risultato.preferredTier} calendarUrl={calendarUrl} whatsappUrl={whatsappUrl} consultationThresholdCents={catalog.consultationThresholdCents} complexProject={pathKind === "complex"} />
      </div>
    );
  }

  // ── Momento 2: la proposta ────────────────────────────────────────────
  if (!current) {
    return (
      <div className="quote-wizard grid gap-10 lg:grid-cols-[1.7fr_1fr]">
        <div>
          {progress}
          <h2 ref={question} tabIndex={-1} className="wizard-question">La tua proposta</h2>
          {anteprima ? (
            <>
              <p className="glossa text-stampa mb-4">
                {pathKind === "standard"
                  ? "Servizio singolo con prezzo di listino: la proposta è coerente con quanto hai scelto, senza servizi aggiunti."
                  : pathKind === "complex"
                    ? "Per questo progetto il team costruisce con te una proposta per fasi: questa è una stima di partenza."
                    : "Stima dal listino per i dati inseriti. Dopo la verifica del testo il team la conferma: se il lavoro è meno di quanto stimato, il prezzo scende."}
              </p>
              <div className={cx("grid gap-4", pacchettiAnteprima.length >= 3 ? "sm:grid-cols-3" : pacchettiAnteprima.length === 2 ? "sm:grid-cols-2" : "max-w-xl")}>
                {pacchettiAnteprima.map((p) => (
                  <div key={p.tier} className={cx("rounded-scheda border p-5", p.tier === selectedPreview?.tier ? "border-ottone bg-carta-alta ring-ottone/25 ring-1" : "border-filetto bg-carta-alta")}>
                    <p className="font-display text-inchiostro text-xl">{p.name}</p>
                    {/* La cifra principale è quella che il cliente paga: il totale con IVA. */}
                    <p className="text-inchiostro mt-2"><span className="cifre text-2xl">{euroCents(withVat(Math.round(p.total * 100) + (dettagli?.extrasSummary.pricedCents ?? 0), vat).grossCents)}</span>{vat.vatMode !== "exempt" && <span className="apparato text-stampa ml-2">IVA inclusa</span>}</p>
                    <Importi p={p} vat={vat} extrasCents={dettagli?.extrasSummary.pricedCents ?? 0} pendingExtras={Boolean(dettagli?.extrasSummary.lines.length)} />
                    <ul className="mt-3 space-y-1">{p.lineItems.map((li) => <li key={li.key} className="font-lettura text-stampa text-sm">{li.label}</li>)}</ul>
                    {pacchettiAnteprima.length > 1 && <button type="button" className="mt-4 rounded-campo border border-filetto-forte px-3 py-2 text-sm" aria-pressed={p.tier === selectedPreview?.tier} onClick={() => agg("preferredTier", p.tier)}>{p.tier === selectedPreview?.tier ? "Percorso scelto" : "Scegli questo percorso"}</button>}
                  </div>
                ))}
              </div>
              <p className="glossa text-stampa mt-3">{anteprima.disclaimer}</p>
              {dettagli && selectedPreview && <Costi dettagli={dettagli} consigliato={selectedPreview} />}
            </>
          ) : (
            <p className="prosa text-stampa">Completa le risposte per vedere la stima.</p>
          )}
          <Filetto className="my-8" tono="carta" />
          {!leadCaptureReady ? <p role="status" className="prosa text-stampa">La stima è disponibile, ma il salvataggio online non è ancora attivo. Scrivici a <a className="underline" href="mailto:info@proemios.io">info@proemios.io</a> per proseguire.</p> : <>
          <h3 className="font-display text-inchiostro text-xl">Salva la proposta e continua</h3>
          <p className="glossa text-stampa mt-1 mb-5">Ti scriviamo per ritrovarla quando vuoi. Il telefono è facoltativo: ti chiamiamo o scriviamo su WhatsApp solo se lo scegli tu.</p>
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo id="pv-nome" label="Nome" obbligatorio errore={fieldErrors.nome}>{(p) => <Input {...p} tono="carta" value={s.nome} onChange={(e) => agg("nome", e.target.value)} autoComplete="name" />}</Campo>
              <Campo id="pv-email" label="Email" obbligatorio errore={fieldErrors.email}>{(p) => <Input {...p} tono="carta" type="email" value={s.email} onChange={(e) => agg("email", e.target.value)} autoComplete="email" />}</Campo>
            </div>
            <Campo id="pv-tel" label="Telefono" hint="Facoltativo" errore={fieldErrors.telefono}>{(p) => <Input {...p} tono="carta" type="tel" value={s.telefono} onChange={(e) => agg("telefono", e.target.value)} autoComplete="tel" />}</Campo>
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo id="pv-budget" label="Budget indicativo" hint="Facoltativo: non cambia il prezzo calcolato">{(p) => <select {...p} className="campo-select w-full rounded-md border border-filetto-forte bg-transparent px-3 py-2.5" value={s.budget} onChange={(e) => agg("budget", e.target.value as Stato["budget"])}><option value="">Preferisco non dirlo</option>{Object.entries(BUDGET_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Campo>
              <Campo id="pv-tempi-progetto" label="Quando vorresti partire" hint="Facoltativo">{(p) => <select {...p} className="campo-select w-full rounded-md border border-filetto-forte bg-transparent px-3 py-2.5" value={s.tempiProgetto} onChange={(e) => agg("tempiProgetto", e.target.value as Stato["tempiProgetto"])}><option value="">Non so ancora</option>{Object.entries(TIMING_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Campo>
            </div>
            <Campo id="pv-note" label="Qualcosa che dovremmo sapere" hint="Facoltativo">{(p) => <AreaTesto {...p} tono="carta" rows={3} value={s.note} onChange={(e) => agg("note", e.target.value)} />}</Campo>
            <div className="hidden" aria-hidden="true"><label htmlFor="pv-sito">Non compilare</label><input id="pv-sito" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></div>
            <fieldset className="rounded-scheda border border-filetto p-4">
              <legend className="font-ui font-medium px-1">Vuoi parlare con noi prima di confermare?</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <Opzione scelta={!s.introCallRequested} label="Preferisco proseguire per iscritto" nota="Ricevi la proposta e puoi fare domande quando vuoi." onClick={() => agg("introCallRequested", false)} />
                <Opzione scelta={s.introCallRequested} label="Vorrei un breve colloquio" nota="Gratuito, su appuntamento, se utile per decidere. Non è una consulenza editoriale sul testo." onClick={() => agg("introCallRequested", true)} />
              </div>
              <p className="glossa text-stampa mt-2">Per i progetti complessi il team ti propone il confronto necessario. L’incontro operativo con l’editor si organizza dopo la conferma e l’incasso previsto.</p>
            </fieldset>
            <Filetto tono="carta" />
            <ScelteContatto id="pv" valore={s.contatti} onChange={(v) => agg("contatti", v)} haTelefono={Boolean(s.telefono.trim())} />
            {errore && <p className="text-ottone text-sm" role="alert">{errore}</p>}
          </div>
          <div className="border-filetto mt-10 flex items-center justify-between border-t pt-6">
            <Bottone variante="secondario" misura="grande" onClick={back} disabled={invio}>← {UI.indietro}</Bottone>
            <Bottone variante="primario" misura="grande" onClick={calcola} disabled={invio || !anteprima}>{invio ? UI.caricamento : "Salva la proposta e continua →"}</Bottone>
          </div>
          </>}
          {!leadCaptureReady && <Bottone variante="secondario" onClick={back}>← {UI.indietro}</Bottone>}
        </div>
        <Riepilogo anteprima={anteprima} demoMode={demoMode} statoTesto={s.statoTesto} dettagli={dettagli} vat={vat} selectedTier={selectedPreview?.tier} singolo={s.soloServizio || (soloMateriali && s.writingOnly)} />
      </div>
    );
  }

  // ── Momento 1: il progetto, una domanda alla volta ────────────────────
  return (
    <div className="quote-wizard grid gap-10 lg:grid-cols-[1.7fr_1fr]">
      <div>
        {progress}
        <div className="min-h-[22rem]">
          <h2 ref={question} tabIndex={-1} className="wizard-question">{TITLES[current]}</h2>
          {current === "tipo" && (
            <>
              <Griglia>{TIPI_PROGETTO.map((o) => <Opzione key={o.valore} scelta={s.tipo === o.valore} label={o.label} nota={o.nota} onClick={() => { agg("tipo", o.valore); if (o.valore === "memoir" && !s.statoTesto) { agg("statoTesto", "solo-materiali"); } if (o.valore === "solo-grafica") agg("statoTesto", "finito-revisionato"); }} />)}</Griglia>
              <p className="glossa text-stampa mt-6" data-testid="su-misura">
                Parti da un archivio di famiglia, una ricerca genealogica, un libro d’impresa o vuoi una comunicazione continuativa? Qui il prezzo non si calcola in automatico:{" "}
                <a href="/contatti?motivo=progetto" className="text-inchiostro underline underline-offset-2">chiedi un preventivo su misura</a>.
              </p>
            </>
          )}
          {current === "testo" && (
            <Griglia>{STATI_TESTO.map((o) => <Opzione key={o.valore} scelta={s.statoTesto === o.valore} label={o.label} nota={o.nota} onClick={() => agg("statoTesto", o.valore)} />)}</Griglia>
          )}
          {current === "dimensione" && (
            <div>
              <p className="font-display text-inchiostro text-xl">{soloMateriali ? "Quanto lungo pensi debba essere il libro finito?" : "Quanto è lungo il testo?"}</p>
              <p className="glossa text-stampa mt-2">{soloMateriali ? "Una stima basta: la definiamo insieme guardando il materiale." : "Indicalo in parole, cartelle, battute o pagine, oppure lascia contare al browser: il testo non viene inviato a nessuno."}</p>
              <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Unità di misura">
                {(Object.keys(LENGTH_UNITS) as LengthUnit[]).map((u) => <button key={u} type="button" aria-pressed={s.unita === u} onClick={() => { agg("unita", u); setLenText(null); }} className={cx("garbo rounded-campo border px-4 py-2 text-sm", s.unita === u ? "border-ottone bg-ottone/15 text-inchiostro" : "border-filetto text-stampa hover:border-ottone")}>{LENGTH_UNITS[u]}</button>)}
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {PRESET_PAROLE.map((p) => <button key={p} type="button" onClick={() => { agg("parole", p); setLenText(null); }} aria-pressed={s.parole === p} className={cx("garbo cifre rounded-campo border px-4 py-2 text-sm", s.parole === p ? "border-ottone bg-ottone/15 text-inchiostro" : "border-filetto text-stampa hover:border-ottone")}>{numero(wordsTo(p, s.unita))}</button>)}
              </div>
              <div className="mt-5 max-w-xs">
                <Campo id="parole" label={`Oppure indica il numero preciso (${LENGTH_UNITS[s.unita].split(" (")[0]!.split(",")[0]!.toLowerCase()})`}>{(p) => <Input {...p} tono="carta" type="text" inputMode="decimal" value={lenText ?? (s.parole ? String(wordsTo(s.parole, s.unita)).replace(".", ",") : "")} onChange={(e) => { const raw = e.target.value.replace(/[^0-9.,]/g, ""); setLenText(raw); const n = parseLength(raw); agg("parole", wordsFrom(n, s.unita)); }} className="cifre text-lg" />}</Campo>
              </div>
              {s.parole > 0 && !soloMateriali && (
                <p className="glossa text-stampa mt-4" data-testid="lunghezza">{describeLength(measured && measured.words === s.parole ? measured : estimateFromWords(s.parole))}. Una cartella editoriale è di 1.800 battute, spazi inclusi: non è una pagina di Word.</p>
              )}
              {manuscript && (
                <details className="quote-count mt-6">
                  <summary>Conta le parole dal testo o dal file</summary>
                  <div className="mt-4 space-y-4">
                    <Campo id="pv-incolla" label="Incolla il testo" hint="Resta nel tuo browser: serve solo a contare.">{(p) => <AreaTesto {...p} tono="carta" rows={4} value={pasted} onChange={(e) => { setPasted(e.target.value); const length = measureText(e.target.value); if (length.words > 0) { agg("parole", length.words); setLenText(null); setMeasured(length); setCountNote(`${describeLength(length)} nel testo incollato.`); } }} />}</Campo>
                    <Campo id="pv-file" label="Oppure scegli un file TXT o DOCX" hint="I PDF non si leggono qui: incolla il testo o scrivi il numero.">{(p) => <InputFile {...p} accept=".txt,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onFile={countFile} />}</Campo>
                    {countNote && <p className="glossa text-stampa" role="status">{countNote}</p>}
                  </div>
                </details>
              )}
              {manuscript && analysisReady && (
                <div className="optional-analysis-step mt-8">
                  <p>Vuoi una prima valutazione del manoscritto? È facoltativa e distinta dal conteggio: metriche del testo e una prima indicazione automatica degli interventi. Richiede nome, email e presa visione della privacy.</p>
                  {!analysisOpen && !analysisReport && <Bottone variante="secondario" className="mt-3" onClick={() => setAnalysisOpen(true)}>Aggiungi la valutazione facoltativa</Bottone>}
                  {analysisReport ? (
                    <>
                      <div className="analysis-count-choice">
                        <button className="button secondary" onClick={() => { setS((prev) => applyAnalysisWords(prev, analysisReport.metriche.parole)); setLenText(null); }}>Usa il conteggio del report</button>
                        <span>{numero(analysisReport.metriche.parole)} parole: applica solo se il file è completo.</span>
                      </div>
                      <Report report={analysisReport} demo={demoMode} onContinue={() => answer("dimensione")} />
                    </>
                  ) : analysisOpen && <FlussoAnalisi giorniConservazione={retention} demoMode={demoMode} onComplete={setAnalysisReport} onBusyChange={setAnalysisBusy} onContinue={() => answer("dimensione")} />}
                </div>
              )}
              {soloMateriali && (
                <div className="mt-8">
                  <p className="font-display text-inchiostro text-lg">Quanto materiale hai già?</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">{QUANTITA_MATERIALE.map((o) => <Opzione key={o.valore} scelta={s.materiale === o.valore} label={o.label} nota={o.nota} onClick={() => agg("materiale", o.valore)} />)}</div>
                </div>
              )}
            </div>
          )}
          {current === "servizi" && soloMateriali && (
            <div>
              <p className="glossa text-stampa mb-5">Puoi chiedere solo la stesura, oppure aggiungere le fasi di pubblicazione. Il costo definitivo della scrittura si conferma dopo la valutazione dei materiali.</p>
              <Griglia>
                <Opzione scelta={s.writingOnly} label="Solo stesura del libro" nota="Scrittura dai tuoi materiali o dalla tua idea, senza grafica e pubblicazione." onClick={() => setS(prev => ({ ...prev, writingOnly: true, servizi: [], soloServizio: false, preferredTier: null }))} />
                <Opzione scelta={!s.writingOnly} label="Stesura e pubblicazione" nota="Scrittura, messa in pagina e servizi editoriali del pacchetto scelto." onClick={() => setS(prev => ({ ...prev, writingOnly: false, servizi: [], soloServizio: false, preferredTier: null }))} />
              </Griglia>
            </div>
          )}
          {current === "servizi" && !soloMateriali && (
            <div>
              <p className="glossa text-stampa mb-5">{soloGrafica ? "Per la sola grafica contano copertina, impaginazione ed EPUB." : "Un solo servizio, senza pacchetti aggiunti, oppure un percorso completo."}</p>
              <div className="mb-5 flex flex-wrap gap-3" role="group" aria-label="Tipo di richiesta">
                <button type="button" aria-pressed={s.soloServizio} className={s.soloServizio ? "rounded-xl border border-[#f16650] bg-[#fff0eb] px-4 py-3" : "rounded-xl border px-4 py-3"} onClick={() => setS((prev) => ({ ...prev, soloServizio: true, servizi: prev.servizi.slice(0, 1) }))}>Solo un servizio</button>
                <button type="button" aria-pressed={!s.soloServizio} className={!s.soloServizio ? "rounded-xl border border-[#f16650] bg-[#fff0eb] px-4 py-3" : "rounded-xl border px-4 py-3"} onClick={() => setS((prev) => ({ ...prev, soloServizio: false }))}>Percorso completo</button>
              </div>
              <Griglia>{SERVIZI.map((o) => <Opzione key={o.valore} scelta={s.servizi.includes(o.valore)} label={o.label} nota={o.nota} casella onClick={() => agg("servizi", s.servizi.includes(o.valore) ? s.servizi.filter((x) => x !== o.valore) : s.soloServizio ? [o.valore] : [...s.servizi, o.valore])} />)}</Griglia>
              {!s.soloServizio && !soloGrafica && s.servizi.length === 1 && (
                <p className="glossa text-stampa mt-4" role="status">
                  Hai scelto un solo servizio: nel percorso completo lo combiniamo con le altre fasi del libro.{" "}
                  <button type="button" className="text-inchiostro underline underline-offset-2" onClick={() => setS((prev) => ({ ...prev, soloServizio: true }))}>Voglio solo questo servizio</button>
                </p>
              )}
            </div>
          )}
          {current === "tempi" && (
            <Griglia>{TEMPI.map((o) => <Opzione key={o.valore} scelta={s.tempi === o.valore} label={o.label} nota={o.nota} onClick={() => agg("tempi", o.valore)} />)}</Griglia>
          )}
          {current === "extra" && (
            <div className="space-y-8">
              <p className="glossa text-stampa">Tutto facoltativo: puoi andare avanti senza scegliere niente.</p>
              {(recommendedExtras.length > 0 || extraItems.length > 0) && (
                <section aria-labelledby="pv-extra-servizi">
                  <h3 id="pv-extra-servizi" className="font-display text-inchiostro text-lg">Servizi aggiuntivi</h3>
                  <p className="glossa text-stampa mt-1">I servizi «su preventivo» non hanno un prezzo fisso: l&rsquo;importo te lo indica il team nella proposta, prima di qualsiasi pagamento.</p>
                  {recommendedExtras.length > 0 && <div className="mt-4"><p className="apparato text-ottone mb-2">Potrebbero esserti utili</p><Griglia>{recommendedExtras.map((i) => <Opzione key={i.key} casella scelta={s.extras.includes(i.key)} label={i.name} nota={`${i.description} Prezzo: ${priceLabel(i)}.`} onClick={() => agg("extras", s.extras.includes(i.key) ? s.extras.filter(k => k !== i.key) : [...s.extras, i.key])} />)}</Griglia></div>}
                  {extraItems.length > 0 && <details className="mt-4"><summary className="cursor-pointer font-ui text-sm underline">Tutti gli altri servizi aggiuntivi</summary>
                    {(Object.keys(EXTRA_CATEGORIES) as ExtraCategory[]).filter(c => extraItems.some(i => i.category === c)).map(c => <div key={c} className="mt-4"><p className="apparato text-stampa mb-2">{EXTRA_CATEGORIES[c]}</p><Griglia>{extraItems.filter(i => i.category === c).map(i => <Opzione key={i.key} casella scelta={s.extras.includes(i.key)} label={i.name} nota={`${i.description} Prezzo: ${priceLabel(i)}.`} onClick={() => agg("extras", s.extras.includes(i.key) ? s.extras.filter(k => k !== i.key) : [...s.extras, i.key])} />)}</Griglia></div>)}
                  </details>}
                </section>
              )}
              <section aria-labelledby="pv-extra-lavorazione">
                <h3 id="pv-extra-lavorazione" className="font-display text-inchiostro text-lg">Come preferisci che lavoriamo sul testo?</h3>
                <p className="glossa text-stampa mt-1">Non cambia il prezzo della stima. La scelta resta registrata sul progetto e la seguono tutte le persone che ci lavorano, fino alla consegna.</p>
                <div className="mt-3 grid gap-3">{(Object.keys(PROCESSING) as Array<QuoteDetails["processing"]>).map((k) => <Opzione key={k} scelta={s.lavorazione === k} label={PROCESSING[k]} nota={PROCESSING_NOTES[k]} onClick={() => agg("lavorazione", k)} />)}</div>
              </section>
              {editingAsked && (
                <section aria-labelledby="pv-extra-editing">
                  <h3 id="pv-extra-editing" className="font-display text-inchiostro text-lg">Che editing pensi ti serva?</h3>
                  <p className="glossa text-stampa mt-1">È un&rsquo;indicazione per il team: il livello effettivo si conferma dopo aver letto il testo.</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">{(Object.keys(EDITING_LEVELS) as Array<keyof typeof EDITING_LEVELS>).map((k) => { const [label, nota] = EDITING_LEVELS[k].split(": "); return <Opzione key={k} scelta={s.livelloEditing === k} label={label!} nota={nota} onClick={() => agg("livelloEditing", s.livelloEditing === k ? "" : k)} />; })}</div>
                </section>
              )}
              <section aria-labelledby="pv-extra-genere">
                <h3 id="pv-extra-genere" className="font-display text-inchiostro text-lg">Di che genere è il libro?</h3>
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby="pv-extra-genere">
                  {(Object.keys(GENRES) as Array<keyof typeof GENRES>).map((g) => <button key={g} type="button" aria-pressed={s.genere === g} onClick={() => agg("genere", s.genere === g ? "" : g)} className={cx("garbo rounded-campo border px-4 py-2 text-sm", s.genere === g ? "border-ottone bg-ottone/15 text-inchiostro" : "border-filetto text-stampa hover:border-ottone")}>{GENRES[g]}</button>)}
                </div>
              </section>
            </div>
          )}
        </div>
        <div className="border-filetto mt-10 flex items-center justify-between border-t pt-6">
          <Bottone variante="secondario" misura="grande" onClick={back} disabled={(stepIndex === 0 && !editing) || invio || analysisBusy}>← {UI.indietro}</Bottone>
          <Bottone variante="primario" misura="grande" onClick={() => answer(current)} disabled={!valid(current) || analysisBusy}>{editing && firstMissing === null ? "Salva la modifica →" : `${UI.avanti} →`}</Bottone>
        </div>
        {current === "tipo" && (
          <div className="mt-10"><VoiceBrief
            initialText={s.note}
            onApply={(input, text) => {
              setS((prev) => ({ ...prev, tipo: input.projectType ?? prev.tipo, statoTesto: input.textState ?? prev.statoTesto, parole: input.wordCount ?? prev.parole, servizi: [...new Set([...prev.servizi, ...(input.requestedServices || [])])], note: text }));
              setAnswered((prev) => { const next = new Set(prev); if (input.projectType) next.add("tipo"); if (input.textState) next.add("testo"); if (input.wordCount) next.add("dimensione"); if (input.requestedServices?.length) next.add("servizi"); return next; });
            }}
          /></div>
        )}
      </div>
      <Riepilogo anteprima={anteprima} demoMode={demoMode} statoTesto={s.statoTesto} dettagli={dettagli} vat={vat} selectedTier={selectedPreview?.tier} singolo={s.soloServizio || (soloMateriali && s.writingOnly)} />
    </div>
  );
}

function Riepilogo({ anteprima, demoMode, statoTesto, dettagli, vat, selectedTier, singolo = false }: { anteprima: QuoteResult | null; demoMode: boolean; statoTesto: TextState | null; dettagli: QuoteRequestDetails | null; vat: VatPolicy; selectedTier?: PackageTier; singolo?: boolean }) {
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-scheda border-filetto bg-carta-alta border p-6">
        <p className="apparato text-ottone">Simulazione · stima anonima</p>
        <p className="glossa text-stampa">Stima {vat.vatMode === "exempt" ? "del totale" : "IVA inclusa"}, senza upload né dati personali. Il prezzo definitivo si conferma con il team.</p>
        {statoTesto === "solo-materiali" && <p className="glossa text-stampa mt-3">Parti da materiali o da un’idea: non ti chiediamo un manoscritto.</p>}
        {anteprima ? (
          <>
            <div className="mt-4 space-y-2">
              {anteprima.packages.filter((p, i, all) => all.findIndex((o) => o.tier === p.tier) === i).map((p) => (
                <div key={p.tier} className={cx("flex items-baseline justify-between gap-3 rounded-[2px] px-3 py-2.5", p.tier === selectedTier ? "bg-ottone/15" : "bg-carta")}>
                  <span className={cx("font-ui text-sm", p.tier === selectedTier ? "text-inchiostro" : "text-stampa")}>{p.name}</span>
                  <span className="cifre text-inchiostro text-sm">{euroCents(withVat(Math.round(p.total * 100) + (dettagli?.extrasSummary.pricedCents ?? 0), vat).grossCents)}</span>
                </div>
              ))}
            </div>
            <button type="button" className="text-link" onClick={() => {
              const text = `PROEMIOS — STIMA INDICATIVA${demoMode ? " DEMO" : ""}\n${anteprima.wordCount} parole\n\n` + anteprima.packages.filter((p, i, all) => all.findIndex(o => o.tier === p.tier) === i).map((p) => `${p.name}: ${euroCents(withVat(Math.round(p.total * 100) + (dettagli?.extrasSummary.pricedCents ?? 0), vat).grossCents)}${vat.vatMode === "exempt" ? "" : " IVA inclusa"}\n${p.includes.join(", ")}`).join("\n\n") + (dettagli ? `\n\nServizi aggiuntivi: ${dettagli.extrasSummary.lines.map((l) => `${l.name} (${l.amountCents === null ? "su preventivo" : euroCents(l.amountCents)})`).join(", ") || "nessuno"}\nPercorso scelto: imponibile ${euroCents(dettagli.totals.netCents)}, ${vatLabel(dettagli.vat)} ${euroCents(dettagli.totals.taxCents)}, totale ${euroCents(dettagli.totals.grossCents)}` : "") + "\n\n" + anteprima.disclaimer;
              const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
              const a = document.createElement("a"); a.href = url; a.download = "proemios-riepilogo-stima.txt"; a.click(); URL.revokeObjectURL(url);
            }}>Scarica la stima, senza dati personali →</button>
            <Filetto className="my-4" tono="carta" />
            {dettagli && (
              <dl className="mb-3 space-y-1 text-xs">
                {dettagli.extrasSummary.lines.length > 0 && <div className="flex justify-between gap-3"><dt className="apparato text-stampa">Servizi aggiuntivi</dt><dd className="cifre text-stampa">{dettagli.totals.extrasCents ? euroCents(dettagli.totals.extrasCents) : "su preventivo"}</dd></div>}
                <div className="flex justify-between gap-3"><dt className="apparato text-stampa">{`${singolo ? "Totale del servizio" : "Totale del percorso scelto"}${dettagli.vat.vatMode === "exempt" ? "" : ", IVA inclusa"}`}</dt><dd className="cifre text-inchiostro">{euroCents(dettagli.totals.grossCents)}</dd></div>
              </dl>
            )}
            <dl className="flex justify-between text-xs"><dt className="apparato text-stampa">Pagine stimate</dt><dd className="cifre text-stampa">{numero(anteprima.estimatedPages)}</dd></dl>
            <p className="glossa text-stampa mt-4">{demoMode ? "Stima dimostrativa: nessuna email sarà inviata. Usa dati di prova per completare il percorso." : "Si aggiorna mentre rispondi. Le proposte saranno verificate con il team prima di definire il lavoro."}</p>
          </>
        ) : (
          <p className="prosa text-stampa mt-4 text-sm">Rispondi alle prime domande e qui compaiono i percorsi con il prezzo.</p>
        )}
      </div>
    </aside>
  );
}

// ── Sotto-componenti ──────────────────────────────────────────────────────

function Griglia({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2">{children}</div>;
}

function Opzione({ scelta, label, nota, onClick, casella = false }: { scelta: boolean; label: string; nota?: string; onClick: () => void; casella?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={scelta} className={cx("garbo rounded-scheda flex items-start gap-3 border p-4 text-left", scelta ? "border-ottone bg-ottone/10" : "border-filetto bg-carta-alta hover:border-ottone/50")}>
      <span className={cx("text-notte mt-0.5 grid size-4 shrink-0 place-items-center border", casella ? "rounded-[2px]" : "rounded-full", scelta ? "border-ottone bg-ottone" : "border-filetto-forte")} aria-hidden>
        {scelta && <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5.2 4 7.2l4-4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </span>
      <span>
        <span className="font-ui text-inchiostro block text-[0.95rem] font-medium">{label}</span>
        {nota && <span className="font-lettura text-stampa mt-0.5 block text-sm">{nota}</span>}
      </span>
    </button>
  );
}
