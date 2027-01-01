# Proemios — Phase 2 release gate (27 December 2026)

**NO-GO live.** Isolated branch from the latest funnel preview. No payment
provider, live tracking or production release flag is switched on by this change.

## Ads source
Source Proemios – Web; conversion settings lead_created (Richiesta preventivo)
and order_created (Incasso PayPal confermato) created in Ads Manager. Zero events
observed at setup. Do not equate conversion configuration with verified delivery.

* Server CAPI only; no browser Pixel or customer matching data. The separate
  voluntary choice captures the opaque click reference in the same tab for up to
  24h. DNT/GPC and refusal stop it. No email, phone, manuscript, IP or user-agent
  fields are sent to Ads. Attribution measurement must be reviewed separately
  from promotional messaging and GA consent.
* lead_created is scheduled only after a new successful, idempotent DB
  transaction (not anonymous price calculations, failed requests or retries).
  The persisted funnel event keeps consent version/time, not the click ID.
  The event ID is a deterministic HMAC; no internal quote ID is transmitted.
  Best-effort dispatch at present: there is no durable delivery/revocation queue.
* order_created is now wired from a verified live PayPal capture and exact ledger proof, on author return with a fresh session-specific opt-in. No sandbox events, no webhook-only conversion without consent, no claim of provider receipt. Do not optimize for it until verified.
* Preview: dedicated secrets and OPENAI_ADS_CAPI_MODE=validate, always
  validate_only. Use a strictly synthetic click/quote with a test DB; never
  copy production contacts. Check API response and Ads Manager diagnostics.
* Live: currently disabled; requires actual revised privacy/cookie notice
  approval, meaningful opt-in and withdrawal test, expiry/retention review,
  explicit OPENAI_ADS_PRIVACY_APPROVED=1, credentials and live mode.
  The current published /cookie statement is not a suitable notice for live Ads.
  This branch does not publish revised legal terms. Assess attribution and
  reliable event delivery before any live optimization.

## PayPal sandbox diagnostic (not a completed checkout)
Supply dedicated Sandbox client ID, secret, merchant ID and webhook ID securely.
Set PAYPAL_SANDBOX_CHECKOUT_ENABLED=1 and PROEMIOS_PAYPAL_QA=1 locally with
VERCEL_ENV not production. Do not commit credentials; never use live credentials.

1. `npx tsx scripts/qa-paypal-sandbox.ts create https://<approved-preview>.vercel.app`
   generates a synthetic EUR 1.00 sandbox order and approval URL.
2. Open that returned sandbox URL; approve with the test buyer only.
3. `npx tsx scripts/qa-paypal-sandbox.ts capture <local-uuid> <paypal-order-id>`
   verifies provider GET, completed capture, exact merchant, local reference,
   currency and amount; exercises the capture replay. This does not touch the DB,
   ledger, checkout, ads, customer records or any real funds.
4. Verify webhook separately: invalid signatures, mismatched amounts/merchant,
   duplicate events, failed/cancelled/expired captures. Add actual provider-aware
   checkout, persisted order/capture IDs, idempotent ledger and refunds,
   reconciliation, fulfillment/invoice notifications. Only then link the
   consented order_created conversion from a confirmed settlement.
   PayPal Pay Later is subject to eligibility and not guaranteed.

## Required end-to-end before launch
- Isolated Neon DB and preview-specific app/auth/cron secrets; no production DB.
- Verified Proemios Resend sender and scoped test delivery, no customer mail.
- Proemios HubSpot portal (not Acathesis), scoped token, test record and assignment;
  verify Edgar ownership, follow-up, quotation and deal transition, Alberto
  fulfillment notification only after payment. Remove test records when done.
- Verify mobile/desktop quote creation, VAT, extras, callback/direct rules,
  duplicate submission, emails, proposal, registration, permission checks.
- Verify actual PayPal sandbox checkout and ledger; approve legal notices.
- Run npm ci, npm run typecheck, npm run lint, npm test, npm run build on full
  repo; check preview logs and repeat with synthetic data. This task's local
  environment could not clone dependencies/whole repository.
- No production migration, merge, or campaign/spend until critical cases pass.

### Browser smoke test
A standalone password-gated route `/api/qa/paypal` is enabled only on the exact HTTPS Vercel preview origin, `VERCEL_ENV=preview`, `PROEMIOS_PAYPAL_QA=1`, sandbox Orders credentials, and a dedicated random `PROEMIOS_PAYPAL_QA_TOKEN` of at least 32 characters. It creates a fixed EUR 1.00 simulated checkout; a signed, short-lived, HTTP-only cookie binds the return and capture to the local order. The server verifies merchant, amount, status and capture ID, then repeats the capture call to verify idempotency. No actual platform order, webhook, CRM, email, fulfillment or ledger is created. Remove the route and preview secrets once QA is complete. Webhook ID remains required for webhook verification or the full checkout readiness gate.

## Update: 30 December 2026
- Live and sandbox checkout environment and versioned terms are isolated. Live requires complete app/webhook/merchant configuration, the exact approved terms, contract and checkout flags and enabled fiscal issuance. Reconciliation remains available when new checkout is disabled. See the actual dashboard for configuration state.
- Private production Blob store connected independently of the test store; region France. No real files have been uploaded. Production manuscript reception is blocked without scanner configuration and archive credentials, even when the preview inspection bypass is present. Use a confidential scanner under the controller's instructions, with no public upload, retention or model training; verify clean and rejected synthetic samples, failure and timeout, user isolation and deletion before enabling.
- PayPal webhook registration, sandbox capture, provider confirmations, production Resend/HubSpot secrets, legal and privacy review, scanner integration and end-to-end live release gate remain open. No real payment, fiscal document or advertising spend has been authorized by these code changes.
