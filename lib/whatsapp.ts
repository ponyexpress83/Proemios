/**
 * WhatsApp Business: il pulsante compare solo con un numero confermato
 * (BRAND.whatsapp, confermato dal titolare; NEXT_PUBLIC_WHATSAPP_NUMBER lo
 * sostituisce, "off" lo spegne). Formato internazionale, solo cifre.
 *
 * Il link apre WhatsApp con un messaggio già scritto, pertinente alla pagina.
 * Il clic non è una conversazione ricevuta: non crea contatti, non registra
 * eventi con dati personali e non entra nelle statistiche come lead.
 */
export function whatsappNumber(raw: string | undefined): string | null {
  const digits = (raw ?? "").replace(/[\s+()-]/g, "");
  return /^[1-9]\d{8,14}$/.test(digits) ? digits : null;
}

/** Numero da usare: la variabile d'ambiente se presente, altrimenti quello confermato nel marchio. */
export function configuredWhatsapp(envValue: string | undefined, brandValue: string): string | null {
  const env = envValue?.trim();
  if (env?.toLowerCase() === "off") return null;
  return whatsappNumber(env || brandValue);
}

export function whatsappMessage(pathname: string): string {
  if (pathname.startsWith("/preventivo")) return "Ciao Proemios, ho una domanda sul preventivo per il mio libro.";
  if (pathname.startsWith("/analisi-manoscritto")) return "Ciao Proemios, ho provato l'analisi gratuita e vorrei un parere sul mio testo.";
  if (pathname.startsWith("/servizi/")) return `Ciao Proemios, vorrei informazioni sul servizio di ${pathname.split("/")[2]?.replace(/-/g, " ")}.`;
  if (pathname.startsWith("/percorsi/")) return "Ciao Proemios, vorrei capire quale percorso fa per il mio libro.";
  return "Ciao Proemios, vorrei informazioni per il mio libro.";
}

export function whatsappHref(number: string, pathname: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(whatsappMessage(pathname))}`;
}
