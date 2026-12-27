import type { Metadata, Viewport } from "next";

import { BRAND } from "@/config/brand";
import { UI } from "@/config/copy";
import { SiteChrome } from "@/components/editorial/site-chrome";
import { authConfigured, mailConfigured } from "@/lib/platform/config";
import { SessionAttribution } from "@/components/marketing/session-attribution";
import { AdsMeasurement } from "@/components/marketing/ads-measurement";
import { adsMeasurementMode } from "@/lib/platform/openai-ads";
import { Analytics } from "@/components/marketing/analytics";
import { publicEnv } from "@/lib/env";

import { FasciaDemo } from "@/components/layout/fascia-demo";
import { analysisConfigured } from "@/lib/platform/analysis";


import { JsonLd, organizationJsonLd, webSiteJsonLd, assoluto, indicizzazioneBloccata } from "@/lib/seo";
import "./globals.css";
import "./editorial.css";
import "./experience.css";
import "./refinements.css";
import "./platform.css";
import "./author-real.css";
import "./modern.css";
import "./design-system.css";
import "./home.css";
import "./area-autore.css";
import "./identita.css";
import "./arte.css";
import "./pagine.css";
import "./quote-v2.css";

export const metadata: Metadata = {
  metadataBase: new URL(assoluto()),
  title: {
    default: `${BRAND.name} — ${BRAND.payoff}`,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: assoluto(),
    siteName: BRAND.name,
    title: `${BRAND.name} — ${BRAND.payoff}`,
    description: BRAND.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.payoff}`,
    description: BRAND.description,
  },
  alternates: { canonical: assoluto() },
  robots: indicizzazioneBloccata()
    ? { index: false, follow: false }
    : { index: true, follow: true },
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#131936" };

export default function RootLayout({ children }: { children: React.ReactNode }) {


  return (
    <html lang="it">
      <head>
        <link
          rel="preload"
          href="/fonts/brand/bodoni-moda-latin-standard-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/brand/source-serif-4-latin-opsz-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/brand/manrope-latin-wght-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="flex min-h-dvh flex-col">
        <JsonLd data={[organizationJsonLd(), webSiteJsonLd()]} />
        <a
          href="#contenuto"
          className="focus:rounded-campo focus:bg-alloro focus:text-carta sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2"
        >
          {UI.saltaAlContenuto}
        </a>
        <FasciaDemo />
        <SessionAttribution />
        <AdsMeasurement enabled={adsMeasurementMode() !== "off"} />
        <Analytics measurementId={publicEnv.NEXT_PUBLIC_GA4_MEASUREMENT_ID} />
        <SiteChrome analysisReady={analysisConfigured()} accountsReady={authConfigured() && mailConfigured()}>{children}</SiteChrome>
      </body>
    </html>
  );
}
