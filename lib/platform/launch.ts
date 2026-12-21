/**
 * Perimetro del lancio. In produzione vale il lancio limitato «richieste e
 * preventivi» finché `PROEMIOS_LAUNCH_SCOPE` non è "completo": pagamento online,
 * caricamento dei manoscritti e lavorazioni AI restano spenti anche se le chiavi
 * dei servizi sono presenti. Anteprime, sviluppo e test non cambiano.
 */
export function fullLaunch(): boolean {
  return process.env.VERCEL_ENV !== "production" || process.env.PROEMIOS_LAUNCH_SCOPE === "completo";
}
export const LIMITED_LAUNCH_MESSAGE = "Funzione non ancora attiva: per ora Proemios raccoglie richieste e preventivi, il team ti contatta per i passi successivi.";
