import { after } from "next/server";
import { route } from "@/lib/platform/http";
import { publicQuote } from "@/lib/platform/public-forms";
import { flushMail } from "@/lib/platform/mail";
import { syncHubSpot } from "@/lib/platform/hubspot-sync";
export const runtime = "nodejs";
export const POST = route(async request => {
  const result = await publicQuote(request);
  if (result.ok) after(async () => {
    await flushMail(5);
    // Il lead arriva in HubSpot subito, senza aspettare un pianificatore; errori nel registro della sincronizzazione.
    await syncHubSpot({ limit: 10 }).catch((error) => console.warn("[HubSpot] sincronizzazione dopo la richiesta:", (error as Error).message));
  });
  return result;
});
