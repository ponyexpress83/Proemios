"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { captureConsentedAdsClick, currentAdsClick, readAdsChoice, setAdsChoice } from "@/lib/ads-measurement-client";
import { canAskAttribution, readAttributionChoice, setAttributionChoice } from "@/lib/attribution-client";
import { attributionLandingPath } from "@/lib/attribution";

type ChoiceState = { attribution: boolean | null; ads: boolean | null; campaign: boolean; click: boolean };
function choices(enabled: boolean): ChoiceState {
  return { attribution: readAttributionChoice(), ads: enabled ? readAdsChoice()?.allowed ?? null : false, campaign: canAskAttribution(), click: enabled && Boolean(currentAdsClick()) };
}
/** Two independently optional purposes, one interface. No third-party script runs on the page. */
export function AdsMeasurement({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const [state, setState] = useState<ChoiceState | null>(null);
  useEffect(() => {
    if (enabled) captureConsentedAdsClick();
    setState(choices(enabled));
  }, [enabled, pathname]);
  if (!state || !attributionLandingPath(pathname)) return null;
  const managing = pathname === "/cookie";
  const showAttribution = managing || (state.campaign && state.attribution === null);
  const showAds = enabled && (managing || (state.click && state.ads === null));
  if (!showAttribution && !showAds) return null;
  const decideAttribution = (allowed: boolean) => { setAttributionChoice(allowed); setState(choices(enabled)); };
  const decideAds = (allowed: boolean) => { setAdsChoice(allowed); setState(choices(enabled)); };
  return <section aria-label="Preferenze facoltative di misurazione" className={managing ? "proemios-consent" : "proemios-consent fixed bottom-4 right-4 z-[91] mx-4 max-w-md max-h-[85dvh] overflow-y-auto rounded-xl border border-filetto bg-carta-alta p-4 shadow-lg"}>
    <p className="font-medium">Preferenze di misurazione</p>
    <p className="text-sm">Entrambe le scelte sono facoltative: puoi rifiutare senza limitazioni e cambiarle dalla pagina <a className="underline" href="/cookie">Cookie</a>.</p>
    {showAttribution && <div className="mt-3 border-t border-filetto pt-3">
      <p className="font-medium text-sm">Origine della richiesta e percorso</p>
      <p className="text-sm">Con il consenso salviamo in questa scheda la provenienza della visita (campagna e pagina di arrivo) e un riferimento di sessione per capire come funziona il preventivatore. Se invii una richiesta, la fonte può accompagnarla nel nostro CRM. Non installiamo script pubblicitari per questa finalità.</p>
      {managing && <p className="text-sm">Scelta: {state.attribution === true ? "consentita" : "non consentita"}.</p>}
      <div className="mt-2 flex flex-wrap gap-2"><button type="button" className="rounded border px-3 py-2" onClick={() => decideAttribution(false)}>Non acconsento</button><button type="button" className="rounded border px-3 py-2" onClick={() => decideAttribution(true)}>Acconsento alla rilevazione della fonte</button></div>
    </div>}
    {showAds && <div className="mt-3 border-t border-filetto pt-3">
      <p className="font-medium text-sm">Misurazione ChatGPT Ads</p>
      <p className="text-sm">Con il consenso conserviamo in questa scheda il riferimento del clic ChatGPT Ads e comunichiamo a OpenAI soltanto l’avvenuta richiesta del preventivo. Non inviamo nomi, email, manoscritti o contenuti dei moduli. La scelta dura al massimo 24 ore.</p>
      {managing && <p className="text-sm">Scelta: {state.ads === true ? "consentita" : "non consentita"}.</p>}
      <div className="mt-2 flex flex-wrap gap-2"><button type="button" className="rounded border px-3 py-2" onClick={() => decideAds(false)}>Non acconsento</button><button type="button" className="rounded border px-3 py-2" onClick={() => decideAds(true)}>Acconsento alla misurazione Ads</button></div>
    </div>}
  </section>;
}
