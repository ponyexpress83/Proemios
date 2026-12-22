// GA4 si carica solo dopo il consenso, ma la CSP deve lasciarlo passare quando l'ID è configurato.
const ga4 = /^G-[A-Z0-9]{4,20}$/.test(process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID ?? "");
const gaScript = ga4 ? " https://www.googletagmanager.com" : "";
const gaConnect = ga4 ? " https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com" : "";
const gaImg = ga4 ? " https://*.google-analytics.com https://www.googletagmanager.com" : "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // connect-src: i manoscritti oltre 4 MB vanno dal browser direttamente a Vercel Blob (@vercel/blob/client).
  async headers() { return [{source:"/:path*",headers:[{key:"Content-Security-Policy",value:"default-src 'self'; script-src 'self' 'unsafe-inline'" + gaScript + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") + "; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:" + gaImg + "; font-src 'self' data:; connect-src 'self' https://vercel.com/api/blob/" + gaConnect + (process.env.NODE_ENV === "development" ? " ws:" : "") + "; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; frame-src 'none'"},{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"DENY"},{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},{key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()"}]},...['accedi','registrati','accesso-team','accesso-partner','partner','area-autore','area-team','recupera-accesso','nuova-password','verifica-accesso','invito','collega-preventivo','sicurezza','spazio'].map(path=>({source:`/${path}/:path*`,headers:[{key:"Cache-Control",value:"private, no-store"},{key:"Referrer-Policy",value:"no-referrer"},{key:"X-Robots-Tag",value:"noindex, nofollow"}]}))]; },
  reactStrictMode: true,
  poweredByHeader: false,
  // Rotte tipizzate: un link a una pagina inesistente rompe la build, non la produzione.
  typedRoutes: true,
  // mammoth e pdf-parse girano solo server-side: fuori dal bundle client.
  serverExternalPackages: ["mammoth", "pdf-parse"],
};

export default nextConfig;
