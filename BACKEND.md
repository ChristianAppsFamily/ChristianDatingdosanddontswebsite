# Backend setup: Christian Dating Do's & Don'ts

Shared across website, iOS, and Android. One Supabase project, one account per member.

## Access model

| Who | Can do |
| --- | --- |
| Visitor (not signed in) | Landing, public Daily Word, legal and faith pages. The Table is not readable. |
| Free member (signed up) | Daily Word (read, save, share), top-level comment under a published Daily Word, **read** The Table, full Do's & Don'ts, and full private Journal (create, edit, delete). Ads may show on mobile unless Remove Ads was purchased. |
| Pro (trialing or active) | Everything above plus post, reply, and react on The Table. Ad-free on mobile. Same membership unlocks web and app. |

Pro is `users.is_premium`. Only server webhooks (Stripe on web / RevenueCat path as configured) write it. Clients cannot, because column privileges were removed in `supabase/migrations/0002_pro_gating.sql`, and RLS for paid Table actions requires `public.is_pro()`.

**Daily Word comments:** free members may insert a top-level `community_posts` row only when `category = 'word'` and `daily_word_id` points at a published Daily Word. Replies and reactions always require Pro. Same rows appear under Daily Word and in The Table's Daily Word filter (no duplicates).

The separate $4.99 Remove Ads purchase removes ads only. It does not unlock Pro participation.

Pro pricing (display + Stripe Price IDs after approval): **$7.99/month** or **$69/year** (~28% savings). No Founding Member offer.

The Pro trial is 7 days, card required, started through Stripe Checkout (web). A member who has had a subscription before does not get a second trial.

## Supabase (shared)

- Project ref: `rprxrikowttufcmlbijy`
- API URL: `https://rprxrikowttufcmlbijy.supabase.co`
- Migrations in repo: `0001` (schema), `0002_pro_gating`, `0003_shared_checklist`, plus draft `0004` / `0005` for Daily Word comments and journal/library (apply only after explicit approval)
- Publishable key wired in [`project/config.jsx`](project/config.jsx)

### Auth dashboard checklist

In Supabase → Authentication → URL configuration, add:

- Site URL: `https://christiandatingdosanddonts.com`
- Redirect URLs:
  - `https://christiandatingdosanddonts.com/auth/callback`
  - `https://*.vercel.app/auth/callback` (previews)
  - `http://127.0.0.1:8765/auth/callback` (local)
  - `http://localhost:8765/auth/callback`
  - Mobile deep links as configured in the app (`dosanddonts://`)

Email provider: leave enabled with **Confirm email** on (the app shows a "check your inbox" step). Configure custom SMTP before launch, because the built-in sender is heavily rate limited.

### Google OAuth (optional)

1. Google Cloud Console → OAuth client (Web) with authorized redirect:
   `https://rprxrikowttufcmlbijy.supabase.co/auth/v1/callback`
2. Supabase → Authentication → Providers → Google → paste Client ID + Secret
3. Ensure the site redirect URLs above include `/auth/callback`

## Stripe

Stripe lives entirely in Edge Functions. Nothing Stripe-related goes in `config.jsx`: no publishable key, no price IDs.

1. In Stripe (test mode first), create one product with two recurring prices (or new Prices under the existing product):
   - Monthly: $7.99 → copy the Price ID
   - Annual: $69 → copy the Price ID
   Do not change amounts on Price IDs already used by existing subscribers; create new Prices and point secrets at them after approval.
2. Stripe Dashboard → Settings → Billing → **Customer portal**: enable it. Allow cancel and payment method updates.
3. Set secrets and deploy from the repo root:

```bash
supabase link --project-ref rprxrikowttufcmlbijy
supabase secrets set STRIPE_SECRET_KEY=sk_test_xxx
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_xxx
supabase secrets set STRIPE_PRICE_MONTHLY=price_xxx
supabase secrets set STRIPE_PRICE_ANNUAL=price_xxx
supabase secrets set SITE_URL=https://christiandatingdosanddonts.com
supabase functions deploy create-checkout-session --no-verify-jwt
supabase functions deploy create-portal-session --no-verify-jwt
supabase functions deploy stripe-webhook --no-verify-jwt
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to Edge Functions automatically.
`PROJECT_URL` and `SERVICE_ROLE_KEY` override them if you set them.
The checkout and portal functions verify the member's Supabase session themselves (`--no-verify-jwt` only skips the gateway check, which also lets the webhook accept Stripe).

4. Stripe Dashboard → Developers → Webhooks → add endpoint
   `https://rprxrikowttufcmlbijy.supabase.co/functions/v1/stripe-webhook`
   with events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`

   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

5. Test with card `4242 4242 4242 4242`: subscribe, confirm `users.is_premium` is true and status is `trialing`, cancel in the portal, then try a failing card (`4000 0000 0000 0341`).

Until the secrets are set, **Start free trial** shows "Checkout could not start" and free-member features keep working.

## Optional runtime override

Before `config.jsx` loads:

```html
<script>
  window.__CDDD_CONFIG__ = {
    SUPABASE_URL: 'https://…supabase.co',
    SUPABASE_ANON_KEY: '…',
  };
</script>
```
