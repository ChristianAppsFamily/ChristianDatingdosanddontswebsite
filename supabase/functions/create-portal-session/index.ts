// Supabase Edge Function: create-portal-session
//
// Returns a Stripe Billing Portal URL so a signed-in member can cancel,
// update their card, or view invoices.
//
// Deploy:
//   supabase functions deploy create-portal-session --no-verify-jwt
// Secrets:
//   STRIPE_SECRET_KEY, SITE_URL
//   (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided automatically.)

import Stripe from "https://esm.sh/stripe@16.12.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", {
  apiVersion: "2024-06-20",
  httpClient: Stripe.createFetchHttpClient(),
});

const supabase = createClient(
  Deno.env.get("PROJECT_URL") ?? Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

const SITE_URL = (Deno.env.get("SITE_URL") ?? "").replace(/\/$/, "");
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

    const { data: row, error: rowError } = await supabase
      .from("users")
      .select("stripe_customer_id")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (rowError) throw rowError;

    if (!row?.stripe_customer_id) {
      return json(req, { error: "No billing account yet." }, 400);
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: row.stripe_customer_id,
      return_url: `${allowedOrigin(req)}/dashboard`,
    });

    return json(req, { url: session.url });
  } catch (err) {
    console.error("create-portal-session error:", err);
    return json(req, { error: "Could not open billing. Try again." }, 500);
  }
});
