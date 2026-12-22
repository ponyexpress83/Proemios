import { SHOWCASE_MODE } from "@/lib/showcase";
import { customProjectKind } from "@/lib/custom-projects";
import { ContactPage } from "@/components/editorial/operational-pages";
import type { Metadata } from "next";
import { metadatiPagina } from "@/lib/seo";
import { consultationCatalogSchema, defaultConsultationCatalog, CONSULTATION_KINDS, type ConsultationKind } from "@/lib/consultations";

export const metadata: Metadata = metadatiPagina({
  titolo: "Contatti e consulenze",
  descrizione:
    "Scrivici o richiedi una consulenza con Proemios: colloquio conoscitivo gratuito, consulenza editoriale o sessione sul manoscritto.",
  path: "/contatti",
});

/** Catalogo delle consulenze approvato; senza database o senza regola salvata, la proposta predefinita (senza prezzi). */
async function consulenze() {
  if (SHOWCASE_MODE || !process.env.DATABASE_URL) return defaultConsultationCatalog;
  try {
    const { getSetting } = await import("@/lib/platform/crm");
    const saved = consultationCatalogSchema.safeParse(await getSetting("consultation-catalog"));
    return saved.success && saved.data.approvedBy ? saved.data : defaultConsultationCatalog;
  } catch {
    return defaultConsultationCatalog;
  }
}

export default async function ContattiPage({
  searchParams,
}: {
  searchParams: Promise<{ motivo?: string; quote?: string; tipo?: string }>;
}) {
  const sp = await searchParams;
  const motivo = sp.motivo === "editor" || sp.motivo === "assistenza" || sp.motivo === "consulenza" || sp.motivo === "promozione" || sp.motivo === "progetto" ? sp.motivo : undefined;
  const quote =
    sp.quote && /^(demo-[a-z]+-\d+|[0-9a-f-]{36})$/.test(sp.quote) ? sp.quote : undefined;
  const tipo = CONSULTATION_KINDS.includes(sp.tipo as ConsultationKind) ? (sp.tipo as ConsultationKind) : undefined;
  return <ContactPage motivo={motivo} quote={quote} consulenze={motivo === "consulenza" ? await consulenze() : undefined} tipoConsulenza={tipo} progetto={motivo === "progetto" ? customProjectKind(sp.tipo) : undefined} />;
}
