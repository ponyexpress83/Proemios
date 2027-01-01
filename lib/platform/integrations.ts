import { stripeConfigurato } from "@/lib/stripe";
import { mailConfigured } from "./config";
import { ficConfigured, ficSendsToSdi, ficIssuanceEnabled } from "./fic";
import { paypalSandboxOrdersReady, paypalSandboxReady, paypalLiveReady, paypalLiveReconciliationReady } from "./paypal";
import { paypalLiveTermsApproved } from "@/config/contract-terms";
import { featureEnabled } from "./launch";
import { storageConfigured } from "./storage";
import { scannerConfigured } from "./scanner-config";
import { authorizedPortalId } from "./hubspot";
import { adsMeasurementMode } from "./openai-ads";
import { demand, type Actor } from "./access";
import { json, notFound } from "./http";

/**
 * Stato dei collegamenti esterni: solo «configurato / non configurato» e un
 * dettaglio non sensibile. Le credenziali restano nelle variabili d'ambiente
 * e non passano mai dall'interfaccia.
 */
export type IntegrationState = { label: string; configured: boolean; detail: string; mode: "operational" | "prepared" | "missing"; docs: string };
export async function integrationStatus(): Promise<Record<"paypal" | "stripe" | "hubspot" | "privateStorage" | "scanner" | "chatgptAds" | "resend" | "fic" | "analytics" | "brevo" | "googleAds" | "meta" | "whatsapp" | "sms" | "looker", IntegrationState>> {
  const live = process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_");
  const brevo = Boolean(process.env.BREVO_API_KEY);
  const ga = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
  const production=process.env.VERCEL_ENV==="production";
  const paypalOperational=production && paypalLiveReady() && paypalLiveTermsApproved() && featureEnabled("checkout") && featureEnabled("contracts") && ficIssuanceEnabled();
  const paypalPrepared=production ? paypalLiveReconciliationReady() || Boolean(process.env.PAYPAL_LIVE_CLIENT_ID && process.env.PAYPAL_LIVE_CLIENT_SECRET) : paypalSandboxOrdersReady();
  const hubspotCredentials=Boolean(process.env.HUBSPOT_ACCESS_TOKEN && authorizedPortalId());
  const hubspotOperational=production && hubspotCredentials;
  const archive=storageConfigured();
  const scanner=scannerConfigured();
  const ads=adsMeasurementMode();
  return {
    paypal: { label: "PayPal (pagamenti)", configured: paypalOperational, detail: paypalOperational ? "Checkout live abilitato; eseguire collaudo periodico reale" : production ? (paypalPrepared ? "Credenziali predisposte; verificare beneficiario, webhook, contratto e fatturazione prima di attivare" : "Credenziali live mancanti") : paypalSandboxReady() ? "Sandbox con webhook; nessun incasso reale" : paypalPrepared ? "Sandbox ordini; webhook da verificare" : "Sandbox non configurata", mode: paypalOperational ? "operational" : paypalPrepared ? "prepared" : "missing", docs: "docs/FATTURAZIONE_E_PAGAMENTI.md" },
    hubspot: { label: "HubSpot (CRM)", configured: hubspotOperational, detail: hubspotOperational ? "Token e portale configurati; verificare sincronizzazione e assegnazione" : hubspotCredentials ? "CRM di collaudo; non indica sincronizzazione live" : "Token o portale autorizzato mancante", mode: hubspotOperational ? "operational" : hubspotCredentials ? "prepared" : "missing", docs: "docs/INTEGRAZIONI.md" },
    privateStorage: { label: "Archivio privato", configured: production && archive, detail: archive ? (production ? "Archivio configurato; verificare accessi e scansione separatamente" : "Archivio di collaudo") : "Archivio non configurato", mode: production && archive ? "operational" : archive ? "prepared" : "missing", docs: "docs/INTEGRAZIONI.md" },
    scanner: { label: "Controllo antivirus documenti", configured: production && scanner && featureEnabled("manuscripts"), detail: scanner ? (featureEnabled("manuscripts") ? "Endpoint configurato; verificare esito e riservatezza" : "Endpoint configurato, ricezione manoscritti disabilitata") : "Scanner mancante; nessun manoscritto reale abilitato", mode: production && scanner && featureEnabled("manuscripts") ? "operational" : scanner ? "prepared" : "missing", docs: "docs/INTEGRAZIONI.md" },
    chatgptAds: { label: "ChatGPT Ads (conversioni)", configured: ads==="live", detail: ads==="live" ? "Invio consentito; confermare ricezione degli eventi in Ads Manager" : ads==="validate" ? "Solo validazione tecnica, nessun evento reale" : "Invio disabilitato; mancano configurazione o approvazione privacy", mode: ads==="live" ? "operational" : "prepared", docs: "docs/PHASE2_ADS_PAYPAL_QA_2026-12-27.md" },
    stripe: { label: "Stripe (pagamenti)", configured: stripeConfigurato() && Boolean(process.env.STRIPE_WEBHOOK_SECRET), detail: stripeConfigurato() ? `${live ? "chiave live" : "chiave di test"}${process.env.STRIPE_WEBHOOK_SECRET ? ", webhook configurato" : ", webhook mancante"}` : "chiave mancante", mode: stripeConfigurato() && process.env.STRIPE_WEBHOOK_SECRET ? "operational" : "missing", docs: "docs/FATTURAZIONE_E_PAGAMENTI.md" },
    resend: { label: "Resend (email operative)", configured: mailConfigured(), detail: process.env.RESEND_API_KEY ? `mittente ${process.env.EMAIL_FROM ?? "predefinito"}` : process.env.PROEMIOS_TEST_RUN === "1" ? "trasporto di test" : "chiave mancante", mode: mailConfigured() ? "operational" : "missing", docs: "docs/INTEGRAZIONI.md" },
    fic: { label: "Fatture in Cloud", configured: production && ficIssuanceEnabled(), detail: ficIssuanceEnabled() && production ? (ficSendsToSdi() ? "emissione e invio SdI abilitati" : "emissione abilitata, invio SdI disabilitato") : ficConfigured() ? "Credenziali configurate, emissione reale disabilitata" : "token o azienda mancanti", mode: production && ficIssuanceEnabled() ? "operational" : "prepared", docs: "docs/FATTURAZIONE_E_PAGAMENTI.md" },
    analytics: { label: "Google Analytics 4", configured: Boolean(ga), detail: ga ? `misurazione ${ga.slice(0, 4)}…, eventi senza dati personali` : "ID di misurazione mancante (NEXT_PUBLIC_GA4_MEASUREMENT_ID)", mode: ga ? "operational" : "prepared", docs: "docs/INTEGRAZIONI.md" },
    brevo: { label: "Brevo (campagne e recuperi)", configured: brevo, detail: brevo ? `liste e webhook${process.env.BREVO_WEBHOOK_SECRET ? " con firma" : ", firma webhook mancante"}` : "chiave mancante (BREVO_API_KEY)", mode: brevo ? "operational" : "prepared", docs: "docs/INTEGRAZIONI.md" },
    googleAds: { label: "Google Ads", configured: false, detail: "nessun collegamento automatico: spesa via import CSV nel registro campagne", mode: "prepared", docs: "docs/INTEGRAZIONI.md" },
    meta: { label: "Meta Ads", configured: false, detail: "nessun collegamento automatico: spesa via import CSV nel registro campagne", mode: "prepared", docs: "docs/INTEGRAZIONI.md" },
    whatsapp: { label: "WhatsApp Business", configured: false, detail: "attività manuali dal telefono aziendale; nessun invio automatico", mode: "prepared", docs: "docs/INTEGRAZIONI.md" },
    sms: { label: "SMS", configured: false, detail: "attività manuali; nessun invio automatico", mode: "prepared", docs: "docs/INTEGRAZIONI.md" },
    looker: { label: "Looker Studio", configured: false, detail: "facoltativo: export CSV dei contatti e del registro come sorgente", mode: "prepared", docs: "docs/INTEGRAZIONI.md" },
  };
}
export async function integrationCollection(request: Request, actor: Actor) {
  if (request.method !== "GET") throw notFound();
  demand(actor, "integrations.manage");
  return json({ integrations: await integrationStatus() });
}
