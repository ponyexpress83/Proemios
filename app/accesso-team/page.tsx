import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { AuthForm } from "@/components/platform/auth-form";
import { authConfigured } from "@/lib/platform/config";
import { actorFromHeaders } from "@/lib/platform/access";
import { PlatformError } from "@/lib/platform/http";
import { credentialDestination, allowedIn } from "@/lib/platform/realms";
export const dynamic = "force-dynamic";
export const metadata = { title: "Accesso personale del team", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function Page({ searchParams }: { searchParams: Promise<{ ritorno?: string }> }) {
  const ready = authConfigured();
  if (ready) {
    // A client-side navigation or an old verification link can land here with
    // an already-valid session. Resolve it server-side instead of asking for a second password.
    let actor;
    try { actor = await actorFromHeaders(await headers(), { allowUnenrolled: true }); }
    catch (error) {
      if (!(error instanceof PlatformError && [401,403].includes(error.status))) throw error;
    }
    if (actor && allowedIn(actor.roles, "staff")) {
      const { ritorno } = await searchParams;
      redirect(credentialDestination("staff", ritorno) as Route);
    }
  }
  return <AuthForm mode="login" ready={ready} team={true} realm="staff"/>;
}
