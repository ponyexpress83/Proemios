import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { ArticleShell } from "@/components/editorial/internal-pages";
import { articoliPubblicati, correlati, getArticolo, type Articolo } from "@/lib/blog";
import { services } from "@/lib/editorial-content";
import { metadatiPagina, JsonLd, articleJsonLd, breadcrumbJsonLd } from "@/lib/seo";

// Solo le guide pubblicate diventano pagine: bozze e revisioni rispondono 404, anche in anteprima.
export const dynamicParams = false;
export function generateStaticParams() {
  return articoliPubblicati().map((a) => ({ slug: a.slug }));
}

function pubblicata(slug: string): Articolo | null {
  const a = getArticolo(slug);
  return a?.pubblicato ? a : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = pubblicata((await params).slug);
  if (!a) return {};
  return metadatiPagina({ titolo: a.titolo, descrizione: a.descrizione, path: `/blog/${a.slug}`, tipo: "article" });
}

const scheda = (a: Articolo) => ({ slug: a.slug, categoria: a.categoria, titolo: a.titolo, descrizione: a.descrizione, minuti: a.minutiLettura });

export default async function ArticoloPage({ params }: { params: Promise<{ slug: string }> }) {
  const articolo = pubblicata((await params).slug);
  if (!articolo) notFound();
  const servizio = services.find((s) => s.slug === articolo.servizioCollegato) ?? null;
  return (
    <>
      <JsonLd
        data={[
          articleJsonLd({ titolo: articolo.titolo, descrizione: articolo.descrizione, slug: articolo.slug, sezione: articolo.categoria, data: articolo.dataPubblicazione ?? undefined, aggiornato: articolo.aggiornato ?? undefined }),
          breadcrumbJsonLd([
            { nome: "Home", path: "/" },
            { nome: "Guide editoriali", path: "/blog" },
            { nome: articolo.titolo, path: `/blog/${articolo.slug}` },
          ]),
        ]}
      />
      <ArticleShell
        guida={{ ...scheda(articolo), data: articolo.dataPubblicazione ?? null, aggiornato: articolo.aggiornato ?? null }}
        servizio={servizio ? { slug: servizio.slug, title: servizio.title } : null}
        correlate={correlati(articolo).map(scheda)}
      >
        <MDXRemote source={articolo.corpo} />
      </ArticleShell>
    </>
  );
}
