// One switch for Stripe test mode vs live mode.
//
// Set VITE_BILLING_MODE=live in the production .env to use the live Stripe
// functions and tables. Anything else (or unset) uses test mode: the "-dev"
// edge functions and the "_dev" tables, which is what the app used so far.
//
// The table names are typed as the _dev tables: both sets have the same
// columns, so the generated types stay usable either way.

export type BillingMode = "live" | "test";

export const BILLING_MODE: BillingMode =
  import.meta.env.VITE_BILLING_MODE === "live" ? "live" : "test";

const isLive = BILLING_MODE === "live";

export const billingTables = {
  subscriptions: (isLive ? "subscriptions" : "subscriptions_dev") as "subscriptions_dev",
  tiers: (isLive ? "subscription_tiers" : "subscription_tiers_dev") as "subscription_tiers_dev",
  transactions: (isLive ? "subscription_transactions" : "subscription_transactions_dev") as "subscription_transactions_dev",
} as const;

/** Foreign key names used in embedded selects (they differ per table set). */
export const billingRelations = {
  subscriptionTier: isLive ? "subscriptions_tier_id_fkey" : "subscriptions_dev_tier_id_fkey",
  transactionSubscription: isLive
    ? "subscription_transactions_subscription_id_fkey"
    : "subscription_transactions_dev_subscription_id_fkey",
  transactionCoupon: isLive
    ? "subscription_transactions_coupon_id_fkey"
    : "subscription_transactions_dev_coupon_id_fkey",
} as const;

/** Edge function name for the current mode, e.g. "cancel-subscription-dev". */
export function billingFunction(name: string): string {
  return isLive ? name : `${name}-dev`;
}

/** select() for a subscription with its tier, for the current mode. */
export const subscriptionWithTierSelect = `*,
  subscription_tier:${billingRelations.subscriptionTier} (
    id,
    title,
    allowed_services,
    price_monthly_title,
    price_yearly_title,
    price_monthly_value,
    price_yearly_value,
    class_name,
    badge_class_name,
    free_trial_period_text,
    notes,
    notes_english
  )`;
