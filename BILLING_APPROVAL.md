# Billing approval packet — Pro pricing $7.99 / $69

**Status:** Test-mode Stripe prices + Supabase secrets are live on `rprxrikowttufcmlbijy`. **Live-mode Stripe / store / RevenueCat production cutover still needs a separate go-ahead.**

## What already changed in code (safe)

- Website marketing, UpgradeCard, Seat invite, and legal/footer copy show **$7.99/mo** and **$69/yr** (~28% savings).
- Mobile Paywall and Table teaser show the same prices and Seat headline/supporting copy.
- Journal remains free (no paywall on write).
- Docs: `BACKEND.md`, mobile `README.md`.

## What Checkout charges now (test sandbox)

Website Checkout uses Supabase Edge Function secrets:

- `STRIPE_PRICE_MONTHLY` → `price_1UkwjvKM4OegYQ8ppi7txKQ0` (**$7.99 / month**)
- `STRIPE_PRICE_ANNUAL` → `price_1UkwjvKM4OegYQ8piP8VHSFH` (**$69 / year**)
- Product: `prod_VmVlUmY4lp7VYI` — *Christian Dating Do's & Don'ts Pro*
- Stripe account: **Christian App Empire LLC sandbox** (`acct_1TwBODKM4OegYQ8p`)
- Also set: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SITE_URL=https://christiandatingdosanddonts.com`
- Deployed: `create-checkout-session`, `create-portal-session`, `stripe-webhook`
- Webhook endpoint: `https://rprxrikowttufcmlbijy.supabase.co/functions/v1/stripe-webhook`
- Customer Portal configuration created (cancel at period end + payment method update)

Displayed UI prices do **not** change the charged amount — Price IDs in secrets do.

## Approval checklist

### 1. Stripe (test mode first)

- [x] Create **new** recurring Prices (do not edit amounts on Prices already used by subscribers):
  - Monthly: **$7.99** → `price_1UkwjvKM4OegYQ8ppi7txKQ0`
  - Annual: **$69.00** → `price_1UkwjvKM4OegYQ8piP8VHSFH`
- [x] Keep existing 7-day trial behavior (already coded for first-time subscribers).
- [x] Copy new Price IDs (`price_…`).

### 2. Point the project at new test Prices

```bash
supabase link --project-ref rprxrikowttufcmlbijy
supabase secrets set STRIPE_PRICE_MONTHLY=price_1UkwjvKM4OegYQ8ppi7txKQ0
supabase secrets set STRIPE_PRICE_ANNUAL=price_1UkwjvKM4OegYQ8piP8VHSFH
supabase functions deploy create-checkout-session --no-verify-jwt
```

- [x] Secrets set + functions deployed on `rprxrikowttufcmlbijy`.
- [ ] E2E test: new account → Start free trial → confirm Checkout line items are $7.99 / $69 and trial applies.
- [ ] Confirm `users.is_premium` flips for `trialing` / `active`.

### 3. RevenueCat / stores

- [ ] **Default path:** Pro is web Stripe; no new App Store / Play Pro subscription SKUs required.
- [ ] If RC Web Billing products still mirror website Pro, update those offerings to **$7.99 / $69** only after the same approval (do not change production RC offerings until then).
- [ ] Leave Remove Ads **$4.99** as-is unless separately requested.
- [ ] Entitlement used in docs/env: `table` (RC); live Table gate in app: `users.is_premium` from shared Supabase.

### 4. Existing subscribers

- [x] **Do not** auto-migrate or raise prices on current subscriptions.
- [x] Old Stripe Prices keep renewing for existing members until they cancel or you approve a noticed migration.
- [x] New checkouts after secret swap use the new Price IDs only.

### 5. Production cutover (only after test pass + your go-ahead)

- [ ] Create live Stripe Prices at $7.99 / $69 (on the live account, not this sandbox).
- [ ] Set live `STRIPE_PRICE_MONTHLY` / `STRIPE_PRICE_ANNUAL` (+ live `STRIPE_SECRET_KEY` / webhook).
- [ ] Smoke-test one real Checkout (or live-mode test clock).
- [ ] Confirm Customer Portal still works for old and new subscribers.

## Explicitly not done without approval

- Creating or replacing **live** Stripe Prices
- Switching Supabase secrets to live-mode keys
- Changing App Store / Google Play subscription products
- Changing RevenueCat production offerings
- Migrating existing subscriber prices
