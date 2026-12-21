import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { articoliPubblicati, correlati, minutiLettura, tuttiGliArticoli } from "@/lib/blog";
import sitemap from "@/app/sitemap";

const files = readdirSync(join(process.cwd(), "content", "blog")).filter((f) => f.endsWith(".mdx"));

describe("Magazine: un solo sistema di contenuti", () => {
  it("legge ogni file, con slug unico e uguale al nome del file", () => {
    const all = tuttiGliArticoli();
    expect(all).toHaveLength(files.length); // nessun frontmatter scartato in silenzio
    expect(new Set(all.map((a) => a.slug)).size).toBe(all.length);
    for (const a of all) expect(files).toContain(`${a.slug}.mdx`);
  });
  it("pubblica solo i testi approvati e datati, mai le tracce", () => {
    const pub = articoliPubblicati();
    expect(pub.length).toBeGreaterThan(0);
    for (const a of pub) {
      expect(a.stato).toBe("pubblicato");
      expect(a.dataPubblicazione).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.corpo).not.toMatch(/Da scrivere/i);
    }
    const bozze = tuttiGliArticoli().filter((a) => !a.pubblicato);
    expect(bozze.length).toBeGreaterThan(0);
    const saved = { env: process.env.VERCEL_ENV, ready: process.env.PROEMIOS_PRODUCTION_READY };
    Object.assign(process.env, { VERCEL_ENV: "production", PROEMIOS_PRODUCTION_READY: "1" });
    const urls = sitemap().map((v) => v.url);
    for (const [k, v] of [["VERCEL_ENV", saved.env], ["PROEMIOS_PRODUCTION_READY", saved.ready]] as const) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    for (const b of bozze) expect(urls).not.toContain(`https://proemios.io/blog/${b.slug}`);
    for (const a of pub) expect(urls).toContain(`https://proemios.io/blog/${a.slug}`);
  });
  it("calcola i minuti dal testo reale, senza i commenti di lavoro", () => {
    expect(minutiLettura(`{/* ${"nota ".repeat(1000)} */}\n${"parola ".repeat(400)}`)).toBe(2);
    expect(minutiLettura("breve")).toBe(1);
  });
  it("propone correlati pubblicati, senza la guida stessa", () => {
    const [a] = articoliPubblicati();
    const rel = correlati(a!);
    expect(rel.every((r) => r.pubblicato && r.slug !== a!.slug)).toBe(true);
  });
});
