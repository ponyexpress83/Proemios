import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "@/components/editorial/link";
import { HomePage } from "@/components/home/home-page";
import type { Variante } from "@/components/home/varianti-foto";

const NOMI: Record<Variante, string> = {
  a: "A · Dark Editorial",
  b: "B · Literary Studio",
  c: "C · Contemporary Editorial",
  d: "D · The Art of Publishing",
};

export const metadata: Metadata = { title: "Varianti della homepage", robots: { index: false, follow: false } };

export function generateStaticParams() {
  return (Object.keys(NOMI) as Variante[]).map((v) => ({ v }));
}

/** Una variante della homepage: stessi testi e stessa struttura, cambia solo la direzione artistica. Mai in produzione. */
export default async function Page({ params }: { params: Promise<{ v: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { v } = await params;
  if (!(v in NOMI)) notFound();
  const variante = v as Variante;
  return (
    <>
      <div className="varianti-barra" role="navigation" aria-label="Confronto delle varianti">
        <span>
          Proposta <strong>{NOMI[variante]}</strong> · stessi testi e stessa struttura della homepage{variante === "d" ? " · fase 5" : ""}
        </span>
        <nav>
          {(Object.keys(NOMI) as Variante[]).map((k) => (
            <Link key={k} href={`/varianti/${k}`} aria-current={k === variante ? "page" : undefined}>
              {k.toUpperCase()}
            </Link>
          ))}
          <Link href="/">Homepage pubblica (D)</Link>
          <Link href="/varianti">Logo e fonti</Link>
        </nav>
      </div>
      <HomePage variante={variante} />
    </>
  );
}
