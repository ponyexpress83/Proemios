import { ImageResponse } from "next/og";
import { BRAND_MARK } from "@/lib/brand-mark";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0E1A30",
        borderRadius: 7,
      }}
    >
      <svg width="24" height="24" viewBox={BRAND_MARK.viewBox}>
        <path d={BRAND_MARK.stems} fill="#F4EFE6" />
        <path d={BRAND_MARK.bowl} fill="#E8876B" />
      </svg>
    </div>,
    size,
  );
}
