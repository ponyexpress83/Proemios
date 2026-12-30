import { beforeEach, describe, expect, it, vi } from "vitest";
const mailEnv = vi.hoisted(() => ({ EMAIL_INTERNAL: undefined as string | undefined, EMAIL_SALES: undefined as string | undefined }));
vi.mock("@/lib/env", () => ({ env: mailEnv }));
vi.mock("@/config/brand", () => ({ BRAND: { email: { quotes: "fallback@example.test" } } }));
import { destinatariCommerciali } from "@/lib/email";

describe("commercial notification recipients", () => {
  beforeEach(() => {
    mailEnv.EMAIL_INTERNAL = undefined;
    mailEnv.EMAIL_SALES = undefined;
  });
  it("sends operational quote and order alerts to sales and central mail separately", () => {
    mailEnv.EMAIL_INTERNAL = "central@example.test";
    mailEnv.EMAIL_SALES = "sales@example.test";
    expect(destinatariCommerciali()).toEqual(["sales@example.test", "central@example.test"]);
  });
  it("deduplicates case-insensitive addresses and falls back when sales is unset", () => {
    mailEnv.EMAIL_INTERNAL = "central@example.test";
    expect(destinatariCommerciali()).toEqual(["central@example.test"]);
    mailEnv.EMAIL_SALES = "CENTRAL@example.test";
    expect(destinatariCommerciali()).toEqual(["CENTRAL@example.test"]);
  });
});
