import { describe, it, expect } from "vitest";
import { showcaseAllows } from "@/lib/showcase";
describe("Frozen showcase public allowlist", () => {
 it("allows presentation pages and local assets", () => {
   for (const p of ["/","/servizi/editing","/percorsi","/casi-studio","/preventivo","/analisi-manoscritto","/contatti","/crediti","/robots.txt","/sitemap.xml","/fonts/brand/file.woff2","/_next/static/chunks/a.js","/_next/image"]) expect(showcaseAllows("GET",p)).toBe(true);
   expect(showcaseAllows("HEAD","/")).toBe(true);
 });
 it("blocks all APIs, authentication, private resources, and mutations", () => {
   for (const p of ["/api/cron","/api/auth/session","/api/preventivo","/spazio","/area-team","/admin","/accedi","/proposta/123","/varianti/d","/preventivo/grazie","/images/../private.pdf","/%61pi/cron"]) expect(showcaseAllows("GET",p)).toBe(false);
   for (const m of ["POST","PUT","PATCH","DELETE","OPTIONS"]) expect(showcaseAllows(m,"/preventivo")).toBe(false);
 });
});
