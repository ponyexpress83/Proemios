// @vitest-environment jsdom
import { createElement } from "react";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AssistantLauncher } from "@/components/home/assistant-launcher";
import { Configuratore } from "@/components/preventivo/configuratore";
import { AuthorWorkspace } from "@/components/author/workspace";
import { DemoLogin } from "@/components/author/demo-login";
import { DEMO_SESSION_KEY } from "@/lib/author-demo";
import { BookPath } from "@/components/editorial/book-path";
import { reportNumbers } from "@/components/analisi/report-email";
import { localStats } from "@/lib/local-stats";

vi.mock("next/dynamic", async () => {
  const assistantModule = await import("@/components/editorial/quote-assistant");
  return { default: () => assistantModule.default };
});
vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => createElement("img", props),
}));
beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
      }
      observe(target: Element) {
        this.callback(
          [{ isIntersecting: true, target } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  // Il preventivatore ricorda le risposte nella scheda: ogni test riparte pulito.
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("interazioni della homepage", () => {
  it("ricava il preventivo da un unico brief completo senza inviare dati", async () => {
    render(createElement(AssistantLauncher));
    fireEvent.click(screen.getByRole("button", {name:"Descrivilo a parole"}));
    fireEvent.change(screen.getByRole("textbox", {name:"La tua risposta"}), {target:{value:"Ho scritto un romanzo finito di 50.000 parole. Voglio editing, copertina e impaginazione."}});
    fireEvent.click(screen.getByRole("button", {name:"Conferma risposta"}));
    expect(screen.getByRole("heading", {name:"Tre percorsi, una storia."})).toBeTruthy();
    expect(within(screen.getByRole("dialog")).getByText(/50.000 parole/)).toBeTruthy();
  });
  it("con «solo un servizio» l’assistente mostra una sola proposta a prezzo di listino con il dettaglio voci", async () => {
    render(createElement(AssistantLauncher));
    fireEvent.click(screen.getByRole("button", {name:"Descrivilo a parole"}));
    fireEvent.change(screen.getByRole("textbox", {name:"La tua risposta"}), {target:{value:"Ho scritto un romanzo finito di 50.000 parole."}});
    fireEvent.click(screen.getByRole("button", {name:"Conferma risposta"}));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByRole("heading", {name:"Tre percorsi, una storia."})).toBeTruthy();
    // riapre le risposte dal brief e chiede la sola correzione bozze
    fireEvent.click(dialog.getByRole("button", {name:/Brief completo/}));
    fireEvent.click(dialog.getByRole("button", {name:"Romanzo"}));
    fireEvent.click(dialog.getByRole("button", {name:"Finito, da revisionare"}));
    fireEvent.click(dialog.getByRole("button", {name:"50.000 parole"}));
    fireEvent.click(dialog.getByRole("button", {name:/^Solo un servizio/}));
    fireEvent.click(dialog.getByRole("button", {name:/^Correzione bozze/}));
    fireEvent.click(dialog.getByRole("button", {name:/Conferma i servizi/}));
    fireEvent.click(dialog.getByRole("button", {name:"Tempi standard"}));
    expect(dialog.getByRole("heading", {name:"Solo il servizio che hai chiesto."})).toBeTruthy();
    expect(dialog.getAllByText("Dettaglio voci")).toHaveLength(1);
    expect(dialog.getAllByText("450 €")).toHaveLength(2);
    expect(dialog.getByRole("link", {name:/Rivedi e completa/}).getAttribute("href")).toContain("singolo=1");
  });
  it("l’assistente conserva le risposte e restituisce il focus al pulsante", async () => {
    render(createElement(AssistantLauncher));
    const cta = screen.getByRole("button", { name: "Descrivilo a parole" });
    fireEvent.click(cta);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    await waitFor(() => expect(document.activeElement?.id).toBe("assistant-input"));
    fireEvent.click(screen.getByRole("button", { name: /Preferisco il percorso guidato/ }));
    fireEvent.click(screen.getByRole("button", { name: "Romanzo" }));
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(cta);
    fireEvent.click(cta);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "A che punto è il testo?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Chiudi assistente" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(cta);
  });
  it("reduced motion offre sei scene statiche selezionabili senza autoplay", () => {
    const change = vi.fn();
    render(createElement(BookPath, { hovered: false, onStageChange: change }));
    expect(document.querySelector(".editorial-story")?.getAttribute("data-motion")).toBe("reduced");
    expect(screen.queryByRole("button", { name: "Pausa" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Copertina:/ }));
    expect(change).toHaveBeenLastCalledWith(3);
    expect(document.querySelector(".editorial-story")?.getAttribute("data-playback")).toBe(
      "paused",
    );
  });
});
describe("statistiche senza divulgazione", () => {
  it("per email condivide soltanto numeri e non le parole ricorrenti", () => {
    const result=localStats("NomeSegreto ripetuto NomeSegreto compare in questo esempio. ".repeat(10));
    expect(result.ok).toBe(true);
    if(!result.ok) return;
    expect(result.stats.ripetute.some(x=>x.parola.toLowerCase()==="nomesegreto")).toBe(true);
    const numbers=reportNumbers(result.stats);
    expect(Object.values(numbers).every(x=>typeof x==="number")).toBe(true);
    expect(JSON.stringify(numbers)).not.toContain("omese");
  });
});
describe("preventivatore in tre momenti", () => {
  const precompilato = {
    tipo: "romanzo" as const,
    statoTesto: "finito-da-revisionare" as const,
    parole: 50000,
    servizi: ["cover" as const],
    contesto: "Storia di lavoro",
  };
  function next() {
    fireEvent.click(screen.getByRole("button", { name: /Avanti →|Salva la modifica →/ }));
  }
  it("chiede solo i dati mancanti e arriva alla proposta senza upload né contatti inviati", () => {
    const network = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", network);
    render(createElement(Configuratore, { precompilato, demoMode: true, analysisReady: true }));
    // Tipo, testo, parole e servizi arrivano dall'assistente: resta solo la scadenza.
    expect(screen.getByRole("heading", { name: "Hai una scadenza?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Romanzo.*modifica/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /50.000 parole.*modifica/ })).toBeTruthy();
    next();
    // Ultimo passo, tutto facoltativo: servizi aggiuntivi, lavorazione con o senza AI, genere.
    expect(screen.getByRole("heading", { name: "Vuoi aggiungere altro?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Traduzione.*su preventivo/ }).getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: /^Traduzione/ }));
    fireEvent.click(screen.getByRole("button", { name: /Solo lavorazione umana/ }));
    next();
    expect(screen.getByRole("heading", { name: "La tua proposta" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /1 servizio aggiuntivo · senza AI.*modifica/ })).toBeTruthy();
    // Riepilogo trasparente: voci, imponibile, IVA, totale; ciò che è su preventivo resta fuori dal totale.
    const costi = screen.getByTestId("riepilogo-costi").textContent ?? "";
    expect(costi).toContain("Imponibile"); expect(costi).toContain("IVA 22%"); expect(costi).toContain("Totale IVA inclusa");
    expect(costi).toContain("Non compresi nel totale, perché su preventivo: Traduzione");
    expect(screen.getByTestId("percorso").textContent).toContain("colloquio di approfondimento");
    expect(screen.getByLabelText(/^Nome/)).toBeTruthy();
    expect(network.mock.calls.every((c) => String(c[0]).includes("/api/eventi"))).toBe(true);
    // Una risposta si modifica dai riepiloghi senza perdere le altre.
    fireEvent.click(screen.getByRole("button", { name: /Copertina.*modifica/ }));
    expect(screen.getByRole("heading", { name: "Di quali servizi hai bisogno?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Copertina/ }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Percorso completo" }));
    fireEvent.click(screen.getByRole("button", { name: /Editing/ }));
    next();
    expect(screen.getByRole("heading", { name: "La tua proposta" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Copertina, Editing.*modifica/ })).toBeTruthy();
  });
  it("conta le parole dal testo incollato senza upload e separa la lettura automatica", () => {
    const network = vi.fn();
    vi.stubGlobal("fetch", network);
    render(createElement(Configuratore, { precompilato: { tipo: "romanzo", statoTesto: "finito-da-revisionare" }, demoMode: true, analysisReady: true }));
    expect(screen.getByRole("heading", { name: "Quanto sarà lungo il libro?" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Incolla il testo"), { target: { value: "Una frase di prova con sette parole qui." } });
    expect((screen.getByLabelText(/^Oppure indica il numero preciso/) as HTMLInputElement).value).toBe("8");
    expect(screen.queryByRole("button", { name: "Aggiungi la valutazione facoltativa" })).toBeNull();
    expect(screen.getByText(/lettura automatica è separata e resta nell’area autore/)).toBeTruthy();
    expect(network.mock.calls.filter((c) => !String(c[0]).includes("/api/eventi"))).toHaveLength(0);
    expect(screen.queryByLabelText(/^Nome/)).toBeNull();
    // La stessa lunghezza si può indicare in cartelle da 1.800 battute: il prezzo resta calcolato sulle parole.
    fireEvent.click(screen.getByRole("button", { name: "Cartelle (1.800 battute)" }));
    fireEvent.change(screen.getByLabelText(/^Oppure indica il numero preciso/), { target: { value: "180" } });
    expect(screen.getByTestId("lunghezza").textContent).toContain("54.000 parole");
    next();
    expect(screen.getByRole("heading", { name: "Di quali servizi hai bisogno?" })).toBeTruthy();
  });
  it("conserva servizi e lunghezza senza salvare il testo o inviarlo al server", () => {
    const network = vi.fn();
    vi.stubGlobal("fetch", network);
    const props = { precompilato: { ...precompilato, parole: undefined }, demoMode: true, analysisReady: true };
    const screen1=render(createElement(Configuratore, props));
    expect(screen.getByRole("heading", { name: "Quanto sarà lungo il libro?" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Incolla il testo"), { target: { value: "ESTRATTO PRIVATO SINTETICO PER IL COLLAUDO" } });
    expect((screen.getByLabelText(/^Oppure indica il numero preciso/) as HTMLInputElement).value).toBe("6");
    fireEvent.change(screen.getByLabelText(/^Oppure indica il numero preciso/), { target: { value:"50000" } });
    next();
    expect(screen.getByRole("heading", { name: "Hai una scadenza?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Copertina.*modifica/ })).toBeTruthy();
    for(let n=0;n<sessionStorage.length;n++) expect(sessionStorage.getItem(sessionStorage.key(n)!)).not.toContain("ESTRATTO PRIVATO SINTETICO");
    expect(network.mock.calls.filter(c=>!String(c[0]).includes("/api/eventi"))).toHaveLength(0);
    screen1.unmount();
    render(createElement(Configuratore, props));
    expect(screen.getByRole("heading", { name: "Hai una scadenza?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /50.000 parole.*modifica/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Copertina.*modifica/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /50.000 parole.*modifica/ }));
    expect((screen.getByLabelText("Incolla il testo") as HTMLTextAreaElement).value).toBe("");

  });
});

describe("azioni della demo autore", () => {
  it("spiega il blocco di archiviazione senza presentarlo come un ingresso riuscito", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    render(createElement(DemoLogin));
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Entra con un clic →" }));
    expect(screen.getByRole("alert").textContent).toContain("Consenti l’archiviazione");
  });
  it("messaggi, file, approvazione, fase successiva, pagamenti e ripristino restano nella demo", async () => {
    sessionStorage.setItem(
      DEMO_SESSION_KEY,
      JSON.stringify({ user: "demo-author", createdAt: Date.now() }),
    );
    render(createElement(AuthorWorkspace));
    expect(screen.getByRole("heading", { name: /La tua storia/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Messaggi" }));
    fireEvent.change(screen.getByLabelText("Prova a scrivere al team"), {
      target: { value: "Messaggio sintetico di prova." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Invia nella demo" }));
    expect(screen.getByText("Messaggio sintetico di prova.")).toBeTruthy();
    expect(screen.getByText(/Risposta simulata/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "File e revisioni" }));
    const read = screen.getAllByRole("button", { name: "Leggi" })[0]!;
    fireEvent.click(read);
    expect(screen.getByRole("dialog").textContent).toContain("Documento dimostrativo");
    fireEvent.click(screen.getByRole("button", { name: "Chiudi documento" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(read);
    fireEvent.click(screen.getByRole("button", { name: /Approvazioni/ }));
    fireEvent.click(screen.getByRole("button", { name: "Approva la revisione" }));
    fireEvent.click(screen.getByRole("button", { name: "Conferma approvazione" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Il mio libro" }));
    expect(screen.getByText("Copertina da avviare")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Pagamenti" }));
    expect(screen.getByText("Pagamento simulato: nessun addebito")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Prova il riepilogo pagamento →" }));
    expect(screen.getByRole("status").textContent).toContain("non si apre alcun pagamento");
    fireEvent.click(screen.getByRole("button", { name: "Consegne" }));
    expect(screen.getByText("Consegna demo approvata")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ripristina demo" }));
    expect(screen.getByText("Disponibile per la tua revisione")).toBeTruthy();
    sessionStorage.clear();
  });
});

