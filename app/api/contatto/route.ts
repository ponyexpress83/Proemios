import { after } from "next/server";
import { route } from "@/lib/platform/http";
import { publicContact } from "@/lib/platform/public-forms";
import { flushMail } from "@/lib/platform/mail";
import { syncHubSpot } from "@/lib/platform/hubspot-sync";
export const runtime = "nodejs";
export const POST = route(async request => {
  const initialFrom = new Date();
  const result = await publicContact(request);
  if (result.ok) after(async () => {
    await flushMail(5).catch(error => console.warn("[Email] invio in coda:", (error as Error).message));
    // Il lead arriva in HubSpot subito, senza aspettare un pianificatore; errori nel registro della sincronizzazione.
    await syncHubSpot({ limit: 10, initialFrom }).catch((error) => console.warn("[HubSpot] sincronizzazione dopo la richiesta:", (error as Error).message));
  });
  return result;
});
