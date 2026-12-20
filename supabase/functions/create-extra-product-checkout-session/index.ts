// Extra product checkout for the LIVE Stripe account.
// The logic lives in ../_shared/extra-product-checkout.ts (shared with -dev).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createExtraProductCheckoutHandler } from "../_shared/extra-product-checkout.ts";

Deno.serve(
  createExtraProductCheckoutHandler({
    name: "live",
    stripeSecretKey: Deno.env.get("STRIPE_LIVE_SECRET_KEY") ??
      Deno.env.get("VITE_STRIPE_LIVE_SEC_KEY"),
    subscriptionsTable: "subscriptions",
    successUrl: Deno.env.get("EXTRA_STRIPE_SUCCESS_URL_LIVE"),
    cancelUrl: Deno.env.get("STRIPE_FAIL_URL_LIVE"),
  }),
);
