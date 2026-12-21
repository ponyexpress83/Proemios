import { describe, expect, it } from "vitest";
import { dictationMode } from "@/components/voice/use-dictation";

describe("interruttore della dettatura", () => {
  it("è spenta se non dichiarata e accetta solo i due valori previsti", () => {
    expect(dictationMode(undefined)).toBe("off");
    expect(dictationMode("0")).toBe("off");
    expect(dictationMode("true")).toBe("off");
    expect(dictationMode("locale")).toBe("locale");
    expect(dictationMode("1")).toBe("browser");
  });
});
