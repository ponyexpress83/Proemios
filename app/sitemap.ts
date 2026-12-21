import type { MetadataRoute } from "next";
import {
  services as editorialServices,
  paths as editorialPaths,
} from "@/lib/editorial-content";
import { SERVICE_SLUGS } from "@/config/services";
import { articoliPubblicati } from "@/lib/blog";
import { assoluto, indicizzazioneBloccata } from "@/lib/seo";

/**
 * Sitemap dinamica.
 * Non include ciò che è escluso dall'indicizzazione: `/admin`, le API, la
 * pagina di conferma acconto e gli articoli ancora in redazione
 * (`pubblicato: false`, che sono già `noindex`).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (indicizzazioneBloccata()) return [];
  // Nessuna data inventata: lastModified compare solo dove è nota (data di pubblicazione degli articoli).

  const statiche: {
    path: string;
    priorita: number;
    frequenza: "weekly" | "monthly" | "yearly";
  }[] = [
    { path: "", priorita: 1, frequenza: "weekly" },
    { path: "/servizi", priorita: 0.9, frequenza: "monthly" },
    { path: "/preventivo", priorita: 0.9, frequenza: "monthly" },
    { path: "/analisi-manoscritto", priorita: 0.9, frequenza: "monthly" },
    { path: "/dal-diario-al-libro", priorita: 0.8, frequenza: "monthly" },
    { path: "/libro-per-professionisti", priorita: 0.8, frequenza: "monthly" },
    { path: "/per-agenzie", priorita: 0.8, frequenza: "monthly" },
    { path: "/strumenti-ai", priorita: 0.8, frequenza: "monthly" },
    { path: "/casi-studio", priorita: 0.8, frequenza: "monthly" },
    { path: "/come-funziona", priorita: 0.7, frequenza: "monthly" },

    { path: "/blog", priorita: 0.6, frequenza: "weekly" },
    { path: "/chi-siamo", priorita: 0.6, frequenza: "yearly" },
    { path: "/contatti", priorita: 0.6, frequenza: "monthly" },
    { path: "/privacy", priorita: 0.3, frequenza: "yearly" },
    { path: "/termini", priorita: 0.3, frequenza: "yearly" },
    { path: "/cookie", priorita: 0.3, frequenza: "yearly" },
    { path: "/crediti", priorita: 0.2, frequenza: "yearly" },
  ];

  const voci: MetadataRoute.Sitemap = statiche.map((s) => ({
    url: assoluto(s.path),
    changeFrequency: s.frequenza,
    priority: s.priorita,
  }));

  for (const slug of new Set([...SERVICE_SLUGS, ...editorialServices.map((s) => s.slug)])) {
    voci.push({
      url: assoluto(`/servizi/${slug}`),
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  // Solo gli articoli effettivamente pubblicati.
  for (const articolo of articoliPubblicati()) {
    voci.push({
      url: assoluto(`/blog/${articolo.slug}`),
      ...(articolo.aggiornato ?? articolo.dataPubblicazione ? { lastModified: new Date((articolo.aggiornato ?? articolo.dataPubblicazione)!) } : {}),
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  for (const path of [
    "/percorsi",
    ...editorialPaths.map((p) => "/percorsi/" + p.slug),
  ])
    voci.push({
      url: assoluto(path),
      changeFrequency: "monthly",
      priority: 0.7,
    });
  // Una sola voce per indirizzo (gli articoli possono comparire in due elenchi).
  const visti = new Set<string>();
  return voci.filter((v) => (visti.has(v.url) ? false : (visti.add(v.url), true)));
}
