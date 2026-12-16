import { ImageResponse } from "next/og";
import { BRAND } from "@/config/brand";
import { BRAND_MARK } from "@/lib/brand-mark";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${BRAND.name} — ${BRAND.payoff}`;

/**
 * Immagine Open Graph con l'identità di dicembre 2026: campo blu notte,
 * monogramma (pilcrow con la pancia rossa) e il titolo della homepage.
 */
export default function OgImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#0E1A30",
        padding: "72px 80px",
        fontFamily: "Georgia, serif",
        color: "#F4EFE6",
      }}
    >
      <svg
        width="420"
        height="420"
        viewBox={BRAND_MARK.viewBox}
        style={{ position: "absolute", right: 60, top: 105 }}
      >
        <path d={BRAND_MARK.stems} fill="#22324F" />
        <path d={BRAND_MARK.bowl} fill="#C4492D" />
      </svg>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 700 }}>
        <div style={{ display: "flex", fontSize: 40, letterSpacing: -0.5 }}>Proemios</div>
        <div style={{ display: "flex", fontSize: 70, lineHeight: 1.05, letterSpacing: -1.5 }}>
          La cura di una casa editrice, per il tuo libro.
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#A9B3C6", fontFamily: "sans-serif" }}>
          Correzione, editing, scrittura e pubblicazione · {BRAND.domain}
        </div>
      </div>
    </div>,
    size,
  );
}
