// Supabase Edge Function: stripe-webhook
//
// The ONLY place users.is_premium (Pro access) is granted or revoked.
// Clients can never write it: column privileges were removed in migration 0002.
//
// Pro is true while the Stripe subscription status is "trialing" or "active".
// Every event re-reads the subscription from Stripe instead of trusting the
// event payload, so out-of-order or replayed events cannot leave stale access.
//
// Deploy:
//   supabase functions deploy stripe-webhook --no-verify-jwt
// Secrets:
//   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
//   (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided automatically;
//    PROJECT_URL / SERVICE_ROLE_KEY override them if set.)
//
// Stripe Dashboard webhook events:
//   checkout.session.completed
//   customer.subscription.created
//   customer.subscription.updated
//   customer.subscription.deleted
//   invoice.payment_failed

import Stripe from "https://esm.sh/stripe@16.12.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", {
  apiVersion: "2024-06-20",
  httpClient: Stripe.createFetchHttpClient(),
});
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const supabase = createClient(
  Deno.env.get("PROJECT_URL") ?? Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";

const PRO_STATUSES = new Set<Stripe.Subscription.Status>(["trialing", "active"]);

function idOf(value: string | { id: string } | null | undefined): string {
  if (!value) return "";
  return typeof value === "string" ? value : value.id;
}

async function applySubscription(subscriptionId: string) {
  if (!subscriptionId) return;
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const customerId = idOf(sub.customer);
  const userId = sub.metadata?.userId ?? "";

  const patch = {
    is_premium: PRO_STATUSES.has(sub.status),
    subscription_status: sub.status,
    stripe_subscription_id: sub.id,
    stripe_customer_id: customerId || undefined,
    current_period_end: sub.current_period_end
      ? new Date(sub.current_period_end * 1000).toISOString()
      : null,
  };

  let query = supabase.from("users").update(patch);
  if (userId) {
    query = query.eq("id", userId);
  } else if (customerId) {
    query = query.eq("stripe_customer_id", customerId);
  } else {
    console.error("Subscription has no userId metadata or customer:", sub.id);
    return;
  }

  const { data, error } = await query.select("id");
  if (error) throw error;
  if (!data?.length) {
    console.error("No user row matched subscription:", sub.id, userId || customerId);
  }
}

Deno.serve(async (req) => {
  const signature = req.headers.get("stripe-signature");
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature!,
      webhookSecret,
      undefined,
      cryptoProvider,
    );
  } catch (err) {
    console.error("Signature verification failed:", err);
    return new Response(`Webhook Error: ${String(err)}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription") {
          await applySubscription(idOf(session.subscription));
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await applySubscription(sub.id);
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        await applySubscription(idOf(invoice.subscription));
        break;
      }
      default:
        // Ignore everything else.
        break;
    }
  } catch (err) {
    console.error("Webhook handler error:", err);
    return new Response("handler error", { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
