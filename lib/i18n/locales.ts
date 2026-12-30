/** A user's explicit language choice is independent of IP/location and account permissions. */
export const LOCALES = ["it","en","fr","es","de"] as const;
export type Locale = typeof LOCALES[number];
export const DEFAULT_LOCALE: Locale = "it";
export const LOCALE_LABELS: Record<Locale,string> = { it:"Italiano", en:"English", fr:"Français", es:"Español", de:"Deutsch" };
export const LOCALE_FORMATS: Record<Locale,string> = { it:"it-IT", en:"en-GB", fr:"fr-FR", es:"es-ES", de:"de-DE" };
export const LOCALE_PREFERENCE_KEY = "proemios-language";
export function parseLocale(value: unknown): Locale { return typeof value === "string" && (LOCALES as readonly string[]).includes(value) ? value as Locale : DEFAULT_LOCALE; }
export function formatCurrency(cents:number, locale:Locale, currency = "EUR"):string { return new Intl.NumberFormat(LOCALE_FORMATS[locale],{style:"currency",currency}).format(cents/100); }
