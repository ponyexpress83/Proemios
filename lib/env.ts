/**
 * Validazione delle variabili d'ambiente con Zod (§2: Zod su ogni confine).
 * Le variabili server-only non devono mai finire in bundle client.
 */
import { z } from "zod";

const serverSchema = z.object({
  DATABASE_URL: z.string().url().optional(),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().optional(),
  EMAIL_INTERNAL: z.string().email().optional(),
  EMAIL_SALES: z.string().email().optional(),
  EMAIL_OPERATIONS: z.string().email().optional(),
  ADMIN_USER: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  MANUSCRIPT_RETENTION_DAYS: z.coerce.number().int().nonnegative().default(0),
  /**
   * Forza la modalità demo ("on") o la esclude ("off"). Senza valore decide
   * `lib/demo.ts`: demo solo quando attivata esplicitamente fuori produzione.
   *
   * La stringa vuota vale come "non impostata": in `.env.example` la variabile
   * compare vuota, e copiare quel file non deve far fallire l'avvio.
   */
  DEMO_MODE: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["on", "off"]).optional()),
});

const clientSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("https://proemios.io"),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  NEXT_PUBLIC_CALENDAR_URL: z.string().url().optional(),
  /** Numero WhatsApp Business confermato, solo cifre con prefisso (es. 393331234567). Vuoto: nessun pulsante. */
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.string().max(20).optional(),
  NEXT_PUBLIC_ANALYTICS_DOMAIN: z.string().optional(),
  NEXT_PUBLIC_GA4_MEASUREMENT_ID: z.string().regex(/^G-[A-Z0-9]{4,20}$/).optional(),
});

const cleanEmpty = (values: Record<string, string | undefined>) => Object.fromEntries(Object.entries(values).map(([key,value]) => [key, value?.trim() || undefined]));

/** Env server-side. Non importare da componenti client. */
export const env = serverSchema.parse(cleanEmpty({
  DATABASE_URL: process.env.DATABASE_URL,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  EMAIL_INTERNAL: process.env.EMAIL_INTERNAL,
  EMAIL_SALES: process.env.EMAIL_SALES,
  EMAIL_OPERATIONS: process.env.EMAIL_OPERATIONS,
  ADMIN_USER: process.env.ADMIN_USER,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  MANUSCRIPT_RETENTION_DAYS: process.env.MANUSCRIPT_RETENTION_DAYS,
  DEMO_MODE: process.env.DEMO_MODE,
}));

/** Env pubbliche (safe per il client). */
export const publicEnv = clientSchema.parse(cleanEmpty({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_CALENDAR_URL: process.env.NEXT_PUBLIC_CALENDAR_URL,
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  NEXT_PUBLIC_ANALYTICS_DOMAIN: process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN,
  NEXT_PUBLIC_GA4_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID,
}));
