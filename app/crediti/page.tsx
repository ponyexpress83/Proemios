import type { Metadata } from "next";
import { Gabbia, Filetto } from "@/components/ui/primitivi";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import { metadatiPagina } from "@/lib/seo";

export const metadata: Metadata = metadatiPagina({
  titolo: "Crediti e licenze",
  descrizione: "Autori, fonti e licenze delle fotografie usate nel sito di Proemios.",
  path: "/crediti",
});

export default function CreditiPage() {
  return (
    <Gabbia className="py-14 sm:py-20">
      <div className="mx-auto max-w-prose">
        <h1 className="font-display text-[2.2rem] leading-[1.1] font-medium sm:text-[2.8rem]">Crediti e licenze</h1>
        <Filetto className="mt-6" />
        <p className="mt-8">
          Le fotografie di terzi usate nel sito, con autore, fonte, licenza e modifiche. Le schermate
          dell’area autore sono di Proemios e mostrano solo dati di prova.
        </p>
        <ul className="mt-10 grid gap-10">
          {IMAGE_CREDITS.map((c) => (
            <li key={c.id} id={c.id} className="scroll-mt-28">
              <h2 className="font-display text-[1.4rem] leading-tight font-medium">{c.soggetto}</h2>
              <dl className="mt-4 grid gap-2 text-[0.98rem] sm:grid-cols-[9rem_1fr]">
                <dt className="text-stampa">Autore</dt>
                <dd>{c.autore}</dd>
                <dt className="text-stampa">Titolo</dt>
                <dd>{c.titolo}</dd>
                <dt className="text-stampa">Fonte</dt>
                <dd>
                  <a href={c.fonte} className="underline underline-offset-4" rel="noopener noreferrer">Wikimedia Commons</a>
                </dd>
                <dt className="text-stampa">Licenza</dt>
                <dd>
                  <a href={c.licenzaUrl} className="underline underline-offset-4" rel="license noopener noreferrer">{c.licenza}</a>
                </dd>
                <dt className="text-stampa">Modifiche</dt>
                <dd>
                  {c.modifiche}
                  {c.derivata && <> {c.derivata}</>}
                </dd>
                <dt className="text-stampa">Dove</dt>
                <dd>{c.dove}</dd>
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </Gabbia>
  );
}
