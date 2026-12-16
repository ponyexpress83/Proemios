import Link from "./link";
import { BRAND_MARK } from "@/lib/brand-mark";
/** Monogramma: aste nel colore del testo, occhiello nel rosso della matita. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={"pm-mark" + (className ? " " + className : "")} viewBox={BRAND_MARK.viewBox} fill="none" aria-hidden="true">
      <path d={BRAND_MARK.stems} fill="currentColor" />
      <path d={BRAND_MARK.bowl} fill="var(--pm-rosso, #C4492D)" />
    </svg>
  );
}
export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Proemios, homepage">
      <BrandMark />
      <span>Proemios</span>
    </Link>
  );
}
