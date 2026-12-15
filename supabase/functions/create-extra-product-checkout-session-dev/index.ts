// Extra product checkout for the TEST-mode Stripe account.
// The logic lives in ../_shared/extra-product-checkout.ts (shared with live).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createExtraProductCheckoutHandler } from "../_shared/extra-product-checkout.ts";

Deno.serve(
  createExtraProductCheckoutHandler({
    name: "dev",
    stripeSecretKey: Deno.env.get("STRIPE_TEST_SEC_KEY"),
    subscriptionsTable: "subscriptions_dev",
    successUrl: Deno.env.get("EXTRA_STRIPE_SUCCESS_URL") ??
      "http://localhost:8080/extra-payment-success?session_id={CHECKOUT_SESSION_ID}",
    cancelUrl: Deno.env.get("STRIPE_FAIL_URL") ?? "http://localhost:8080/payment-failed",
  }),
);
