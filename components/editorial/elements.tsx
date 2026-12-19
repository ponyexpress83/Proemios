import type { ReactNode } from "react";
import { DashboardPreview } from "./dashboard-preview";
/**
 * I sovratitoli in maiuscolo sono stati tolti con l'identità di dicembre 2026
 * (erano uno dei segni "generati" dell'audit): il componente resta per
 * compatibilità e non disegna nulla. Il contesto lo danno titolo e percorso.
 */
export function Eyebrow(_props: { children: ReactNode }) {
  return null;
}
export function Dashboard({ hero = false, white = false }: { hero?: boolean; white?: boolean }) {
  return (
    <div
      aria-hidden={hero || undefined}
      className={
        "dashboard-wrap " + (hero ? "hero-dashboard" : "") + (white ? " white-dashboard" : "")
      }
    >
      <div className="dashboard-back back-one" />
      <div className="dashboard-back back-two" />
      <div className="dashboard-browser">
        <div className="browser-bar">
          <i />
          <i />
          <i />
          <span>{white ? "Il tuo spazio editoriale" : "proemios / il tuo spazio"}</span>
        </div>
        {white && (
          <div className="white-brand">
            IL TUO BRAND <span>Il progetto del tuo cliente</span>
          </div>
        )}
        <DashboardPreview white={white} />
      </div>
    </div>
  );
}
