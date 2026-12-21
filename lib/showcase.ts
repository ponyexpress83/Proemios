/** Frozen public showcase. Do not copy this branch into operational production. */
export const SHOWCASE_MODE = true;
const PUBLIC_PAGES = new Set(["/","/servizi","/percorsi","/come-funziona","/per-agenzie","/chi-siamo","/casi-studio","/blog","/preventivo","/analisi-manoscritto","/contatti","/dal-diario-al-libro","/libro-per-professionisti","/strumenti-ai","/privacy","/termini","/cookie","/crediti","/robots.txt","/sitemap.xml","/llms.txt","/favicon.ico","/favicon.svg","/opengraph-image","/twitter-image"]);
export function showcaseAllows(method: string, pathname: string): boolean {
  if (method !== "GET" && method !== "HEAD") return false;
  if (/[\\%]/.test(pathname) || pathname.split("/").some(part => part === "." || part === "..")) return false;
  const path = pathname.replace(/\/$/, "") || "/";
  return PUBLIC_PAGES.has(path) || /^\/(servizi|percorsi|blog)\/[a-z0-9-]+$/.test(path) || /^\/(images|fonts|brand)\/[a-zA-Z0-9_./-]+\.(webp|png|jpg|jpeg|svg|ico|woff2|woff|avif|gif|pdf)$/.test(path) || path === "/_next/image" || path.startsWith("/_next/static/");
}
