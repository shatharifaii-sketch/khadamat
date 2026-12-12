// Stripe webhook for the LIVE Stripe account.
// The logic lives in ../_shared/stripe-webhook.ts (shared with the dev webhook).
// Deploy with: supabase functions deploy stripe-webhook --no-verify-jwt

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createStripeWebhookHandler } from "../_shared/stripe-webhook.ts";

Deno.serve(
  createStripeWebhookHandler({
    name: "live",
    livemode: true,
    // STRIPE_LIVE_SECRET_KEY is the preferred name; the old VITE_ name still
    // works until the secret is renamed.
    stripeSecretKey: Deno.env.get("STRIPE_LIVE_SECRET_KEY") ??
      Deno.env.get("VITE_STRIPE_LIVE_SEC_KEY"),
    webhookSecret: Deno.env.get("LIVE_STRIPE_WEBHOOK_SECRET"),
    tables: {
      subscriptions: "subscriptions",
      invoices: "invoices",
      transactions: "subscription_transactions",
      tiers: "subscription_tiers",
    },
    urls: {
      accountPage: Deno.env.get("APP_ACCOUNT_PAGE_LIVE"),
      helpUrl: Deno.env.get("APP_HELP_URL_LIVE"),
    },
  }),
);
