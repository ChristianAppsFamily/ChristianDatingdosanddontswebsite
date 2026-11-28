# Backend setup: Christian Dating Do's & Don'ts

## Access model

| Who | Can do |
| --- | --- |
| Visitor (not signed in) | Landing, public Daily Word, legal and faith pages. The Table is not readable. |
| Free member (signed up, no card) | Daily Word, library of saved words, and **read** the full Table. They see the weekly prompt question but cannot answer it. |
| Pro (trialing or active) | Everything above plus post, react, and reply on the Table, and answer the weekly prompt in the journal. Same on web and app. |

Pro is `users.is_premium`. Only the Stripe webhook (service role) writes it. Clients cannot, because column
privileges were removed in `supabase/migrations/0002_pro_gating.sql`, and the RLS policies for posting require
`public.is_pro()`. Pro is true while the Stripe subscription status is `trialing` or `active`.
`past_due`, `unpaid`, `canceled`, and `incomplete_expired` turn it off.

The Pro trial is 7 days, card required, started through Stripe Checkout. A member who has had a subscription
before does not get a second trial.

## Supabase (done)

- Project ref: `tgacfeisoaonzushuugh`
- API URL: `https://tgacfeisoaonzushuugh.supabase.co`
- Migrations: `0001` (schema), `0002_pro_gating` (applied). The Table has no seeded posts. `supabase/seed.sql` only seeds Daily Words.
- Anon key wired in [`project/config.jsx`](project/config.jsx)

> Note: A dedicated free project could not be created (org hit the 2 active free-project limit). Schema lives on the **Christian Dating Coach AI** project for now. When you free a slot, create `Christian Dating Dos Donts Website` and migrate.

### Auth dashboard checklist

In Supabase → Authentication → URL configuration, add:

- Site URL: `https://christiandatingdosanddonts.com`
- Redirect URLs:
  - `https://christiandatingdosanddonts.com/auth/callback`
  - `https://*.vercel.app/auth/callback` (previews)
  - `http://127.0.0.1:8765/auth/callback` (local)
  - `http://localhost:8765/auth/callback`

Email provider: leave enabled with **Confirm email** on (the app shows a "check your inbox" step). Configure custom SMTP before launch, because the built-in sender is heavily rate limited.

### Google OAuth

1. Google Cloud Console → OAuth client (Web) with authorized redirect:
   `https://tgacfeisoaonzushuugh.supabase.co/auth/v1/callback`
2. Supabase → Authentication → Providers → Google → paste Client ID + Secret
3. Ensure the site redirect URLs above include `/auth/callback`

## Stripe

Stripe lives entirely in Edge Functions. Nothing Stripe-related goes in `config.jsx`: no publishable key, no price IDs.

1. In Stripe (test mode first), create one product with two recurring prices:
   - Monthly: $6.99 → copy the Price ID
   - Annual: $49 → copy the Price ID
2. Stripe Dashboard → Settings → Billing → **Customer portal**: enable it. Allow cancel and payment method updates.
3. Set secrets and deploy from the repo root:

```bash
supabase link --project-ref tgacfeisoaonzushuugh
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
   `https://tgacfeisoaonzushuugh.supabase.co/functions/v1/stripe-webhook`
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
