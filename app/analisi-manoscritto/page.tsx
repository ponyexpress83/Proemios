import { AnalysisPage } from "@/components/editorial/operational-pages";
import type { Metadata } from "next";
import { env } from "@/lib/env";
import { metadatiPagina } from "@/lib/seo";

export const metadata: Metadata = metadatiPagina({
  titolo: "Analisi gratuita del manoscritto",
  descrizione:
    "Esamina il ritmo delle frasi, la lunghezza e le ripetizioni di un estratto. Leggi il riepilogo e prepara una stima per il tuo libro.",
  path: "/analisi-manoscritto",
});

export default function AnalisiPage() {
  return <AnalysisPage retention={env.MANUSCRIPT_RETENTION_DAYS} />;
}
