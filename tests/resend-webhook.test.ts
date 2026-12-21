import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { verifySvix } from "@/lib/platform/resend-webhook";

const secret = `whsec_${Buffer.from("synthetic-test-secret-32-bytes!!").toString("base64")}`;
const sign = (id: string, ts: string, body: string) => `v1,${createHmac("sha256", Buffer.from(secret.slice(6), "base64")).update(`${id}.${ts}.${body}`).digest("base64")}`;

describe("Resend webhook signature (Svix)", () => {
  const body = JSON.stringify({ type: "email.bounced", data: { email_id: "re_1" } });
  const now = 1_766_300_000_000, ts = String(now / 1000);
  it("accepts a valid signature, also among several", () => {
    expect(verifySvix(body, new Headers({ "svix-id": "msg_1", "svix-timestamp": ts, "svix-signature": `v1,AAAA ${sign("msg_1", ts, body)}` }), secret, now)).toBe(true);
  });
  it("rejects a changed body, a wrong secret, an old timestamp and missing headers", () => {
    const h = new Headers({ "svix-id": "msg_1", "svix-timestamp": ts, "svix-signature": sign("msg_1", ts, body) });
    expect(verifySvix(body.replace("bounced", "delivered"), h, secret, now)).toBe(false);
    expect(verifySvix(body, h, `whsec_${Buffer.from("another-secret").toString("base64")}`, now)).toBe(false);
    expect(verifySvix(body, h, secret, now + 600_000)).toBe(false);
    expect(verifySvix(body, new Headers(), secret, now)).toBe(false);
  });
});
