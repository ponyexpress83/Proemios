import { AuthForm } from "@/components/platform/auth-form";
import { authConfigured } from "@/lib/platform/config";
import { securityRealm } from "@/lib/platform/realms";
export const dynamic = "force-dynamic";
export const metadata = { title: "Verifica il tuo accesso", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function Page({searchParams}: {searchParams: Promise<{area?: string}>}) {
  const { area } = await searchParams;
  const realm = securityRealm(area ?? "staff");
  return <AuthForm mode="challenge" ready={authConfigured()} team={realm !== "author"} realm={realm}/>;
}
