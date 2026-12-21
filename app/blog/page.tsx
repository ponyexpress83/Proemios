import { BlogPage } from "@/components/editorial/internal-pages";
import { articoliPubblicati } from "@/lib/blog";
import { metadatiPagina } from "@/lib/seo";
export const metadata = metadatiPagina({
  titolo: "Guide editoriali",
  descrizione:
    "Guide pratiche su editing, impaginazione e pubblicazione. Le risposte alle prime domande di chi vuole trasformare un testo in un libro.",
  path: "/blog",
});
export default function Page() {
  const guide = articoliPubblicati().map((a) => ({ slug: a.slug, categoria: a.categoria, titolo: a.titolo, descrizione: a.descrizione, minuti: a.minutiLettura }));
  return <BlogPage guide={guide} />;
}
