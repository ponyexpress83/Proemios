import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { z } from "zod";

/**
 * Magazine: un solo sistema di contenuti, i file `content/blog/*.mdx`.
 * Stato: `bozza` (traccia o testo in scrittura), `revisione` (in attesa
 * dell'approvazione), `pubblicato`. Solo i pubblicati diventano pagine, entrano
 * nella sitemap e negli strumenti; la pubblicazione è il merge approvato
 * (flusso in `docs/magazine/README.md`).
 */

const CARTELLA = join(process.cwd(), "content", "blog");

const frontmatterSchema = z.object({
  titolo: z.string().min(3),
  descrizione: z.string().min(10),
  categoria: z.string().min(2),
  slug: z.string().min(3),
  servizioCollegato: z.string().optional(),
  stato: z.enum(["bozza", "revisione", "pubblicato"]).default("bozza"),
  dataPubblicazione: z.string().nullable().optional(),
  aggiornato: z.string().nullable().optional(),
  autore: z.string().default("Proemios"),
  revisore: z.string().optional(),
});

export type Frontmatter = z.infer<typeof frontmatterSchema>;
export type Articolo = Frontmatter & { corpo: string; pubblicato: boolean; minutiLettura: number };

/** Minuti di lettura dal testo reale (200 parole al minuto), senza i commenti di lavoro. */
export function minutiLettura(corpo: string): number {
  const parole = corpo.replace(/\{\/\*[\s\S]*?\*\/\}/g, " ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(1, Math.round(parole / 200));
}

function leggi(slug: string): Articolo | null {
  try {
    const grezzo = readFileSync(join(CARTELLA, `${slug}.mdx`), "utf8");
    const { data, content } = matter(grezzo);
    const esito = frontmatterSchema.safeParse(data);
    if (!esito.success) {
      console.error(
        JSON.stringify({ evt: "blog.frontmatter-non-valido", slug, err: esito.error.issues }),
      );
      return null;
    }
    // Un pubblicato senza data non si pubblica: resta fuori finché non è completo.
    const pubblicato = esito.data.stato === "pubblicato" && Boolean(esito.data.dataPubblicazione);
    return { ...esito.data, corpo: content, pubblicato, minutiLettura: minutiLettura(content) };
  } catch {
    return null;
  }
}

export function tuttiGliArticoli(): Articolo[] {
  let files: string[];
  try {
    files = readdirSync(CARTELLA).filter((f) => f.endsWith(".mdx"));
  } catch {
    return [];
  }
  return files
    .map((f) => leggi(f.replace(/\.mdx$/, "")))
    .filter((a): a is Articolo => a !== null)
    .sort((a, b) => a.titolo.localeCompare(b.titolo, "it"));
}

export function getArticolo(slug: string): Articolo | null {
  return leggi(slug);
}

/** Solo i pubblicati, dal più recente. */
export function articoliPubblicati(): Articolo[] {
  return tuttiGliArticoli()
    .filter((a) => a.pubblicato)
    .sort((a, b) => (b.dataPubblicazione ?? "").localeCompare(a.dataPubblicazione ?? "") || a.titolo.localeCompare(b.titolo, "it"));
}

/** Fino a tre pubblicati della stessa categoria, poi gli altri. */
export function correlati(articolo: Articolo, n = 3): Articolo[] {
  const altri = articoliPubblicati().filter((a) => a.slug !== articolo.slug);
  return [...altri.filter((a) => a.categoria === articolo.categoria), ...altri.filter((a) => a.categoria !== articolo.categoria)].slice(0, n);
}

export function slugArticoli(): string[] {
  return tuttiGliArticoli().map((a) => a.slug);
}

/** Categorie nell'ordine in cui compaiono. */
export function categorie(articoli: Articolo[]): string[] {
  return Array.from(new Set(articoli.map((a) => a.categoria)));
}
