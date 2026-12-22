import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "@/components/editorial/link";
import { BRAND_MARK } from "@/lib/brand-mark";

export const metadata: Metadata = { title: "Varianti e logo", robots: { index: false, follow: false } };

const VARIANTI = [
  {
    k: "a",
    nome: "A · Dark Editorial",
    nota: "Blu notte, corallo e avorio. Filetti sottili e angoli vivi; il corallo compare poco e sempre per un motivo.",
    tinte: ["#0c1026", "#1b2247", "#f16650", "#faf8f5", "#12343a", "#2e1a2e"],
  },
  {
    k: "b",
    nome: "B · Literary Studio",
    nota: "Verde bosco, petrolio, pergamena e salvia, con accenti terracotta e ocra. Grana della carta ovunque, fotografie calde.",
    tinte: ["#17302a", "#133b40", "#f1e9d8", "#dce8d5", "#e07a55", "#c9a35a"],
  },
  {
    k: "c",
    nome: "C · Contemporary Editorial",
    nota: "Blu notte, prugna, corallo, lilla, pesca e avorio: la lingua delle dashboard, con pannelli arrotondati e colori pieni.",
    tinte: ["#131936", "#382138", "#f16650", "#e3daf2", "#f5dccd", "#faf8f5"],
  },
  {
    k: "d",
    nome: "D · The Art of Publishing (fase 5)",
    nota: "La proposta nuova: apertura fotografica dal manoscritto al libro, segni dell’editor come firma, preventivatore e area autore da esplorare. Blu notte, inchiostro, bordeaux, carta, salvia e sabbia; il corallo resta il colore dell’azione.",
    tinte: ["#131936", "#202331", "#692f40", "#f8f5ef", "#b9c9ba", "#e5d6c1", "#382138", "#f16650"],
  },
] as const;

const FONTI = [
  ["Eugénie Grandet corretto a mano da Honoré de Balzac (1833)", "Pubblico dominio", "https://commons.wikimedia.org/wiki/File:Balzac_autograph_manuscript_of_the_novel_Eug%C3%A9nie_Grandet_-_1833.jpg"],
  ["Caratteri mobili in metallo, foto di Willi Heidelbach", "CC BY 2.5", "https://commons.wikimedia.org/wiki/File:Metal_movable_type.jpg"],
  ["Pennino di stilografica, foto di Petar Milošević (ritagliata)", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Fountain_pen_writing_(literacy).jpg"],
  ["Il volume rilegato «La forma delle storie» e il tavolo con le bozze", "Immagini illustrative dell’archivio del progetto (ottobre 2026)", ""],
  ["L’area autore", "Schermata reale della piattaforma, con un progetto di prova", ""],
  ["Libro aperto (dizionario latino), foto di Dr. Marcus Gossler, scontornata — fase 5", "CC BY-SA 3.0 / GFDL", "https://commons.wikimedia.org/wiki/File:Latin_dictionary.jpg"],
  ["Biblioteca di Görlitz, foto di Ralf Roletschek, ricolorata — fase 5", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:13-11-02-olb-by-RalfR-03.jpg"],
] as const;

/** E1: il monogramma attuale, con l'asta filiforme che sale sopra la traversa come nel ¶. */
function MarcaAffinata({ notte, rosso }: { notte: string; rosso: string }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <path fill={notte} d="M28 12h16v80H28Z M50 4h3.4v88H50Z M28 12h28v3H28Z" />
      <path fill={rosso} d="M56 12a25 25 0 0 1 0 50Z" />
    </svg>
  );
}

/** E3: l'occhiello corallo continua nel segnalibro che scende sotto la riga, come il nastro di un volume rilegato. */
function MarcaSegnalibro({ notte, rosso }: { notte: string; rosso: string }) {
  return (
    <svg viewBox="0 0 100 112" width="100%" height="100%" aria-hidden="true">
      <path fill={notte} d={BRAND_MARK.stems} />
      <path fill={rosso} d="M56 8a26 26 0 0 1 0 52Z" />
      <path fill={rosso} d="M56 56h7v50l-3.5-4.5L56 106Z" />
    </svg>
  );
}

/** E2: la marca editoriale, un sigillo per colophon, dorso e timbro; a misura piccola resta il solo monogramma. */
function MarcaSigillo({ notte, rosso, id }: { notte: string; rosso: string; id: string }) {
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
      <defs>
        <path id={id} d="M100 100m-72 0a72 72 0 1 1 144 0a72 72 0 1 1-144 0" />
      </defs>
      <circle cx="100" cy="100" r="94" fill="none" stroke={notte} strokeWidth="2" />
      <circle cx="100" cy="100" r="56" fill="none" stroke={notte} strokeWidth="1" />
      <text fill={notte} style={{ font: "600 14px var(--ds-sans)" }}>
        {/* Una sola frase distribuita su tutto il giro (2π·72 ≈ 452): niente parole tagliate. */}
        <textPath href={"#" + id} startOffset="0" textLength="446" lengthAdjust="spacing">PROEMIOS · STUDIO EDITORIALE ·</textPath>
      </text>
      <g transform="translate(66 64) scale(0.68)">
        <path fill={notte} d={BRAND_MARK.stems} />
        <path fill={rosso} d={BRAND_MARK.bowl} />
      </g>
    </svg>
  );
}

