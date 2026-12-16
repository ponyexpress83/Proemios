import { euro, numero } from "@/lib/format";
import type { QuoteResult } from "@/lib/pricing";
import { euroCents, vatLabel, type QuoteRequestDetails } from "@/lib/service-catalog";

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
      <p className="font-lettura text-inchiostro mt-3 text-sm" data-testid="percorso">{dettagli.journey === "direct" ? "Per un progetto come questo non serve una videocall: verifichiamo la fattibilità e ti scriviamo con la proposta da confermare." : "Per questo progetto prevediamo un colloquio di approfondimento con il team, prima della proposta definitiva."}</p>
    </div>
  );
}
