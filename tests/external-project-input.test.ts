import { describe, expect, it } from "vitest";
import { externalProjectInput } from "../lib/platform/external-project-input";

const valid = { clientEmail: "  TEST@example.org  ", title: "Lavoro di prova", type: "romanzo", coordinatorId: "coordinator", brief: "Piano condiviso di editing", externalReference: " HUBSPOT:123 ", agreementVerified: true, externalPaymentVerified: true };
describe("Importazione di lavori esterni", () => {
  it("normalizza i riferimenti per la deduplicazione", () => {
    const input=externalProjectInput.parse(valid);
    expect(input.clientEmail).toBe("test@example.org");
    expect(input.externalReference).toBe("hubspot:123");
  });
  it("rifiuta un ordine non pagato o senza accordo verificato", () => {
    expect(externalProjectInput.safeParse({...valid, externalPaymentVerified:false}).success).toBe(false);
    expect(externalProjectInput.safeParse({...valid, agreementVerified:false}).success).toBe(false);
    expect(externalProjectInput.safeParse({...valid, agreementVerified:undefined}).success).toBe(false);
  });
  it("rifiuta campi estranei e riferimenti insufficienti", () => {
    expect(externalProjectInput.safeParse({...valid, amountCents:10000}).success).toBe(false);
    expect(externalProjectInput.safeParse({...valid, externalReference:" "}).success).toBe(false);
    expect(externalProjectInput.safeParse({...valid, coordinatorId:""}).success).toBe(false);
  });
});
