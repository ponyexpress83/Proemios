import type { Route } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { actorFromHeaders } from "@/lib/platform/access";
import { PlatformError } from "@/lib/platform/http";
import { authConfigured } from "@/lib/platform/config";
import { REALM_HOME, realmFor } from "@/lib/platform/realms";
import { PlatformUnavailable } from "@/lib/platform/page-access";
import { analysisConfigured } from "@/lib/platform/analysis";
import { FlussoAnalisi } from "@/components/analisi/flusso";
import { env } from "@/lib/env";
export const dynamic = "force-dynamic";
export const metadata = { title: "Analisi riservata del manoscritto", robots: { index: false, follow: false }, referrer: "same-origin" as const };
export default async function Page({ searchParams }: { searchParams: Promise<{ jobId?: string }> }) {
  if (!authConfigured()) return <PlatformUnavailable />;
  const { jobId } = await searchParams;
  const validJob = jobId && /^[a-f0-9-]{36}$/i.test(jobId) ? jobId : null;
  let actor;
  try { actor = await actorFromHeaders(await headers()); }
  catch (error) {
    if (error instanceof PlatformError && [401,403].includes(error.status)) redirect(`/accedi?ritorno=${encodeURIComponent("/area-autore/analisi"+(validJob?"?jobId="+validJob:""))}`);
    throw error;
  }
  const realm = realmFor(actor.roles);
  if (realm !== "author" || !actor.roles.includes("author")) redirect(REALM_HOME[realm] as Route);
  const ready = analysisConfigured();
  return <section className="operative"><div className="container"><div className="operative-intro"><Link href="/area-autore">← Torna alla tua area</Link><h1>Analisi riservata dell’estratto</h1><p>La lettura automatica è facoltativa. Puoi sempre ottenere un preventivo senza condividere il testo. Condividi solo un estratto su cui possiedi i diritti e senza dati riservati non necessari.</p></div><div className="operative-surface">{ready || validJob ? <FlussoAnalisi giorniConservazione={env.MANUSCRIPT_RETENTION_DAYS} account={{name:actor.name,email:actor.email}} submissionEnabled={ready}/> : <p className="platform-notice">Le nuove analisi automatiche saranno disponibili dopo il collaudo delle misure di sicurezza e riservatezza.</p>}<div className="mt-6 flex flex-wrap gap-3"><Link className="button" href="/preventivo">Calcola il preventivo</Link><Link className="button secondary" href="/analisi-manoscritto">Statistiche locali gratuite</Link></div></div></div></section>;
}
