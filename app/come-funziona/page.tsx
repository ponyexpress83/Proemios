import { InternalPage } from "@/components/editorial/internal-pages";
import { METODO_FAQ } from "@/lib/home-faq";
import { metadatiPagina, JsonLd, faqJsonLd } from "@/lib/seo";
export const metadata = metadatiPagina({
  titolo: "Come funziona",
  descrizione:
    "Dal primo confronto alle consegne approvate: scopri le cinque fasi del percorso Proemios e come seguire il tuo progetto.",
  path: "/come-funziona",
});
export default function Page() {
  return (
    <>
      <JsonLd data={faqJsonLd(METODO_FAQ.map(([q, a]) => ({ q, a })))} />
      <InternalPage route="come-funziona" />
    </>
  );
}
