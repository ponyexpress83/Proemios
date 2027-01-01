import { monthlyBudgetEstimate, BUDGET_MONTHS } from "@/lib/installment-estimate";
import { euro, numero } from "@/lib/format";
import type { QuoteResult } from "@/lib/pricing";
import { euroCents, vatLabel, withVat, type QuoteRequestDetails, type VatPolicy } from "@/lib/service-catalog";

type Pacchetto = QuoteResult["packages"][number];

/**
 * Voci del pacchetto con gli aggiustamenti del motore (sconto volume, urgenza,
 * minimo di progetto) come righe proprie, così la somma torna con il totale.
 * Solo presentazione: gli importi vengono tutti dal server.
 */
export function vociPacchetto(p: Pacchetto): { key: string; label: string; amount: number }[] {
  const voci: { key: string; label: string; amount: number }[] = [...p.lineItems];
  if (p.volumeDiscount > 0) voci.push({ key: "sconto-volume", label: "Sconto volume", amount: -p.volumeDiscount });
  if (p.rushSurcharge > 0) voci.push({ key: "urgenza", label: "Maggiorazione per consegna prioritaria", amount: p.rushSurcharge });
  const resto = Math.round(p.total - (p.subtotal - p.volumeDiscount + p.rushSurcharge));
  if (resto > 0) voci.push({ key: "minimo", label: "Adeguamento al minimo di progetto", amount: resto });
  return voci;
}

/** Stima pubblica: totale comprensivo di imposta e un riferimento di budget neutro.
 * Non modifica le condizioni contrattuali, il deposito interno né gli ordini.
 * Le offerte di credito e il messaggio Pay Later devono essere forniti dal provider.
 */
export function Importi({ p, vat, extrasCents = 0, pendingExtras = false }: { p: Pacchetto; vat: VatPolicy; extrasCents?: number; pendingExtras?: boolean }) {
  const tot = withVat(Math.round(p.total * 100) + extrasCents, vat);
  const monthly = monthlyBudgetEstimate(tot.grossCents);
  return (
    <div className="quote-price-block" data-testid="importi">
      {monthly !== null ? (
        <>
          <div className="quote-monthly">
            <div className="quote-monthly-label">Budget a partire da (stima)</div>
            <div className="quote-monthly-value"><strong>{euroCents(monthly)}</strong><span> / mese</span></div>
            <div className="quote-monthly-duration">Simulazione su {BUDGET_MONTHS} mesi</div>
            <p>Rateizzazione fino a 24 mesi ove disponibile e previa approvazione. La cifra è il solo capitale diviso per 24, non una rata offerta: interessi, TAEG e condizioni effettive possono variare.</p>
          </div>
          <p className="quote-secondary-total">Totale {vat.vatMode === "exempt" ? "del progetto" : "IVA inclusa"}: <strong>{euroCents(tot.grossCents)}</strong></p>
        </>
      ) : <><div className="quote-price-total"><span className="quote-price-label">Totale {vat.vatMode === "exempt" ? "del progetto" : "IVA inclusa"}</span><strong className="quote-price-value">{euroCents(tot.grossCents)}</strong></div><p className="quote-payment-note">Chiedi al team le modalità di pagamento disponibili per questo importo.</p></>}
      {pendingExtras && <p className="quote-payment-note">La simulazione considera solo gli importi già quantificati; gli eventuali servizi su preventivo si aggiungono dopo la verifica.</p>}
      {vat.vatMode !== "exempt" && <details className="quote-tax-details"><summary>Dettaglio IVA</summary>
        <dl><div><dt>Imponibile</dt><dd>{euroCents(tot.netCents)}</dd></div><div><dt>{vatLabel(vat)}</dt><dd>{euroCents(tot.taxCents)}</dd></div></dl>
      </details>}
    </div>
  );
}

/** Riepilogo trasparente del percorso consigliato: voci, servizi aggiuntivi, imponibile, IVA, totale e come si procede. */
export function Costi({ dettagli, consigliato }: { dettagli: QuoteRequestDetails; consigliato: QuoteResult["packages"][number] }) {
  const t = dettagli.totals, righe = dettagli.extrasSummary.lines;
  return (
    <div className="mt-6" data-testid="riepilogo-costi">
    <details className="quote-cost-detail">
      <summary>Voci e servizi inclusi · {consigliato.name}</summary>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {vociPacchetto(consigliato).map((li) => <tr key={li.key}><th scope="row" className="font-lettura text-stampa py-1 pr-3 text-left font-normal">{li.label}</th><td className="cifre text-stampa py-1 text-right whitespace-nowrap">{euro(li.amount)}</td></tr>)}
          {righe.map((l) => <tr key={l.key}><th scope="row" className="font-lettura text-stampa py-1 pr-3 text-left font-normal">{l.name}{l.unit === "per_cartella" && l.unitPriceCents !== null ? ` (${numero(l.quantity)} cartelle × ${euroCents(l.unitPriceCents)})` : ""}</th><td className="cifre text-stampa py-1 text-right whitespace-nowrap">{l.amountCents === null ? "su preventivo" : euroCents(l.amountCents)}</td></tr>)}
        </tbody>
        <tfoot>
          <tr className="border-filetto border-t"><th scope="row" className="font-ui text-inchiostro pt-2 pr-3 text-left font-medium">{dettagli.vat.vatMode === "included" ? "Di cui imponibile" : "Imponibile"}</th><td className="cifre text-inchiostro pt-2 text-right whitespace-nowrap">{euroCents(t.netCents)}</td></tr>
          <tr><th scope="row" className="font-lettura text-stampa py-1 pr-3 text-left font-normal">{vatLabel(dettagli.vat)}</th><td className="cifre text-stampa py-1 text-right whitespace-nowrap">{euroCents(t.taxCents)}</td></tr>
          <tr><th scope="row" className="font-ui text-inchiostro py-1 pr-3 text-left font-medium">Totale{dettagli.vat.vatMode === "exempt" ? "" : " IVA inclusa"}</th><td className="cifre text-inchiostro py-1 text-right text-lg whitespace-nowrap">{euroCents(t.grossCents)}</td></tr>
        </tfoot>
      </table>
      {dettagli.extrasSummary.onRequest.length > 0 && <p className="glossa text-stampa mt-3">Non compresi nel totale, perché su preventivo: {dettagli.extrasSummary.onRequest.join(", ")}.</p>}

    </details>
      <p className="font-lettura text-inchiostro mt-3 text-sm" data-testid="percorso">{dettagli.journey === "direct" ? "Verifichiamo la fattibilità e ti scriviamo con la proposta. Puoi chiedere un breve colloquio conoscitivo, senza obbligo di prenotazione." : "Il commerciale verifica progetto, budget e tempi prima della proposta; un colloquio di approfondimento mirato aiuta a definire il percorso."}</p>
    </div>
  );
}
