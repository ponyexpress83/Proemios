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

/**
 * Gli importi di un pacchetto come li paga il cliente: imponibile, IVA,
 * totale, acconto da pagare ora e saldo, tutti con l'IVA calcolata come al
 * checkout (stessa formula di `moneyBreakdown`), così la stima non mostra un
 * acconto senza IVA accanto a un totale con IVA.
 */
export function Importi({ p, vat, extrasCents = 0, pendingExtras = false }: { p: Pacchetto; vat: VatPolicy; extrasCents?: number; pendingExtras?: boolean }) {
  const tot = withVat(Math.round(p.total * 100) + extrasCents, vat), acc = withVat(Math.round(p.deposit * 100), vat);
  const iva = vat.vatMode === "exempt" ? "" : " IVA inclusa";
  const righe: [string, string, boolean?][] = [
    ...(vat.vatMode === "exempt" ? [] : ([["Imponibile", euroCents(tot.netCents)], [vatLabel(vat), euroCents(tot.taxCents)]] as [string, string][])),
    [`Totale${iva}`, euroCents(tot.grossCents), true],
    ...(!pendingExtras ? ([
      [`Acconto alla conferma${iva}`, euroCents(acc.grossCents), true],
      [`Saldo alla consegna${iva}`, euroCents(tot.grossCents - acc.grossCents)],
    ] as [string, string, boolean?][]) : []),
  ];
  return (
    <dl className="mt-3 space-y-1 text-sm" data-testid="importi">
      {righe.map(([k, v, forte]) => (
        <div key={k} className="flex items-baseline justify-between gap-3">
          <dt className={forte ? "font-ui text-inchiostro font-medium" : "font-lettura text-stampa"}>{k}</dt>
          <dd className={(forte ? "text-inchiostro " : "text-stampa ") + "cifre whitespace-nowrap"}>{v}</dd>
        </div>
      ))}
      {pendingExtras && <div className="text-stampa text-xs"><dt>Acconto e saldo</dt><dd>Da definire nella proposta definitiva con gli extra richiesti.</dd></div>}
    </dl>
  );
}

/** Riepilogo trasparente del percorso consigliato: voci, servizi aggiuntivi, imponibile, IVA, totale e come si procede. */
export function Costi({ dettagli, consigliato }: { dettagli: QuoteRequestDetails; consigliato: QuoteResult["packages"][number] }) {
  const t = dettagli.totals, righe = dettagli.extrasSummary.lines;
  return (
    <div className="rounded-scheda border-filetto bg-carta-alta mt-6 border p-5" data-testid="riepilogo-costi">
      <p className="apparato text-ottone">Riepilogo dei costi · percorso {consigliato.name}</p>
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
      <p className="font-lettura text-inchiostro mt-3 text-sm" data-testid="percorso">{dettagli.journey === "direct" ? "Verifichiamo la fattibilità e ti scriviamo con la proposta. Puoi chiedere un breve colloquio conoscitivo, senza obbligo di prenotazione." : "Il commerciale verifica progetto, budget e tempi prima della proposta; un colloquio di approfondimento mirato aiuta a definire il percorso."}</p>
    </div>
  );
}
