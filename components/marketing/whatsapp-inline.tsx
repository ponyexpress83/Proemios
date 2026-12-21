import { BRAND } from "@/config/brand";
import { publicEnv } from "@/lib/public-env";
import { configuredWhatsapp, whatsappHref } from "@/lib/whatsapp";

/**
 * Collegamento WhatsApp statico e discreto per le pagine con moduli (preventivo,
 * contatti, analisi), dove il pulsante flottante è nascosto per non coprire i campi.
 * Il clic apre WhatsApp e basta: non è un contatto acquisito.
 */
export function WhatsappInline({ pathname, testo = "Preferisci scriverci?" }: { pathname: string; testo?: string }) {
  const number = configuredWhatsapp(publicEnv.NEXT_PUBLIC_WHATSAPP_NUMBER, BRAND.whatsapp);
  if (!number) return null;
  return (
    <p className="whatsapp-inline">
      {testo}{" "}
      <a href={whatsappHref(number, pathname)} target="_blank" rel="noopener noreferrer">
        Scrivici su WhatsApp<span className="sr-only"> (si apre WhatsApp)</span>
      </a>
    </p>
  );
}
