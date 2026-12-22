import { AnalysisPage } from "@/components/editorial/operational-pages";
import type { Metadata } from "next";
import { env } from "@/lib/env";
import { metadatiPagina } from "@/lib/seo";

export const metadata: Metadata = metadatiPagina({
  titolo: "Analisi gratuita del manoscritto",
  descrizione:
    "Calcola nel browser leggibilità, lunghezza delle frasi e ripetizioni di un estratto, senza inviarlo a Proemios. Richiedi al team un parere editoriale.",
  path: "/analisi-manoscritto",
});

export default function AnalisiPage() {
  return <AnalysisPage retention={env.MANUSCRIPT_RETENTION_DAYS} />;
}
