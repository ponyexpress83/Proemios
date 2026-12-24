"use client";

import { useState } from "react";
import { MotivoFeedback } from "./motivo-feedback";
import Link from "next/link";
import type { Route } from "next";
import { BottoneLink } from "@/components/ui/bottone";
import { Filetto, Etichetta, cx } from "@/components/ui/primitivi";
import { euro, numero } from "@/lib/format";
import { PREVENTIVO } from "@/config/copy";
import type { QuoteResult } from "@/lib/pricing";
import { defaultServiceCatalog, euroCents, withVat, commercialLane, type QuoteRequestDetails } from "@/lib/service-catalog";
import { trackEvent } from "@/lib/analytics";
import { Costi, Importi, vociPacchetto } from "./costi";

/**
 * Il risultato salvato. Il pacchetto scelto viene conservato sulla proposta e
 * riproposto dopo registrazione o accesso; il percorso interno di ritorno
 * porta alla pagina di conferma con la scelta ancora presente.
 */
export function RisultatoPreventivo({ esito, quoteId, commercialState = "estimate", expiresAt = null, demo = false, dettagli = null, accountsReady = true, purchaseReady = true, calendarUrl = null, consultationThresholdCents = defaultServiceCatalog.consultationThresholdCents, complexProject, whatsappUrl = null }: { esito: QuoteResult; quoteId: string; commercialState?: "estimate" | "offer"; expiresAt?: string | null; demo?: boolean; dettagli?: QuoteRequestDetails | null; accountsReady?: boolean; purchaseReady?: boolean; calendarUrl?: string | null; consultationThresholdCents?: number; complexProject?: boolean; whatsappUrl?: string | null }) {
  const [chosen, setChosen] = useState<string | null>(esito.packages.find((p) => p.recommended)?.tier ?? null);
  // Senza area autore attiva la vendita è assistita: niente account né pagamento online.
  // Acquisto diretto solo se pagamento e accettazione sono attivi sul server; altrimenti si chiede la proposta.
  const offerReady = commercialState === "offer" && accountsReady && purchaseReady;
  // Sotto la soglia e per i progetti standard non serve una videocall: basta la verifica di fattibilità.
  const consigliato = esito.packages.find((p) => p.recommended);
  const selected = esito.packages.find((p) => p.tier === chosen) ?? consigliato;
  const selectedMoney = dettagli && selected ? withVat(Math.round(selected.total * 100) + dettagli.extrasSummary.pricedCents, dettagli.vat) : null;
  const lane = selectedMoney && dettagli ? commercialLane({
    ...selectedMoney,
    complex: complexProject ?? dettagli.commercialLane === "strategic",
    requiresQuote: dettagli.extrasSummary.onRequest.length > 0,
    thresholdCents: consultationThresholdCents,
  }) : null;
  const direct = lane === "self_service";
  const aboveThreshold = lane !== null && !direct;
  const offer = offerReady && !aboveThreshold;
  const pacchetti = esito.packages.filter((p, i, all) => all.findIndex((o) => o.tier === p.tier) === i);
  const ritorno = (tier: string) => `/area-autore/conferma/${quoteId}?pacchetto=${tier}`;
  const registration = (tier: string) => `/registrati?ritorno=${encodeURIComponent(ritorno(tier))}` as Route;
  const login = (tier: string) => `/accedi?ritorno=${encodeURIComponent(ritorno(tier))}` as Route;
  function choose(tier: string) {
    setChosen(tier);
    if (!demo) void fetch("/api/preventivo/scelta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quoteId, tier }), keepalive: true }).catch(() => {});
  }
  return (
    <div>
      <div className="rounded-scheda border-ottone/50 bg-carta-alta mb-8 border p-6 sm:flex sm:items-center sm:justify-between sm:gap-8">
        <div>
          <p className="apparato text-ottone">{offer ? "Pronta da confermare" : direct ? "Senza videocall" : "Prima di scegliere"}</p>
          <h3 className="font-display text-inchiostro mt-2 text-2xl font-medium">{offer ? "Scegli il pacchetto e conferma dalla tua area." : direct ? "Verifichiamo la fattibilità e ti scriviamo." : dettagli ? "Fissiamo un colloquio di approfondimento." : "Vuoi verificare insieme il preventivo?"}</h3>
          <p className="prosa text-stampa mt-2 max-w-2xl text-sm">
            {offer
              ? `Crea l'account (o accedi): ritrovi questa proposta con il pacchetto scelto e paghi l'acconto in una pagina sola.${expiresAt ? ` La proposta vale fino al ${new Date(expiresAt).toLocaleDateString("it-IT")}.` : ""}`
              : direct
                ? "Per un progetto come questo non serve una videocall: il team controlla che il lavoro sia fattibile nei tempi indicati e ti manda la proposta da confermare. Puoi scriverci per qualsiasi dubbio, senza dover prenotare una call."
                : "Per i progetti editoriali la call resta gratuita: guardiamo il testo, capiamo cosa serve davvero e, se il lavoro è più semplice della stima, adeguiamo il prezzo."}
          </p>
        </div>
        <div className="mt-5 flex shrink-0 flex-col gap-3 sm:mt-0">
          <BottoneLink href={`/contatti?quote=${encodeURIComponent(quoteId)}`} variante={offer || direct ? "secondario" : "primario"}>{direct ? "Scrivi al team" : "Richiedi un colloquio"}</BottoneLink>
          {aboveThreshold && calendarUrl && !demo && <a className="text-sm underline" href={calendarUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("consultation_clicked")}>Prenota una call gratuita</a>}
          {whatsappUrl && !demo && <a className="text-sm underline" href={whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_clicked")}>Scrivi su WhatsApp Business</a>}
          {!demo && <a className="text-sm underline" href="mailto:info@proemios.io">Scrivi via email</a>}
        </div>
      </div>

      <div className={cx("grid gap-5", pacchetti.length >= 3 ? "lg:grid-cols-3" : pacchetti.length === 2 ? "lg:grid-cols-2" : "")} role="group" aria-label="I pacchetti">
        {pacchetti.map((p) => (
          <div key={p.tier} className={cx("rounded-scheda flex flex-col border p-6", chosen === p.tier ? "border-ottone bg-carta-alta ring-ottone/25 ring-1" : "border-filetto bg-carta-alta")}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-inchiostro text-2xl font-medium">{p.name}</h3>
              {p.recommended && <Etichetta tono="ottone">Consigliato</Etichetta>}
            </div>
            <p className="prosa text-stampa mt-2 text-[0.95rem]">{p.headline}</p>
            <Filetto className="my-5" tono="carta" />
            {/* Per il cliente la cifra principale è quella che paga: il totale con IVA, quando l'IVA è nota. */}
            {dettagli ? (
              <p className="text-inchiostro"><span className="cifre text-3xl font-medium">{euroCents(withVat(Math.round(p.total * 100), dettagli.vat).grossCents)}</span>{dettagli.vat.vatMode !== "exempt" && <span className="apparato text-stampa ml-2">IVA inclusa</span>}</p>
            ) : <p className="cifre text-inchiostro text-3xl font-medium">{euro(p.total)}</p>}
            {dettagli ? <Importi p={p} vat={dettagli.vat} /> : <p className="apparato text-stampa mt-2">Acconto {euro(p.deposit)}, saldo a consegna. IVA esclusa: il totale con IVA lo vedi prima di confermare.</p>}
            <Filetto className="my-5" tono="carta" />
            <p className="apparato text-ottone">{PREVENTIVO.incluso}</p>
            <ul className="mt-3 space-y-2">{vociPacchetto(p).map((v) => <li key={v.key} className="flex items-baseline justify-between gap-3 text-sm"><span className="font-lettura text-stampa">{v.label}</span><span className="cifre text-stampa shrink-0">{euro(v.amount)}</span></li>)}</ul>
            {p.excludes.length > 0 ? (
              <><p className="apparato text-stampa mt-5">{PREVENTIVO.escluso}</p><ul className="mt-3 flex-1 space-y-1.5">{p.excludes.map((v, i) => <li key={i} className="font-lettura text-stampa text-sm">{v}</li>)}</ul></>
            ) : <div className="flex-1" />}
            <button type="button" className={cx("garbo rounded-campo mt-6 border px-4 py-2 text-sm", chosen === p.tier ? "border-ottone bg-ottone/15 text-inchiostro" : "border-filetto text-stampa hover:border-ottone")} aria-pressed={chosen === p.tier} onClick={() => choose(p.tier)}>{chosen === p.tier ? "Pacchetto scelto" : "Scegli questo pacchetto"}</button>
            {accountsReady && <BottoneLink href={registration(p.tier)} className="mt-3 w-full" onClick={() => choose(p.tier)}>{offer ? "Crea l’account e conferma →" : "Crea l’account e chiedi la proposta →"}</BottoneLink>}
          </div>
        ))}
      </div>

      {dettagli && consigliato && <Costi dettagli={dettagli} consigliato={consigliato} />}

      <MotivoFeedback quoteId={quoteId} demo={demo} />

      {accountsReady ? (
        <p className="prosa mt-6">
          Abbiamo registrato la richiesta: la conferma arriva all’indirizzo email indicato. Crea l’account con lo stesso indirizzo: appena lo verifichi, ritrovi questa proposta con il pacchetto scelto.{" "}
          <Link href={chosen ? login(chosen) : ("/accedi" as Route)} className="hover:text-ottone underline">Hai già un account? Accedi.</Link>
        </p>
      ) : (
        <p className="prosa mt-6" data-testid="vendita-assistita">
          Abbiamo registrato la richiesta e il pacchetto che hai scelto. Il nostro consulente commerciale ti contatta per verificare il progetto e mandarti la proposta da confermare, con le modalità di pagamento.
        </p>
      )}

      <p className="glossa text-stampa mt-6">Se preferisci dilazionare la spesa, puoi chiedere al team quali opzioni di pagamento rateale sono disponibili per la tua proposta.</p>
      <Filetto className="mt-10" tono="carta" />
      <div className="mt-6 grid gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
        <dl className="flex gap-8">
          <div><dt className="apparato text-stampa">Parole</dt><dd className="cifre text-inchiostro mt-1">{numero(esito.wordCount)}</dd></div>
          <div><dt className="apparato text-stampa">Pagine stimate</dt><dd className="cifre text-inchiostro mt-1">{numero(esito.estimatedPages)}</dd></div>
        </dl>
        <p className="font-lettura text-stampa text-sm leading-relaxed">{offer ? "Prezzo di listino per il servizio scelto: diventa definitivo con la conferma. Eventuali extra facoltativi si concordano con il team." : PREVENTIVO.disclaimerStima}</p>
      </div>
    </div>
  );
}
