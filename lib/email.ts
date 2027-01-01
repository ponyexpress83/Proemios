import { Resend } from "resend";
import { env } from "./env";
import { BRAND } from "@/config/brand";

/**
 * Email transazionali via Resend.
 * L'assenza del provider genera un errore. Solo i test isolati possono usare
 * il trasporto locale, che conserva gli invii in file privati.
 */

let client: Resend | null = null;

function resend(): Resend | null {
  if (!env.RESEND_API_KEY) return null;
  if (!client) client = new Resend(env.RESEND_API_KEY);
  return client;
}

export interface Messaggio {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  idempotencyKey?: string;
  /** Allegati su supporto durevole (contratti, ricevute): mai manoscritti. */
  attachments?: Array<{ filename: string; content: Buffer; mime: string }>;
}

/** Restituisce l'id del messaggio presso Resend (serve a collegare consegne e rimbalzi), null nelle prove locali. */
export async function inviaEmail({ to, subject, html, replyTo, idempotencyKey, attachments }: Messaggio): Promise<string | null> {
  if (process.env.PROEMIOS_TEST_RUN === "1" && !process.env.VERCEL && process.env.PROEMIOS_TEST_MAIL_DIR) {
    const { mkdir, writeFile } = await import("node:fs/promises");
    const { randomUUID } = await import("node:crypto");
    const { join } = await import("node:path");
    const directory = process.env.PROEMIOS_TEST_MAIL_DIR;
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(join(directory, `${randomUUID()}.json`), JSON.stringify({ to, subject, html, replyTo, attachments: attachments?.map((a) => ({ filename: a.filename, mime: a.mime, size: a.content.byteLength })) }), { mode: 0o600 });
    return null;
  }
  const api = resend();
  if (!api) {
    throw new Error("Servizio email non configurato.");
  }
  const { data, error } = await api.emails.send({
    from: env.EMAIL_FROM ?? `${BRAND.name} <noreply@${BRAND.domain}>`,
    to,
    subject,
    html,
    replyTo,
    ...(attachments?.length ? { attachments: attachments.map((a) => ({ filename: a.filename, content: a.content, contentType: a.mime })) } : {}),
  }, idempotencyKey ? { idempotencyKey } : undefined);
  if (error) {
    console.error(JSON.stringify({ evt: "email.errore", code: error.name }));
    throw new Error(`Invio email fallito: ${error.message}`);
  }
  return data?.id ?? null;
}

/**
 * Area interna che riceve una notifica del team:
 * - commerciale: preventivi, contatti, agenzie, proposte (EMAIL_SALES);
 * - operativo: assistenza a clienti con un progetto in corso (EMAIL_OPERATIONS);
 * - generale: pagamenti, fatture, recesso e tutto il resto (EMAIL_INTERNAL).
 * Un'area senza indirizzo proprio ricade su EMAIL_INTERNAL.
 * I messaggi dentro la piattaforma vanno invece alle persone assegnate al progetto.
 */
export type AreaInterna = "commerciale" | "operativo" | "generale";

/** Destinatario delle notifiche interne per area. */
export function destinatarioInterno(area: AreaInterna = "generale"): string {
  const generale = env.EMAIL_INTERNAL ?? BRAND.email.quotes;
  if (area === "commerciale") return env.EMAIL_SALES ?? generale;
  if (area === "operativo") return env.EMAIL_OPERATIONS ?? generale;
  return generale;
}

/** Caselle commerciali e generali, separate anche nell'outbox e senza duplicati. */
export function destinatariCommerciali(): string[] {
  const values = [destinatarioInterno("commerciale"), destinatarioInterno()];
  return values.filter((recipient, index) => values.findIndex(v => v.toLowerCase() === recipient.toLowerCase()) === index);
}

/** Escape HTML per interpolare dati utente nei template. */
export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Impaginato email con l'identità di dicembre 2026: testata blu notte con il
 * monogramma (P a pilcrow con la pancia rossa, disegnato con celle di tabella
 * perché molti client di posta non mostrano gli SVG), foglio carta su fondo
 * avorio, colophon con la formula sull'AI. Stili inline per compatibilità.
 */
export function impaginaEmail(titolo: string, corpo: string): string {
  const monogramma = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;display:inline-table;vertical-align:middle;"><tr>
        <td style="width:8px;height:28px;background:#FAF8F5;font-size:0;line-height:0;">&nbsp;</td>
        <td style="width:3px;font-size:0;line-height:0;">&nbsp;</td>
        <td style="width:2px;height:28px;background:#FAF8F5;font-size:0;line-height:0;">&nbsp;</td>
        <td style="width:13px;height:28px;vertical-align:top;font-size:0;line-height:0;"><div style="width:13px;height:26px;background:#F16650;border-radius:0 13px 13px 0;font-size:0;line-height:0;">&nbsp;</div></td>
      </tr></table>`;
  return `<!doctype html>
<html lang="it">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;background:#FAF8F5;color:#1A1F3A;font-family:Georgia,'Times New Roman',serif;">
  <div style="max-width:600px;margin:0 auto;padding:32px 16px;">
    <div style="background:#131936;padding:18px 28px;border-radius:10px 10px 0 0;">
      ${monogramma}
      <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-family:'Bodoni 72',Didot,Georgia,serif;font-size:22px;letter-spacing:-0.01em;color:#FAF8F5;">${BRAND.name}</span>
    </div>
    <div style="background:#FFFDFA;padding:32px 28px;border:1px solid rgba(19,25,54,0.12);border-top:0;border-radius:0 0 10px 10px;">
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.15;font-weight:500;color:#131936;margin:0 0 18px;">${titolo}</h1>
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.65;color:#1A1F3A;">
        ${corpo}
      </div>
    </div>
    <p style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#545872;margin:20px 4px 0;">
      ${BRAND.aiDisclaimer}
    </p>
    <p style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#545872;margin:8px 4px 0;">
      ${BRAND.name} · ${BRAND.domain}
    </p>
  </div>
</body>
</html>`;
}

/** Riga di tabella per i riepiloghi (preventivo). */
export function rigaEmail(etichetta: string, valore: string, forte = false): string {
  return `<tr>
    <td style="padding:10px 0;border-bottom:1px solid rgba(19,25,54,0.12);font-size:15px;color:#545872;">${etichetta}</td>
    <td style="padding:10px 0;border-bottom:1px solid rgba(19,25,54,0.12);text-align:right;font-size:15px;color:#131936;${forte ? "font-weight:700;" : "font-weight:600;"}">${valore}</td>
  </tr>`;
}
