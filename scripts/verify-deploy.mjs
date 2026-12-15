#!/usr/bin/env node
/**
 * Test L: il deployment pubblicato contiene davvero il redesign.
 * Uso: node scripts/verify-deploy.mjs https://<url-anteprima> [--preview]
 *
 * Scarica l'HTML della homepage e di /contatti?motivo=consulenza così come
 * lo serve Vercel (nessun JavaScript eseguito) e controlla i criteri A–H.
 * Con --preview controlla anche che l'anteprima non sia indicizzabile.
 * Non invia moduli e non crea contatti.
 */
const [base, ...flags] = process.argv.slice(2);
if (!base) {
  console.error("Uso: node scripts/verify-deploy.mjs <url> [--preview]");
  process.exit(2);
}
const preview = flags.includes("--preview");
const get = async (path) => {
  const res = await fetch(new URL(path, base), { redirect: "follow", headers: { "user-agent": "proemios-verify-deploy" } });
  return { status: res.status, html: await res.text(), robots: res.headers.get("x-robots-tag") };
};
const home = await get("/");
const consult = await get("/contatti?motivo=consulenza&tipo=editoriale");
const hero = home.html.slice(home.html.indexOf('class="hp-hero"'), home.html.indexOf("hp-hero__facts"));
const checks = [
  ["homepage risponde 200", home.status === 200],
  ["A · nessuna sezione prezzi di partenza", !home.html.includes("pricing-section") && !home.html.includes("Prezzi di partenza") && !home.html.includes("€")],
  ["A · sezione «Ogni libro è diverso»", home.html.includes("Ogni libro è diverso.") && home.html.includes("Scopri quanto costa il tuo progetto")],
  ["B · intestazione «Calcola il preventivo»", /href="\/preventivo"[^>]*>Calcola il preventivo/.test(home.html) && !home.html.includes("Richiedi preventivo")],
  ["C · hero «Calcola il tuo preventivo»", /href="\/preventivo"[^>]*>Calcola il tuo preventivo/.test(hero)],
  ["D/E · hero «Analizza il tuo testo» → /analisi-manoscritto", /href="\/analisi-manoscritto"[^>]*>Analizza il tuo testo/.test(hero)],
  ["F · niente «Parla con un editor»", !home.html.includes("Parla con un editor")],
  ["G · sezione Calamo", home.html.includes('id="analisi-gratuita"')],
  ["H · sezione consulenze", home.html.includes('id="consulenze"') && home.html.includes("motivo=consulenza")],
  ["H · pagina di richiesta consulenza", consult.status === 200 && consult.html.includes("Che incontro ti serve?")],
];
if (preview) checks.push(["anteprima non indicizzabile", /<meta name="robots" content="noindex/.test(home.html) || /noindex/.test(home.robots ?? "")]);
let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? "OK  " : "NO  "} ${name}`);
  if (!ok) failed++;
}
console.log(failed ? `\n${failed} controlli non superati su ${base}` : `\nTutti i controlli superati su ${base}`);
process.exit(failed ? 1 : 0);
