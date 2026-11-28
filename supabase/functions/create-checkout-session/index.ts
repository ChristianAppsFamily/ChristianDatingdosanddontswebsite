// Supabase Edge Function: create-checkout-session
//
// Starts a Stripe Checkout subscription for the SIGNED-IN member.
//   * Requires a valid Supabase session (Authorization: Bearer <access_token>).
//   * The user id and email come from the verified token, never from the body.
//   * Price IDs come from secrets, never from the client. The client sends only
//     `plan` ("monthly" | "annual").
//   * 7-day free trial, card required up front. A member who has had a
//     subscription before does not get a second trial.
//
// Deploy:
//   supabase functions deploy create-checkout-session --no-verify-jwt
// Secrets:
//   STRIPE_SECRET_KEY, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_ANNUAL, SITE_URL
//   (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided automatically;
//    PROJECT_URL / SERVICE_ROLE_KEY override them if set.)

import Stripe from "https://esm.sh/stripe@16.12.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const TRIAL_DAYS = 7;

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", {
  apiVersion: "2024-06-20",
  httpClient: Stripe.createFetchHttpClient(),
});

const supabase = createClient(
  Deno.env.get("PROJECT_URL") ?? Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

const SITE_URL = (Deno.env.get("SITE_URL") ?? "").replace(/\/$/, "");
const PRICES: Record<string, string> = {
  monthly: Deno.env.get("STRIPE_PRICE_MONTHLY") ?? "",
  annual: Deno.env.get("STRIPE_PRICE_ANNUAL") ?? "",
};

const LOCAL_ORIGIN = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/;

function allowedOrigin(req: Request): string {
  const origin = req.headers.get("origin") ?? "";
  if (origin && (origin === SITE_URL || LOCAL_ORIGIN.test(origin))) return origin;
  return SITE_URL;
}

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": allowedOrigin(req),
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json(req, { ok: true });
  if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);

  try {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return json(req, { error: "Sign in to continue." }, 401);

    const { data: auth, error: authError } = await supabase.auth.getUser(token);
    if (authError || !auth?.user) return json(req, { error: "Sign in to continue." }, 401);
    const user = auth.user;

    const { plan } = await req.json().catch(() => ({ plan: null }));
    const priceId = PRICES[String(plan)];
    if (!priceId) return json(req, { error: "Unknown plan." }, 400);

    const { data: row, error: rowError } = await supabase
      .from("users")
      .select("is_premium, stripe_customer_id, subscription_status")
      .eq("id", user.id)
      .maybeSingle();
    if (rowError) throw rowError;

    if (row?.is_premium) {
      return json(req, { error: "You already have an active membership." }, 409);
    }

    let customerId = row?.stripe_customer_id ?? "";
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      const { error: saveError } = await supabase
        .from("users")
        .update({ stripe_customer_id: customerId })
        .eq("id", user.id);
      if (saveError) throw saveError;
    }

    const origin = allowedOrigin(req);
    const firstSubscription = !row?.subscription_status;

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      payment_method_collection: "always",
      subscription_data: {
        ...(firstSubscription ? { trial_period_days: TRIAL_DAYS } : {}),
        metadata: { userId: user.id, plan: String(plan) },
      },
      metadata: { userId: user.id, plan: String(plan) },
      custom_text: {
        submit: {
          message: firstSubscription
            ? `Your ${TRIAL_DAYS}-day free trial starts today. After it ends, your membership renews automatically until you cancel. Cancel anytime from Manage billing.`
            : "Your membership renews automatically until you cancel. Cancel anytime from Manage billing.",
        },
      },
      allow_promotion_codes: true,
      success_url: `${origin}/dashboard?checkout=success`,
      cancel_url: `${origin}/dashboard?checkout=cancel`,
    });

    return json(req, { id: session.id, url: session.url });
  } catch (err) {
    console.error("create-checkout-session error:", err);
    return json(req, { error: "Could not start checkout. Try again." }, 500);
  }
});
