// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { requireUser, jsonError, supabaseAdmin } from "../_shared/auth.ts";
import Stripe from "npm:stripe@18.5.0";
import { stripeCustomerExists } from "../_shared/stripe-customer.ts";

const stripe = new Stripe(Deno.env.get("STRIPE_TEST_SEC_KEY")!);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: corsHeaders,
    });
  }

  try {
    const auth = await requireUser(req, corsHeaders);
    if (auth.response) return auth.response;

    const { customerId } = await req.json();

    // Only open the portal for a Stripe customer that belongs to the caller.
    const [{ data: profile, error: profileError }, { data: subs, error: subsError }] =
      await Promise.all([
        supabaseAdmin
          .from("profiles")
          .select("stripe_customer_id")
          .eq("id", auth.user.id)
          .maybeSingle(),
        supabaseAdmin
          .from("subscriptions_dev")
          .select("stripe_customer_id")
          .eq("user_id", auth.user.id),
      ]);

    if (profileError || subsError) {
      console.error("customer lookup error: ", profileError ?? subsError);
      return jsonError(500, "server_error", corsHeaders);
    }

    const ownCustomerIds = new Set(
      [profile?.stripe_customer_id, ...(subs ?? []).map((s) => s.stripe_customer_id)]
        .filter(Boolean),
    );

    const customer = customerId ?? profile?.stripe_customer_id;

    if (!customer || !ownCustomerIds.has(customer)) {
      return jsonError(403, "forbidden", corsHeaders);
    }

    // The stored customer may belong to the other Stripe mode (test vs live).
    if (!(await stripeCustomerExists(stripe, customer))) {
      return jsonError(400, "no_billing_account", corsHeaders);
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer,
      return_url: Deno.env.get("STRIPE_BILLING_PORTAL_RETURN_URL_DEV")!,
    });
    
    return new Response(
      JSON.stringify({ url: portalSession.url }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    )
  } catch (error) {
    console.error("stripe-billing-portal-dev error: ", error instanceof Error ? error.message : error);
    return new Response(
      JSON.stringify({ success: false, error: "server_error" }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    )
  }
})

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/stripe-billing-portal-dev' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
