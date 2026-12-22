"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { publicEnv } from "@/lib/public-env";
import { BRAND } from "@/config/brand";
import { configuredWhatsapp, whatsappHref } from "@/lib/whatsapp";

/** Pagine con moduli o aree riservate: il pulsante fisso non deve coprire campi e CTA. */
const HIDDEN = ["/preventivo", "/contatti", "/analisi-manoscritto", "/area-", "/spazio", "/admin", "/accedi", "/registrati", "/proposta", "/preferenze"];

/**
 * Pulsante WhatsApp Business, soprattutto per il telefono. Compare solo con un
 * numero confermato (BRAND.whatsapp o NEXT_PUBLIC_WHATSAPP_NUMBER); il clic apre WhatsApp e
 * basta: non è una conversazione ricevuta e non crea un contatto.
 */
export function WhatsappButton() {
  const pathname = usePathname() ?? "/";
  const number = configuredWhatsapp(publicEnv.NEXT_PUBLIC_WHATSAPP_NUMBER, BRAND.whatsapp);
  // Compare dopo il primo scorrimento: la prima schermata resta libera per titolo e CTA.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const update = () => setShown(window.scrollY > 320);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  if (!number || HIDDEN.some((p) => pathname.startsWith(p))) return null;
  return (
    <a className="whatsapp-fab" data-shown={shown ? "true" : "false"} href={whatsappHref(number, pathname)} target="_blank" rel="noopener noreferrer" aria-label="Scrivici su WhatsApp (si apre WhatsApp)">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
      </svg>
      <span>WhatsApp</span>
    </a>
  );
}
