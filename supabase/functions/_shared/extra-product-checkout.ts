// Shared implementation of create-extra-product-checkout-session (live) and
// create-extra-product-checkout-session-dev (test mode).
//
// Creates a one-off Stripe Checkout payment for an extra product. The session
// carries everything the Stripe webhook needs to record the purchase
// (see handleExtraProductCheckout in ./stripe-webhook.ts):
//   metadata.billing_reason = "extra_product_payment"
//   metadata.extra_product_id / extra_price_id / subscription_id / user_id
//   invoice_creation enabled, so the customer gets an invoice.

import Stripe from "npm:stripe@18.5.0";
import { jsonError, requireUser, supabaseAdmin as supabase } from "./auth.ts";

const STRIPE_API_VERSION = "2025-08-27.basil";

export interface ExtraProductCheckoutConfig {
  name: string;
  stripeSecretKey: string | undefined;
  subscriptionsTable: string;
  successUrl: string | undefined;
  cancelUrl: string | undefined;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function createExtraProductCheckoutHandler(cfg: ExtraProductCheckoutConfig) {
  const stripe = new Stripe(cfg.stripeSecretKey ?? "", {
    // deno-lint-ignore no-explicit-any
    apiVersion: STRIPE_API_VERSION as any,
    httpClient: Stripe.createFetchHttpClient(),
  });

  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") {
      return new Response("ok", { status: 200, headers: corsHeaders });
    }
    if (req.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
    }

    if (!cfg.stripeSecretKey || !cfg.successUrl || !cfg.cancelUrl) {
      console.error(`[${cfg.name}] Stripe key or success/cancel URL is not set`);
      return jsonError(500, "server_misconfigured", corsHeaders);
    }

    try {
      const auth = await requireUser(req, corsHeaders);
      if (auth.response) return auth.response;

      const { userId: requestedUserId, email: requestedEmail, name } = await req.json();

      // The checkout is always for the signed-in user.
      if (requestedUserId && requestedUserId !== auth.user.id) {
        return jsonError(403, "forbidden", corsHeaders);
      }

      const userId = auth.user.id;
      const email = auth.user.email ?? requestedEmail;

      if (!name) return jsonError(400, "missing_product", corsHeaders);
      if (!email || String(email).length < 3) return json({ success: false, error: "no_email" });

      // The product must exist and be on sale.
      const { data: product, error: productError } = await supabase
        .from("extra_products")
        .select("stripe_price_id, stripe_product_id")
        .eq("name", name)
        .eq("active", true)
        .limit(1)
        .maybeSingle();

      if (productError) {
        console.error(`[${cfg.name}] product lookup failed: `, productError.message);
        return jsonError(500, "server_error", corsHeaders);
      }
      if (!product?.stripe_price_id || !product?.stripe_product_id) {
        return jsonError(400, "product_not_found", corsHeaders);
      }

      // Extra products are only for providers with an active subscription
      // (this also covers the 7-day grace period after a failed payment).
      const { data: subscription, error: subscriptionError } = await supabase
        .from(cfg.subscriptionsTable)
        .select("id, services_allowed")
        .eq("user_id", userId)
        .eq("status", "active")
        .limit(1)
        .maybeSingle();

      if (subscriptionError) {
        console.error(`[${cfg.name}] subscription lookup failed: `, subscriptionError.message);
        return jsonError(500, "server_error", corsHeaders);
      }
      if (!subscription) {
        return jsonError(400, "no_active_subscription", corsHeaders);
      }

      // An extra service slot can only be bought once every slot the user
      // already has (plan + earlier extra purchases) is in use. Same count the
      // app uses when posting a service: all of the user's services.
      const [servicesResult, extrasResult] = await Promise.all([
        supabase
          .from("services")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        supabase
          .from("users_with_extra_products")
          .select("extra_products_count")
          .eq("user_id", userId)
          .maybeSingle(),
      ]);

      if (servicesResult.error || extrasResult.error) {
        console.error(
          `[${cfg.name}] eligibility lookup failed: `,
          (servicesResult.error ?? extrasResult.error)?.message,
        );
        return jsonError(500, "server_error", corsHeaders);
      }

      const usedServices = servicesResult.count ?? 0;
      const totalSlots = (subscription.services_allowed ?? 0) +
        (extrasResult.data?.extra_products_count ?? 0);

      if (usedServices < totalSlots) {
        return json({
          success: false,
          error: "not_eligible_for_extra_product",
          used_services: usedServices,
          allowed_services: totalSlots,
        }, 400);
      }

      // Reuse the user's Stripe customer, or create one.
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("stripe_customer_id, full_name")
        .eq("id", userId)
        .maybeSingle();

      if (profileError) {
        console.error(`[${cfg.name}] profile lookup failed: `, profileError.message);
        return jsonError(500, "server_error", corsHeaders);
      }

      let customerId: string | null = profile?.stripe_customer_id ?? null;

      if (!customerId) {
        const customer = await stripe.customers.create({
          name: profile?.full_name ?? undefined,
          email,
          metadata: { user_id: userId },
        });
        customerId = customer.id;

        const { error } = await supabase
          .from("profiles")
          .update({ stripe_customer_id: customerId })
          .eq("id", userId);
        if (error) console.error(`[${cfg.name}] saving customer id failed: `, error.message);
      }

      const metadata = {
        user_id: userId,
        email,
        customer_id: customerId,
        extra_product_id: product.stripe_product_id,
        extra_price_id: product.stripe_price_id,
        subscription_id: subscription.id,
        billing_reason: "extra_product_payment",
      };

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer: customerId,
        line_items: [{ price: product.stripe_price_id, quantity: 1 }],
        allow_promotion_codes: true,
        success_url: cfg.successUrl,
        cancel_url: cfg.cancelUrl,
        client_reference_id: userId,
        invoice_creation: { enabled: true, invoice_data: { metadata } },
        payment_intent_data: { metadata },
        metadata,
      });

      return json({ success: true, sessionUrl: session.url });
    } catch (error) {
      console.error(`[${cfg.name}] checkout error: `, error instanceof Error ? error.message : error);
      return jsonError(500, "server_error", corsHeaders);
    }
  };
}
