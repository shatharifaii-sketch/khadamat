// Finds or creates the signed-in user's Stripe customer.
//
// profiles.stripe_customer_id is shared by test and live mode, so the stored
// id may belong to the other Stripe account (e.g. a test customer when you
// switch to live). Each call checks the id exists in the account this
// function uses, and creates and saves a new customer if it doesn't.

import { supabaseAdmin } from "./auth.ts";

// deno-lint-ignore no-explicit-any
type StripeClient = any;

/** True if the customer exists (and isn't deleted) in this Stripe account. */
export async function stripeCustomerExists(stripe: StripeClient, customerId: string): Promise<boolean> {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    return !customer?.deleted;
  } catch (error) {
    // deno-lint-ignore no-explicit-any
    const e = error as any;
    if (e?.code === "resource_missing" || e?.statusCode === 404) return false;
    throw error;
  }
}

export async function ensureStripeCustomer(
  stripe: StripeClient,
  opts: { userId: string; email: string; name?: string | null },
): Promise<string> {
  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("stripe_customer_id, full_name")
    .eq("id", opts.userId)
    .maybeSingle();

  if (error) throw new Error(`profile lookup failed: ${error.message}`);

  const stored: string | null = profile?.stripe_customer_id ?? null;

  if (stored && (await stripeCustomerExists(stripe, stored))) return stored;

  if (stored) {
    console.warn(`Stripe customer ${stored} not found in this mode; creating a new one`);
  }

  const customer = await stripe.customers.create({
    name: opts.name ?? profile?.full_name ?? undefined,
    email: opts.email,
    metadata: { user_id: opts.userId },
  });

  const { error: saveError } = await supabaseAdmin
    .from("profiles")
    .update({ stripe_customer_id: customer.id })
    .eq("id", opts.userId);

  if (saveError) console.error("Saving Stripe customer id failed: ", saveError.message);

  return customer.id;
}
