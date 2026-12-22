import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TITOLARE } from "@/config/legal";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
const { Footer } = await import("@/components/editorial/chrome");

describe("piè di pagina", () => {
  it("riporta i dati societari obbligatori su ogni pagina (art. 2250 c.c., art. 35 DPR 633/72)", () => {
    const html = renderToStaticMarkup(createElement(Footer, {}));
    for (const value of [TITOLARE.ragioneSociale, TITOLARE.sedeLegale, TITOLARE.partitaIva, "REA GR-203630", TITOLARE.capitaleSociale, TITOLARE.pec]) expect(html).toContain(value);
  });
});