function Parola({ colore }: { colore: string }) {
  return (
    <span className="vlogo__parola" style={{ color: colore }}>
      Proemios
      <small>studio editoriale</small>
    </span>
  );
}

/** Indice delle varianti di fase 4 e proposta di evoluzione del logo. Solo anteprima, mai in produzione. */
export default function Page() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <div className="vidx">
      <header className="vidx__head">
        <p className="vidx__kicker">Fasi 4 e 5 · solo anteprima, non indicizzata</p>
        <h1>Quattro direzioni per la stessa homepage.</h1>
        <p>
          Stessi testi, stessa struttura e stesso ordine delle sezioni della homepage attuale: cambiano superfici, materiali,
          fotografia e accenti. Il resto del sito non è toccato finché non scegli una variante.
        </p>
      </header>

      <ul className="vidx__varianti">
        {VARIANTI.map((v) => (
          <li key={v.k}>
            <Link href={`/varianti/${v.k}`}>
              <span className="vidx__tinte" aria-hidden="true">
                {v.tinte.map((t) => (
                  <i key={t} style={{ background: t }} />
                ))}
              </span>
              <strong>{v.nome}</strong>
              <span>{v.nota}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="vlogo" aria-labelledby="vlogo-titolo">
        <h2 id="vlogo-titolo">Evoluzione del logo: tre proposte</h2>
        <p>
          Il logo attuale (il monogramma P costruito come il segno di paragrafo ¶) resta in uso. Queste sono evoluzioni dello
          stesso segno, non sostituzioni: ognuna si legge anche a 16 pixel.
        </p>
        <div className="vlogo__griglia">
          <figure>
            <div className="vlogo__tavola">
              <span className="vlogo__marca"><MarcaAffinata notte="#131936" rosso="#f16650" /></span>
              <Parola colore="#131936" />
            </div>
            <div className="vlogo__tavola vlogo__tavola--scura">
              <span className="vlogo__marca"><MarcaAffinata notte="#faf8f5" rosso="#f16650" /></span>
              <Parola colore="#faf8f5" />
            </div>
            <figcaption>
              <strong>E1 · Monogramma affinato.</strong> L’asta sottile sale oltre la traversa, come nel ¶ a stampa; l’occhiello si
              stringe. È il cambiamento più piccolo: si sostituisce senza che nessuno se ne accorga, ma il segno diventa più
              tipografico.
            </figcaption>
          </figure>
          <figure>
            <div className="vlogo__tavola">
              <span className="vlogo__marca vlogo__marca--sigillo"><MarcaSigillo id="sigillo-chiaro" notte="#131936" rosso="#f16650" /></span>
            </div>
            <div className="vlogo__tavola vlogo__tavola--scura">
              <span className="vlogo__marca vlogo__marca--sigillo"><MarcaSigillo id="sigillo-scuro" notte="#faf8f5" rosso="#f16650" /></span>
            </div>
            <figcaption>
              <strong>E2 · Marca editoriale.</strong> Un sigillo da colophon, come le marche degli stampatori: per il retro dei libri,
              il dorso, i documenti e le consegne. Non sostituisce il logo, lo accompagna dove serve una firma.
            </figcaption>
          </figure>
          <figure>
            <div className="vlogo__tavola">
              <span className="vlogo__marca"><MarcaSegnalibro notte="#131936" rosso="#f16650" /></span>
              <Parola colore="#131936" />
            </div>
            <div className="vlogo__tavola vlogo__tavola--scura">
              <span className="vlogo__marca"><MarcaSegnalibro notte="#faf8f5" rosso="#f16650" /></span>
              <Parola colore="#faf8f5" />
            </div>
            <figcaption>
              <strong>E3 · Il segnalibro.</strong> L’occhiello corallo continua nel nastro che scende sotto la riga, come nei volumi
              rilegati. Lega il logo al libro fotografato in apertura e funziona come segno grafico ricorrente (segna la pagina
              in cui sei).
            </figcaption>
          </figure>
        </div>
        <div className="vlogo__piccoli" role="group" aria-label="Le tre proposte a misura di icona">
          {[MarcaAffinata, MarcaSegnalibro].map((M, i) => (
            <span key={i} className="vlogo__icone">
              {[16, 24, 32, 48].map((s) => (
                <span key={s} style={{ width: s, height: s }}><M notte="#131936" rosso="#f16650" /></span>
              ))}
            </span>
          ))}
        </div>
      </section>

      <section className="vfonti" aria-labelledby="vfonti-titolo">
        <h2 id="vfonti-titolo">Fonti delle immagini</h2>
        <ul>
          {FONTI.map(([t, l, u]) => (
            <li key={t}>
              {u ? <a href={u} rel="noopener noreferrer" target="_blank">{t}</a> : t} — {l}
            </li>
          ))}
        </ul>
        <p>
          Nessuna foto di persone presentate come membri del team, nessun cliente o progetto inventato. Per il sito definitivo
          conviene sostituire le immagini illustrative con foto vere del vostro lavoro (bozze, tavolo, libri consegnati).
        </p>
      </section>
    </div>
  );
}
