import type { Metadata } from "next";
import { metadatiPagina, JsonLd, assoluto } from "@/lib/seo";
import Link from "@/components/editorial/link";
const title = "Dalla storia di un’impresa a un libro pubblicato";
const description = "Il progetto editoriale per Marco De Mestria: correzione bozze, editing, traduzione in inglese, copertina, pubblicazione e kit social.";
const book = "Quando le ruote si fermano: Lezioni di impresa, squadra e umanità da un furgone giallo";
const amazon = "https://www.amazon.it/dp/B0HPTVMGLY";
export const metadata: Metadata = metadatiPagina({ titolo: "Caso studio: libro d’impresa di Marco De Mestria", descrizione: description, path: "/casi-studio", tipo: "article" });
const services = [
 ["Correzione di bozze", "Revisione formale del manoscritto."],
 ["Editing", "Intervento editoriale sul testo e sulla sua leggibilità."],
 ["Traduzione in inglese", "Preparazione del testo per lettori anglofoni."],
 ["Copertina", "Progettazione della veste grafica del libro."],
 ["Pubblicazione", "Accompagnamento alla pubblicazione dell’opera."],
 ["Kit social", "Materiali dedicati alla comunicazione del libro."],
];
export default function Page() {
 return <section className="operative proemios-case-page"><div className="container">
  <JsonLd data={{"@context":"https://schema.org","@type":"Article",headline:title,description,url:assoluto("/casi-studio"),inLanguage:"it-IT",author:{"@type":"Organization",name:"Proemios"},about:{"@type":"Book",name:book,author:{"@type":"Person",name:"Marco De Mestria"},url:amazon}}} />
  <div className="operative-intro"><p className="eyebrow">PROGETTI REALIZZATI</p><h1>{title}</h1><p>Un’esperienza imprenditoriale raccontata attraverso le persone, il lavoro e le lezioni apprese lungo la strada.</p></div>
  <div className="form-card proemios-case-page__card max-w-4xl mx-auto">
    <p className="apparato">Marco De Mestria · Libro d’impresa</p><h2 className="font-display text-3xl mt-3">{book}</h2>
    <p className="proemios-case-page__book-link"><a className="text-link" href={amazon} target="_blank" rel="noopener noreferrer">Scheda del libro su Amazon →</a></p>
    <h2 className="font-display text-2xl mt-10">La sfida</h2><p>Trasformare la storia di un’azienda in un racconto capace di trasmettere il valore della squadra, della crescita e delle scelte imprenditoriali.</p>
    <h2 className="font-display text-2xl mt-10">Il nostro intervento</h2>
    <div className="proemios-case-page__services grid gap-4 sm:grid-cols-2">{services.map(([name,detail]) => <div key={name} className="border rounded-lg p-4"><h3 className="font-display text-xl">{name}</h3><p className="mt-2">{detail}</p></div>)}</div>
    <h2 className="font-display text-2xl mt-10">Il risultato</h2><p>Un libro pubblicato, consultabile su Amazon in formato digitale e cartaceo. Un percorso che unisce lavoro sul testo, immagine editoriale e materiali di comunicazione.</p>
    <div className="proemios-case-page__actions flex flex-wrap gap-3"><Link className="button" href="/contatti?motivo=progetto">Raccontaci la tua storia</Link><Link className="button secondary" href="/preventivo">Calcola una stima</Link></div>
  </div>
 </div></section>;
}
