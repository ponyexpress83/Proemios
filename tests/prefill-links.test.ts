/**
 * Collegamenti precompilati verso il preventivatore: ogni CTA che porta un
 * servizio, un percorso o una scelta deve arrivare al preventivatore con
 * quella scelta già fatta (letta da `quotePrefill`), e nessun link deve
 * spacciare la lunghezza di un estratto per quella del libro.
 */
import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import { quotePrefill } from "@/lib/quote-brief";
import { services, paths } from "@/lib/editorial-content";
import { PATHS } from "@/components/home/home-copy";
import { TIPI_PROGETTO, STATI_TESTO, TEMPI, PRESET_PAROLE } from "@/components/preventivo/opzioni";
import { contattoSchema } from "@/lib/validation";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push() {} }) }));
const { serviceRequestHref } = await import("@/components/editorial/internal-pages");

const params = (href: string) => Object.fromEntries(new URL(href, "https://proemios.io").searchParams);

describe("collegamenti precompilati", () => {
  it("ogni pagina servizio porta il suo servizio nel preventivatore", () => {
    expect(services).toHaveLength(7);
    for (const s of services) {
      const href = serviceRequestHref(s.slug);
      if (s.slug === "promozione") {
        expect(href).toBe("/contatti?motivo=promozione");
        continue;
      }
      expect(href.startsWith("/preventivo?")).toBe(true);
      expect(quotePrefill(params(href)).servizi?.length, s.slug).toBeGreaterThan(0);
    }
  });
  it("i servizi singoli si aprono come servizio singolo, il ghostwriting senza testo", () => {
    expect(quotePrefill(params(serviceRequestHref("editing")))).toMatchObject({ servizi: ["editing"], soloServizio: true });
    expect(quotePrefill(params(serviceRequestHref("correzione-bozze")))).toMatchObject({ servizi: ["proofreading"], soloServizio: true });
    expect(quotePrefill(params(serviceRequestHref("ghostwriting"))).statoTesto).toBe("solo-materiali");
  });
  it("i percorsi sono accettati e quelli con un tipo lo precompilano", () => {
    expect(paths.length).toBeGreaterThanOrEqual(5);
    const conTipo: Record<string, string> = { memoir: "memoir", "libro-professionale": "libro-professionale", "storia-impresa": "libro-professionale" };
    for (const p of paths) {
      const pre = quotePrefill({ percorso: p.slug });
      if (conTipo[p.slug]) expect(pre.tipo, p.slug).toBe(conTipo[p.slug]);
    }
    expect(quotePrefill({ percorso: "idea-da-sviluppare" }).statoTesto).toBe("solo-materiali");
    expect(quotePrefill({ percorso: "storia-impresa" }).contesto).toBeTruthy();
  });
  it("le tre porte della homepage arrivano con la scelta fatta", () => {
    const [scritto, scrivere, singolo] = PATHS.map((p) => quotePrefill(params(p.href)));
    expect(scritto!.statoTesto).toBe("finito-da-revisionare");
    expect(scrivere!.statoTesto).toBe("solo-materiali");
    expect(singolo!.soloServizio).toBe(true);
  });
  it("l'anteprima del configuratore trasferisce tipo, stato, lunghezza e tempi", () => {
    for (const t of TIPI_PROGETTO) for (const st of STATI_TESTO.slice(0, 2)) for (const n of PRESET_PAROLE) for (const tm of TEMPI) {
      const href = `/preventivo?${new URLSearchParams({ tipo: t.valore, stato: st.valore, parole: String(n), tempi: tm.valore })}`;
      expect(quotePrefill(params(href))).toMatchObject({ tipo: t.valore, statoTesto: st.valore, parole: n, tempi: tm.valore });
    }
  });
  it("parametri non validi vengono ignorati, senza preselezioni", () => {
    expect(quotePrefill({ tipo: "inventato", stato: "x", parole: "-5", servizi: "foo,editing" })).toMatchObject({ tipo: undefined, statoTesto: undefined, parole: undefined, servizi: ["editing"] });
    expect(quotePrefill({}).servizi).toEqual([]);
  });
  it("Kalamos non usa la lunghezza dell'estratto come lunghezza del libro", async () => {
    for (const f of ["components/analisi/statistiche-locali.tsx", "components/analisi/report.tsx", "lib/platform/public-forms.ts"]) {
      expect(await readFile(f, "utf8"), f).not.toMatch(/preventivo\?parole=/);
    }
  });
  it("la richiesta di promozione è accettata dal modulo di contatto", () => {
    const base = { nome: "Autrice Prova", email: "prova@example.test", messaggio: "Il mio romanzo è uscito a ottobre.", consensoPrivacy: true };
    expect(contattoSchema.safeParse({ ...base, motivo: "promozione", statoLibro: "pubblicato" }).success).toBe(true);
    expect(contattoSchema.safeParse({ ...base, motivo: "promozione", statoLibro: "boh" }).success).toBe(false);
  });
});
