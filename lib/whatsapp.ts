/**
 * WhatsApp Business: il pulsante compare solo con un numero confermato in
 * NEXT_PUBLIC_WHATSAPP_NUMBER (formato internazionale, solo cifre, es.
 * 393331234567). Senza numero non c'è nessun pulsante.
 *
 * Il link apre WhatsApp con un messaggio già scritto, pertinente alla pagina.
 * Il clic non è una conversazione ricevuta: non crea contatti, non registra
 * eventi con dati personali e non entra nelle statistiche come lead.
 */
export function whatsappNumber(raw: string | undefined): string | null {
  const digits = (raw ?? "").replace(/[\s+()-]/g, "");
  return /^[1-9]\d{8,14}$/.test(digits) ? digits : null;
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
