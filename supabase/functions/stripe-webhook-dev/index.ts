// Stripe webhook for the TEST-mode Stripe account.
// The logic lives in ../_shared/stripe-webhook.ts (shared with the live webhook).
// Deploy with: supabase functions deploy stripe-webhook-dev --no-verify-jwt

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createStripeWebhookHandler } from "../_shared/stripe-webhook.ts";

Deno.serve(
  createStripeWebhookHandler({
    name: "dev",
    livemode: false,
    stripeSecretKey: Deno.env.get("STRIPE_TEST_SEC_KEY"),
    webhookSecret: Deno.env.get("STRIPE_WEBHOOK_SECRET"),
    tables: {
      subscriptions: "subscriptions_dev",
      invoices: "invoices_dev",
      transactions: "subscription_transactions_dev",
      tiers: "subscription_tiers_dev",
    },
    urls: {
      accountPage: Deno.env.get("APP_ACCOUNT_PAGE"),
      helpUrl: Deno.env.get("APP_HELP_URL"),
    },
  }),
);
