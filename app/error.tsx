"use client";

import { useEffect } from "react";
import { Gabbia, Filetto } from "@/components/ui/primitivi";
import { Bottone, BottoneLink } from "@/components/ui/bottone";

/**
 * Errore imprevisto in una pagina: un messaggio chiaro, la possibilità di
 * riprovare e una via d'uscita. Nessun dettaglio tecnico al visitatore; il
 * codice dell'errore serve a ritrovarlo nei log.
 */
export default function Errore({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(JSON.stringify({ evt: "pagina.errore", digest: error.digest ?? null }));
  }, [error]);
  return (
    <Gabbia className="py-24 sm:py-32">
      <div className="mx-auto max-w-lg" role="alert">
        <p className="apparato text-ottone">Qualcosa non ha funzionato</p>
        <h1 className="font-display mt-5 text-[2.2rem] leading-[1.1] font-medium sm:text-[2.8rem]">
          La pagina non si è caricata
        </h1>
        <Filetto className="mt-6" />
        <p className="prosa mt-6">
          Non hai perso niente: preventivi, pagamenti e file restano salvati. Riprova tra un momento; se succede ancora,
          scrivici e indica il codice qui sotto.
        </p>
        {error.digest ? <p className="glossa text-stampa mt-3">Codice: {error.digest}</p> : null}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Bottone misura="grande" onClick={() => reset()}>
            Riprova
          </Bottone>
          <BottoneLink href="/" variante="secondario" misura="grande">
            Torna alla home
          </BottoneLink>
        </div>
      </div>
    </Gabbia>
  );
}
