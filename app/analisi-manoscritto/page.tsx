import { AnalysisPage } from "@/components/editorial/operational-pages";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { metadatiPagina } from "@/lib/seo";

export const metadata: Metadata = metadatiPagina({
  titolo: "Analisi gratuita del manoscritto",
  descrizione:
    "Calcola nel browser le statistiche di un estratto senza inviare il testo; l’analisi assistita dall’AI è riservata all’area autore." ,
  path: "/analisi-manoscritto",
});

export default async function AnalisiPage({ searchParams }: { searchParams: Promise<{ jobId?: string }> }) {
  const { jobId } = await searchParams;
  if (jobId && /^[a-f0-9-]{36}$/i.test(jobId)) redirect(`/area-autore/analisi?jobId=${encodeURIComponent(jobId)}`);
  return <AnalysisPage />;
}
