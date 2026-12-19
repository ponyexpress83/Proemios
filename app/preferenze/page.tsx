import { Preferenze } from "@/components/moduli/preferenze";
export const metadata = { title: "Le tue preferenze", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const params = await searchParams;
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <p className="apparato">PREFERENZE DI CONTATTO</p>
      <h1 className="font-display mt-3 text-3xl">Come vuoi che ti contattiamo</h1>
      <div className="mt-8"><Preferenze token={params.t?.slice(0, 200) ?? ""} /></div>
    </main>
  );
}
