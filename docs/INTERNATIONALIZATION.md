# Internationalization and portal boundaries

Scope: Italian, English, French, Spanish and German. The existing Italian URLs remain stable. The manual locale selector is implemented initially on authentication screens; the rest of the site must not advertise a locale as available before its copy and journey are complete. No geolocation-based forced redirect or runtime translation service. Locale preference is independent of identity, authorization, price, jurisdiction and billing country.

## Proposed production URLs
- proemios.io — public marketing, services and quote calculator. Localized public routes /en, /fr, /es, /de with unique localized metadata, canonical and reciprocal hreflang, only when pages are complete. Existing Italian URLs retain current SEO.
- writer.proemios.io — writer workspace, manuscript uploads and private analysis, orders, messages, invoices. Localized application strings; no public indexing.
- team.proemios.io — invited operators and administrators. Separate authentication surface and host-scoped sessions, server-side RBAC, MFA and audit logs. Do not share session cookies across subdomains. The external author session must not grant internal access. Enforce host boundaries independently of authorization.
- publishers.proemios.io — publisher and partner workspace. Explicit onboarding and organization-scoped permissions. Do not present marketplace functionality as live until verified.

## Release gates
1. Set up isolated app hosts and canonical email callbacks; verify DNS/TLS before publication. Test cross-host authentication and unauthorized API access. Google OIDC must be configured with exact HTTPS callback allowlists; social login for staff must not bypass MFA. Public signup does not grant staff or organization roles.
2. Localize public marketing copy, service catalog, analysis landing, all quote steps/validation, user portal and workflows, then transactional notification templates using explicit user preferences. Keep same master monetary amounts; billing country/tax eligibility independent of display language. Use locale-aware formatting. Never send manuscripts, private messages, user data or unpublished content to a third-party translator.
3. Human review of legal and financial copy per market, supported billing/merchant markets, translations, layout and accessibility. Do not imply availability of installment plans outside verified eligible markets. Private documents, invoices, contracts and personal data are not automatically translated.
4. Test every localized path and auth return path, both desktop and mobile, link and locale persistence, quote calculation parity, CRM source attribution and all payment flows. Publish verified localized routes sequentially; do not activate ads in an untranslated or untested market.
