import Link from "next/link";
import { BRAND } from "@/config/brand";
export function FileNotice({ demo, retention }: { demo: boolean; retention: number }) {
  return (
    <div className="manuscript-privacy">
      <strong>Prima di condividere il testo</strong>
      <p>
        Carica soltanto un estratto, non il manoscritto integrale. Le metriche riguardano l’estratto fornito.{" "}
        {demo
          ? "In questa demo il giudizio editoriale è un esempio simulato, costruito sulle metriche: usa solo testi sintetici. Nome file, report e contatti restano temporaneamente nella memoria del server demo."
          : "Il giudizio editoriale è automatico: un estratto (fino a circa 8.000 parole) viene elaborato da Anthropic. Non è una lettura integrale di un editor."}
      </p>
      <p>
        Il file non è pubblicato né inviato al team commerciale. Durante l’elaborazione, l’estratto è in un archivio privato, insieme a metriche e report collegati al tuo account. Al termine si tenta di rimuovere subito l’estratto; eventuali ritardi sono gestiti dalla pulizia periodica. Non caricare dati di terzi o contenuti riservati non necessari.
        {retention > 0 ? ` Il report si conserva per ${retention} giorni.` : " I tempi di conservazione sono indicati nell’informativa privacy."} Per chiedere la
        cancellazione scrivi a <a href={"mailto:" + BRAND.email.privacy}>{BRAND.email.privacy}</a>.
      </p>
      <p>
        Il caricamento non trasferisce i diritti sull’opera. Licenze, attribuzione e riservatezza si
        definiscono nei termini e nel contratto; questa analisi non è un deposito dell’opera.
        La richiesta di analisi non autorizza il riuso dell’opera per finalità proprie di Proemios. Contatti e presa visione della privacy servono al report, mentre la stima anonima resta
        disponibile senza upload.
      </p>
      <div>
        <Link href="/privacy">Privacy e fornitori</Link>
        <Link href="/termini">Diritti e condizioni</Link>
      </div>
    </div>
  );
}
