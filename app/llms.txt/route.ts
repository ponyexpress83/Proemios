import { SERVICES } from "@/config/services";
import { BRAND } from "@/config/brand";
import { services as editorialServices, paths as editorialPaths } from "@/lib/editorial-content";
import { publishedGuides } from "@/lib/mcp/tools";
import { assoluto, indicizzazioneBloccata } from "@/lib/seo";
import { fascia } from "@/lib/format";

/**
 * /llms.txt: una mappa leggibile del sito per gli assistenti AI che cercano e
 * citano pagine. Contiene solo ciò che è già pubblico (servizi, fasce di
 * prezzo pubblicate, guide) e nessuna istruzione nascosta. Finché il sito non
 * è indicizzabile non viene servita.
 */
export const dynamic = "force-dynamic";

export function GET() {
  if (indicizzazioneBloccata()) return new Response("Not found", { status: 404 });
  const lines: string[] = [
    `# ${BRAND.name}`,
    "",
    `> ${BRAND.tagline}`,
    "",
    `${BRAND.name} è il marchio editoriale di ${BRAND.legalName}. ${BRAND.aiDisclaimer}`,
    "I prezzi indicati sono fasce pubbliche, IVA esclusa; il prezzo esatto lo calcola il preventivo online in base a lunghezza del testo e servizi scelti.",
    "",
    "## Servizi",
    ...SERVICES.filter((s) => s.priceRange).map((s) => `- [${s.name}](${assoluto(`/servizi/${s.slug}`)}): ${s.claim} Fascia di prezzo: ${fascia(s.priceRange!.min, s.priceRange!.max)}.`),
    ...editorialServices.map((s) => `- [${s.title}](${assoluto(`/servizi/${s.slug}`)}): ${s.description}`),
    "",
    "## Percorsi",
    ...editorialPaths.map((p) => `- [${p.title}](${assoluto(`/percorsi/${p.slug}`)})`),
    "",
    "## Strumenti",
    `- [Preventivo online](${assoluto("/preventivo")}): prezzo calcolato su parole, cartelle editoriali da 1.800 battute e servizi.`,
    `- [Analisi del manoscritto](${assoluto("/analisi-manoscritto")}): statistiche locali nel browser, senza trasmettere il testo.`,
    "",
    "## Guide",
    ...publishedGuides().map((g) => `- [${g.title}](${g.url}): ${g.description}`),
    "",
    "## Progetti realizzati",
    `- [Marco De Mestria — libro d’impresa](${assoluto("/casi-studio")}): correzione bozze, editing, traduzione in inglese, copertina, pubblicazione e kit social.`,
    "",
    "## Azienda",
    `- [Chi siamo](${assoluto("/chi-siamo")})`,
    `- [Come funziona](${assoluto("/come-funziona")})`,
    `- [Contatti](${assoluto("/contatti")})`,
    `- [Privacy](${assoluto("/privacy")}) · [Condizioni](${assoluto("/termini")})`,
  ];
  return new Response(`${lines.join("\n")}\n`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
