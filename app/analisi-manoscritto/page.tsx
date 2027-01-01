import { AnalysisPage } from "@/components/editorial/operational-pages";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { metadatiPagina } from "@/lib/seo";
import { analysisConfigured } from "@/lib/platform/analysis";

export const dynamic = "force-dynamic";

export const metadata: Metadata = metadatiPagina({
  titolo: "Valutazione del manoscritto e preventivo",
  descrizione:
    "Ottieni la stima dei servizi senza condividere il testo; richiedi una valutazione riservata nell’area autore." ,
  path: "/analisi-manoscritto",
});

export default async function AnalisiPage({ searchParams }: { searchParams: Promise<{ jobId?: string }> }) {
  const { jobId } = await searchParams;
  if (jobId && /^[a-f0-9-]{36}$/i.test(jobId)) redirect(`/area-autore/analisi?jobId=${encodeURIComponent(jobId)}`);
  return <AnalysisPage available={analysisConfigured()} />;
}
