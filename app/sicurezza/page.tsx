import { Security } from "@/components/platform/security";
import { pageActor, PlatformUnavailable } from "@/lib/platform/page-access";
import { realmFor, securityRealm } from "@/lib/platform/realms";
export const dynamic = "force-dynamic";
export const metadata = { title: "Sicurezza del tuo account", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function Page({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const { area } = await searchParams;
  const actor = await pageActor(securityRealm(area));
  return actor ? <Security enabled={actor.mfaEnabled} realm={realmFor(actor.roles)}/> : <PlatformUnavailable/>;
}
