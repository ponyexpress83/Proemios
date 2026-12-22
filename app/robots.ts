import type { MetadataRoute } from "next";
import { assoluto, indicizzazioneBloccata } from "@/lib/seo";

/**
 * In modalità demo il sito è chiuso ai motori: una copia dimostrativa su un
 * dominio di anteprima non va indicizzata, e non deve competere con il sito
 * vero per le stesse pagine.
 *
 * Valutato a ogni richiesta e non al build: se questo file venisse congelato in
 * statico, un deploy fatto prima di configurare il database continuerebbe a
 * servire un `Disallow: /` anche dopo il passaggio in produzione — un errore
 * silenzioso che costerebbe settimane di indicizzazione.
 */
export const dynamic = "force-dynamic";

const PRIVATE_PATHS = ["/admin", "/api/", "/area-autore", "/area-team", "/spazio", "/accedi", "/accesso-team", "/accesso-partner", "/partner", "/registrati", "/recupera-accesso", "/nuova-password", "/verifica-accesso", "/invito", "/collega-preventivo", "/preferenze", "/sicurezza", "/preventivo/grazie", "/proposta/"];
/**
 * Crawler degli assistenti AI che cercano e citano pagine per rispondere a una
 * persona: hanno le stesse regole dei motori di ricerca.
 */
export const AI_SEARCH_CRAWLERS = ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User"];
/**
 * Crawler che raccolgono testi per addestrare modelli: una scelta distinta
 * dalla ricerca. Ammessi per impostazione; ROBOTS_BLOCK_AI_TRAINING=1 li
 * esclude senza toccare la ricerca.
 */
export const AI_TRAINING_CRAWLERS = ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot"];

export default function robots(): MetadataRoute.Robots {
  if (indicizzazioneBloccata()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  const open = { allow: "/", disallow: PRIVATE_PATHS };
  return {
    rules: [
      { userAgent: "*", ...open },
      { userAgent: AI_SEARCH_CRAWLERS, ...open },
      process.env.ROBOTS_BLOCK_AI_TRAINING === "1" ? { userAgent: AI_TRAINING_CRAWLERS, disallow: "/" } : { userAgent: AI_TRAINING_CRAWLERS, ...open },
    ],
    sitemap: assoluto("/sitemap.xml"),
    host: assoluto("/"),
  };
}
