"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { services } from "@/lib/editorial-content";
import { Header, Footer } from "./chrome";
import { Testata } from "@/components/layout/testata";
import { Colophon } from "@/components/layout/colophon";
import { WhatsappButton } from "@/components/marketing/whatsapp-button";
export function SiteChrome({ children, analysisReady = false, accountsReady = false }: { children: ReactNode; analysisReady?: boolean; accountsReady?: boolean }) {
  const pathname = usePathname();
  // Auth is intentionally free of marketing navigation and overlays. In future
  // the same standalone shell is served on the dedicated writer/team hosts.
  if (["/accedi","/accesso-team","/accesso-partner","/registrati","/recupera-accesso","/nuova-password","/verifica-accesso","/sicurezza"].includes(pathname)) return <div className="proemios-public"><main id="contenuto" className="editorial-content">{children}</main></div>;
  if (["/area-autore","/area-team","/spazio","/admin"].some(p=>pathname.startsWith(p))) return <div className="proemios-public">{children}</div>;
  if (pathname.startsWith("/admin"))
    return (
      <>
        <Testata />
        <main id="contenuto" className="flex-1">
          {children}
        </main>
        <Colophon />
      </>
    );
  const modern =
    [
      "/",
      "/servizi",
      "/percorsi",
      "/come-funziona",
      "/per-agenzie",
      "/chi-siamo",
      "/casi-studio",
      "/blog",
      "/preventivo",
      "/analisi-manoscritto",
      "/contatti",
      "/accedi",
    ].includes(pathname) ||
    pathname.startsWith("/percorsi/") ||
    services.some((s) => pathname === "/servizi/" + s.slug) ||
    pathname.startsWith("/blog/");
  return (
    <div className="proemios-public">
      <Header analysisReady={analysisReady} accountsReady={accountsReady} />
      <main id="contenuto">
        <div className={modern ? "editorial-content" : "legacy-content"}>{children}</div>
      </main>
      <Footer accountsReady={accountsReady} />
      <WhatsappButton />
    </div>
  );
}
