"use client";
/**
 * «Ricevi il report»: dopo le statistiche gratuite, chi vuole le riceve via
 * email. Partono solo i numeri calcolati nel browser, mai il testo né le
 * parole ripetute (potrebbero contenere nomi). Nome ed email servono a
 * mandare il report; le scelte promozionali restano facoltative e separate.
 */
import { useState } from "react";
import { readSessionAttribution } from "@/lib/attribution-client";
import type { LocalStats } from "@/lib/local-stats";
import { Bottone } from "@/components/ui/bottone";
import { Campo, Input } from "@/components/ui/campi";
import { ScelteContatto, sceltaIniziale, scelteDaInviare, type SceltaContatto } from "@/components/moduli/scelte-contatto";
import { UI } from "@/config/copy";

export function reportNumbers(stats: LocalStats) {
  return {
    parole: stats.length.words,
    frasi: stats.metriche.frasi,
    parolePerFrase: stats.metriche.parolePerFrase,
    gulpease: stats.metriche.gulpease,
    varietaLessicale: stats.varietaLessicale,
    avverbiMentePerMille: stats.avverbiMentePerMille,
    quotaDialogo: stats.quotaDialogo,
    quotaFrasiLunghe: stats.metriche.quotaFrasiLunghe,
  };
}

export function ReportEmail({ stats }: { stats: LocalStats }) {
  const [stato, setStato] = useState<"chiuso" | "aperto" | "invio" | "inviato">("chiuso");
  const [errore, setErrore] = useState("");
  const [scelte, setScelte] = useState<SceltaContatto>(sceltaIniziale);
  const [telefono, setTelefono] = useState("");
  async function invia(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setStato("invio");
    setErrore("");
    try {
      const attribution = readSessionAttribution();
      const res = await fetch("/api/contatto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(attribution ? { attribution } : {}),
          nome: String(fd.get("nome") ?? ""),
          email: String(fd.get("email") ?? ""),
          telefono,
          motivo: "report-analisi",
          statistiche: reportNumbers(stats),
          messaggio: "Vorrei ricevere il report delle statistiche del mio estratto.",
          ...scelteDaInviare(scelte, telefono.trim().length > 0),
          sito: "",
        }),
      });
      const dati = (await res.json()) as { errore?: string };
      if (!res.ok) throw new Error(dati.errore ?? UI.erroreGenerico);
      setStato("inviato");
    } catch (err) {
      setStato("aperto");
      setErrore(err instanceof Error ? err.message : UI.erroreGenerico);
    }
  }
  if (stato === "inviato")
    return (
      <div className="report-email is-sent" role="status">
        <p className="font-ui text-inchiostro text-sm font-medium">Richiesta ricevuta.</p>
        <p className="glossa text-stampa mt-1">Abbiamo registrato la richiesta: riceverai il report con le statistiche all’indirizzo indicato. Il testo è rimasto sul tuo dispositivo.</p>
      </div>
    );
  if (stato === "chiuso")
    return (
      <div className="report-email">
        <p className="font-ui text-inchiostro text-sm font-medium">Vuoi conservare questi numeri?</p>
        <p className="glossa text-stampa mt-1">Te li mandiamo via email, con i passi possibili: parere di un editor o preventivo. Inviamo solo le statistiche, non il testo.</p>
        <Bottone variante="secondario" className="mt-3" onClick={() => setStato("aperto")}>Ricevi il report via email</Bottone>
      </div>
    );
  return (
    <form className="report-email space-y-4" onSubmit={invia} noValidate aria-label="Ricevi il report via email">
      <p className="font-ui text-inchiostro text-sm font-medium">Ricevi il report via email</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="rp-nome" label="Nome" obbligatorio>{(p) => <Input {...p} name="nome" required minLength={2} autoComplete="name" />}</Campo>
        <Campo id="rp-email" label="Email" obbligatorio>{(p) => <Input {...p} name="email" type="email" required autoComplete="email" />}</Campo>
      </div>
      <Campo id="rp-tel" label="Telefono" hint="Facoltativo">{(p) => <Input {...p} name="telefono" type="tel" autoComplete="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />}</Campo>
      <ScelteContatto id="rp" valore={scelte} onChange={setScelte} haTelefono={telefono.trim().length > 0} />
      {errore && <p className="text-esito-critico text-sm" role="alert">{errore}</p>}
      <Bottone type="submit" disabled={stato === "invio"}>{stato === "invio" ? UI.caricamento : "Mandami il report"}</Bottone>
    </form>
  );
}
