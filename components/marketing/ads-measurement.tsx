"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { captureConsentedAdsClick, currentAdsClick, readAdsChoice, setAdsChoice } from "@/lib/ads-measurement-client";

/** No third-party script runs on the page. Display only when the server is configured. */
export function AdsMeasurement({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const [state, setState] = useState<{ choice: boolean | null; click: boolean } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    captureConsentedAdsClick();
    setState({ choice: readAdsChoice()?.allowed ?? null, click: Boolean(currentAdsClick()) });
  }, [enabled, pathname]);
  if (!enabled || !state) return null;
  const managing = pathname === "/cookie";
  if (!managing && (!state.click || state.choice !== null)) return null;
  const decide = (allowed: boolean) => { setAdsChoice(allowed); setState({ choice: readAdsChoice()?.allowed ?? false, click: Boolean(currentAdsClick()) }); };
  return <section aria-label="Misurazione pubblicitaria" className={managing ? "proemios-consent" : "proemios-consent fixed bottom-4 right-4 z-[91] mx-4 max-w-md rounded-xl border border-filetto bg-carta-alta p-4 shadow-lg"}>
    <p className="font-medium">Misurazione pubblicitaria (facoltativa)</p>
    <p className="text-sm">Se acconsenti, conserviamo in questa scheda il riferimento del clic ChatGPT Ads e comunichiamo a OpenAI soltanto l’avvenuta richiesta del preventivo. Non inviamo nomi, email, manoscritti o contenuti dei moduli. Puoi rifiutare senza limitazioni e cambiare scelta dalla pagina <a className="underline" href="/cookie">Cookie</a>. La scelta dura al massimo 24 ore.</p>
    {managing && <p className="text-sm">Scelta: {state.choice === true ? "consentita" : "non consentita"}.</p>}
    <div className="mt-3 flex flex-wrap gap-3">
      <button type="button" className="rounded border px-3 py-2" onClick={() => decide(false)}>Non acconsento</button>
      <button type="button" className="rounded border px-3 py-2" onClick={() => decide(true)}>Acconsento alla misurazione</button>
    </div>
  </section>;
}
