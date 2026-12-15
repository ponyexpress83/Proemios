import { afterEach, describe, expect, it, vi } from "vitest";
import { contattoSchema } from "@/lib/validation";

async function routing(values: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value ?? "");
  return (await import("@/lib/email")).destinatarioInterno;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("destinatari interni per area", () => {
  it("manda commerciale, operativo e generale agli indirizzi dichiarati", async () => {
    const to = await routing({ EMAIL_INTERNAL: "info@example.test", EMAIL_SALES: "vendite@example.test", EMAIL_OPERATIONS: "produzione@example.test" });
    expect(to("commerciale")).toBe("vendite@example.test");
    expect(to("operativo")).toBe("produzione@example.test");
    expect(to("generale")).toBe("info@example.test");
    expect(to()).toBe("info@example.test");
  });

  it("un'area senza indirizzo proprio ricade sull'indirizzo generale", async () => {
    const to = await routing({ EMAIL_INTERNAL: "info@example.test", EMAIL_SALES: undefined, EMAIL_OPERATIONS: undefined });
    expect(to("commerciale")).toBe("info@example.test");
    expect(to("operativo")).toBe("info@example.test");
  });

  it("il modulo contatti accetta solo il motivo «assistenza»", () => {
    const base = { nome: "Prova", email: "prova@example.test", messaggio: "Ho bisogno di aiuto sul progetto.", consensoPrivacy: true };
    expect(contattoSchema.safeParse({ ...base, motivo: "assistenza" }).success).toBe(true);
    expect(contattoSchema.safeParse(base).success).toBe(true);
    expect(contattoSchema.safeParse({ ...base, motivo: "commerciale" }).success).toBe(false);
  });
});
