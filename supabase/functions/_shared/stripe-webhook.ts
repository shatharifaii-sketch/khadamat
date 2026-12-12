// Shared Stripe webhook implementation used by stripe-webhook (live) and
// stripe-webhook-dev (test mode). Each wrapper only passes its own keys,
// table names and links, so the two environments can no longer drift apart.
//
// Rules this file follows:
// - Every event is verified with the endpoint's signing secret.
// - Events are de-duplicated by Stripe's event id (event.id), and only
//   recorded in stripe_events after they were handled successfully.
// - A failed database write or Stripe API call returns HTTP 500, so Stripe
//   retries the event later. Handlers are written so a retry is safe.
// - Emails are sent last and are best effort: a failed email is logged but
//   never makes Stripe retry (which would repeat the database work and could
//   send duplicates).
// - Event payloads are read defensively, so both the older and newer Stripe
//   API shapes work (e.g. invoice line `price` vs `pricing.price_details`).

// deno-lint-ignore-file no-explicit-any

import Stripe from "npm:stripe@18.5.0";
import { Resend } from "npm:resend@6";
import { supabaseAdmin as supabase } from "./auth.ts";

const STRIPE_API_VERSION = "2025-08-27.basil";

/** Days a provider keeps access after a renewal payment fails. */
export const PAST_DUE_GRACE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
const EMAIL_FROM = "Khedemtak <support@mail.khedemtak.com>";
const DEFAULT_NAME = "مستخدم";

export interface StripeWebhookConfig {
  /** Short label used in logs, e.g. "live" or "dev". */
  name: string;
  /** true for the live endpoint, false for the test-mode endpoint. */
  livemode: boolean;
  stripeSecretKey: string | undefined;
  webhookSecret: string | undefined;
  tables: {
    subscriptions: string;
    invoices: string;
    transactions: string;
    tiers: string;
  };
  urls: {
    accountPage: string | undefined;
    helpUrl: string | undefined;
  };
}

// Tables shared by both environments.
const SHARED = {
  events: "stripe_events",
  profiles: "profiles",
  profilesWithEmail: "profiles_with_email",
  services: "services",
  coupons: "coupons",
  extraProducts: "extra_products",
  usersWithExtraProducts: "users_with_extra_products",
};

interface Ctx {
  cfg: StripeWebhookConfig;
  stripe: Stripe;
  resend: Resend;
}

/** Thrown for failures that a later retry may fix (database, Stripe API). */
class RetryableError extends Error {}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

async function db<T = any>(query: PromiseLike<any>, context: string): Promise<T> {
  const { data, error } = await query;
  if (error) throw new RetryableError(`${context}: ${error.message}`);
  return data as T;
}

function idOf(value: any): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id ?? null;
}

function fromUnix(seconds?: number | null): Date | null {
  return seconds ? new Date(seconds * 1000) : null;
}

function iso(date: Date | null | undefined): string | null {
  return date ? date.toISOString() : null;
}

function formatDate(date?: string | Date | null) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

function money(minorUnits?: number | null): string {
  return ((minorUnits ?? 0) / 100).toString();
}

/** Drops undefined values so partial updates don't overwrite columns. */
function compact<T extends Record<string, unknown>>(row: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(row).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

async function sendEmail(
  ctx: Ctx,
  to: string | null | undefined,
  templateId: string,
  variables: Record<string, string | number | null | undefined>,
): Promise<boolean> {
  if (!to) {
    console.warn(`[${ctx.cfg.name}] no recipient for email "${templateId}"`);
    return false;
  }

  const cleanVariables: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(variables)) {
    cleanVariables[key] = value ?? "";
  }

  try {
    const { error } = await ctx.resend.emails.send({
      from: EMAIL_FROM,
      to,
      template: { id: templateId, variables: cleanVariables },
    } as any);

    if (error) {
      console.error(`[${ctx.cfg.name}] email "${templateId}" failed: `, error);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`[${ctx.cfg.name}] email "${templateId}" failed: `, error);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

async function findUserIdByCustomer(customerId: string | null): Promise<string | null> {
  if (!customerId) return null;
  const row = await db(
    supabase
      .from(SHARED.profiles)
      .select("id")
      .eq("stripe_customer_id", customerId)
      .limit(1)
      .maybeSingle(),
    "profile lookup by customer",
  );
  return row?.id ?? null;
}

async function getProfile(userId: string | null): Promise<{ full_name: string | null; email: string | null } | null> {
  if (!userId) return null;
  return await db(
    supabase
      .from(SHARED.profilesWithEmail)
      .select("full_name, email")
      .eq("id", userId)
      .maybeSingle(),
    "profile lookup",
  );
}

// ---------------------------------------------------------------------------
// Reading Stripe objects (works with old and new API shapes)
// ---------------------------------------------------------------------------

function invoiceLine(invoice: any): any {
  return invoice?.lines?.data?.[0] ?? null;
}

function invoiceSubscriptionId(invoice: any): string | null {
  const line = invoiceLine(invoice);
  return (
    idOf(line?.parent?.subscription_item_details?.subscription) ??
    idOf(invoice?.parent?.subscription_details?.subscription) ??
    idOf(invoice?.subscription) ??
    null
  );
}

function invoiceSubscriptionItemId(invoice: any): string | null {
  const line = invoiceLine(invoice);
  return (
    line?.parent?.subscription_item_details?.subscription_item ??
    idOf(line?.subscription_item) ??
    null
  );
}

function invoicePriceId(invoice: any): string | null {
  const line = invoiceLine(invoice);
  return line?.pricing?.price_details?.price ?? idOf(line?.price) ?? null;
}

function invoiceProductId(invoice: any): string | null {
  const line = invoiceLine(invoice);
  return line?.pricing?.price_details?.product ?? idOf(line?.price?.product) ?? null;
}

function invoiceMetadata(invoice: any): Record<string, string> {
  return {
    ...(invoice?.parent?.subscription_details?.metadata ?? {}),
    ...(invoice?.subscription_details?.metadata ?? {}),
    ...(invoiceLine(invoice)?.metadata ?? {}),
    ...(invoice?.metadata ?? {}),
  };
}

function subscriptionItem(subscription: any): any {
  return subscription?.items?.data?.[0] ?? null;
}

function mapStatus(stripeStatus: string): "active" | "inactive" {
  return stripeStatus === "active" || stripeStatus === "trialing"
    ? "active"
    : "inactive";
}

/**
 * Works out the app status, including the grace period: when a renewal
 * payment fails the subscription stays active for PAST_DUE_GRACE_DAYS from
 * the first failure. The hourly expire_past_due_subscriptions() job turns it
 * off when the grace period ends, even if Stripe sends nothing more.
 */
function resolveStatus(
  stripeStatus: string,
  existing: { past_due_since?: string | null; grace_ends_at?: string | null } | null,
  now = new Date(),
) {
  const pastDue = stripeStatus === "past_due" || stripeStatus === "unpaid";
  const existingGraceEnd = existing?.grace_ends_at ? new Date(existing.grace_ends_at) : null;

  if (pastDue) {
    const since = existing?.past_due_since ? new Date(existing.past_due_since) : now;
    const graceEnds = existingGraceEnd ?? new Date(since.getTime() + PAST_DUE_GRACE_DAYS * DAY_MS);
    return {
      status: now < graceEnds ? "active" as const : "inactive" as const,
      pastDue: true,
      pastDueSince: since.toISOString(),
      graceEndsAt: graceEnds.toISOString(),
    };
  }

  const status = mapStatus(stripeStatus);

  // Stripe ended a past-due subscription before the grace period was over
  // (e.g. a hard decline or a shorter retry window): keep the promised days.
  if (status === "inactive" && existingGraceEnd && now < existingGraceEnd) {
    return {
      status: "active" as const,
      pastDue: true,
      pastDueSince: existing?.past_due_since ?? null,
      graceEndsAt: existingGraceEnd.toISOString(),
    };
  }

  // Paid again: clear the grace period. Any other ending keeps its history.
  return {
    status,
    pastDue: false,
    pastDueSince: status === "active" ? null : undefined,
    graceEndsAt: status === "active" ? null : undefined,
  };
}

async function resolveInvoiceUserId(invoice: any): Promise<string | null> {
  const metadataUserId = invoiceMetadata(invoice).user_id;
  if (metadataUserId) return metadataUserId;
  return await findUserIdByCustomer(idOf(invoice.customer));
}

async function getDiscount(ctx: Ctx, subscription: any) {
  let discount: any = subscription.discounts?.[0] ?? subscription.discount ?? null;

  // Event payloads only carry discount ids; fetch the full discount.
  if (typeof discount === "string") {
    try {
      const full: any = await ctx.stripe.subscriptions.retrieve(subscription.id, {
        expand: ["discounts"],
      });
      discount = full.discounts?.[0] ?? null;
    } catch (error) {
      throw new RetryableError(`discount lookup: ${(error as Error).message}`);
    }
    if (typeof discount === "string") discount = null;
  }

  if (!discount) return null;

  const couponId = idOf(discount.source?.coupon) ?? idOf(discount.coupon);
  const promoId = idOf(discount.promotion_code);

  let dbId: string | null = null;
  if (couponId) {
    let query = supabase.from(SHARED.coupons).select("id").eq("stripe_coupon_id", couponId);
    if (promoId) query = query.eq("stripe_promo_id", promoId);
    const row = await db(query.limit(1).maybeSingle(), "coupon lookup");
    dbId = row?.id ?? null;
  }

  return {
    discount_id: discount.id ?? null,
    coupon_id: couponId,
    promotion_code_id: promoId,
    db_id: dbId,
  };
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------

interface SyncResult {
  row: { id: string; user_id: string; status: string; started_at: string | null; billing_cycle: string };
  tier: any | null;
  created: boolean;
  wasActive: boolean;
}

/**
 * Creates or updates our subscription row from a Stripe subscription.
 * Used by every subscription event and by invoice.paid when the row is
 * missing, so the order in which Stripe delivers events doesn't matter.
 */
async function syncSubscription(ctx: Ctx, subscription: any): Promise<SyncResult | null> {
  const T = ctx.cfg.tables;
  const log = `[${ctx.cfg.name}] subscription ${subscription.id}`;

  const existing = await db(
    supabase
      .from(T.subscriptions)
      .select("id, user_id, status, past_due_since, grace_ends_at")
      .eq("stripe_subscription_id", subscription.id)
      .maybeSingle(),
    "subscription lookup",
  );

  const customerId = idOf(subscription.customer);
  const userId =
    subscription.metadata?.user_id ??
    existing?.user_id ??
    (await findUserIdByCustomer(customerId));

  if (!userId) {
    console.warn(`${log}: no user found, skipping`);
    return null;
  }

  const item = subscriptionItem(subscription);
  const price = item?.price ?? null;
  const productId = idOf(price?.product) ?? idOf(item?.plan?.product);

  const tier = productId
    ? await db(
      supabase.from(T.tiers).select("*").eq("stripe_product_id", productId).maybeSingle(),
      "tier lookup",
    )
    : null;

  if (!existing && !tier) {
    console.error(`${log}: no tier for product ${productId}, not creating a row`);
    return null;
  }

  const resolved = resolveStatus(subscription.status, existing);
  const status = resolved.status;
  const periodStart = fromUnix(item?.current_period_start ?? subscription.current_period_start);
  const periodEnd = fromUnix(item?.current_period_end ?? subscription.current_period_end);
  const startedAt = fromUnix(item?.created ?? subscription.start_date ?? subscription.created);
  const endedAt = fromUnix(subscription.ended_at);
  const interval = price?.recurring?.interval ?? item?.plan?.interval;
  const unitAmount = price?.unit_amount ?? item?.plan?.amount;

  const row: Record<string, unknown> = compact({
    user_id: userId,
    stripe_subscription_id: subscription.id,
    stripe_subscription_item_id: item?.id,
    stripe_customer_id: customerId ?? undefined,
    stripe_product_id: productId ?? undefined,
    stripe_price_id: idOf(price) ?? item?.plan?.id,
    latest_stripe_invoice_id: idOf(subscription.latest_invoice) ?? undefined,
    currency: subscription.currency,
    amount: unitAmount != null ? unitAmount / 100 : undefined,
    billing_cycle: interval ? (interval === "year" ? "yearly" : "monthly") : undefined,
    status,
    is_in_trial: subscription.status === "trialing",
    trial_expires_at: iso(fromUnix(subscription.trial_end)),
    is_payment_pastdue: resolved.pastDue,
    past_due_since: resolved.pastDueSince,
    grace_ends_at: resolved.graceEndsAt,
    next_payment_date: iso(periodEnd) ?? undefined,
    expires_at: iso(periodEnd) ?? undefined,
    auto_renew: !subscription.cancel_at_period_end,
    subscription_ended_at: status === "inactive" ? iso(endedAt ?? new Date()) : null,
    updated_at: new Date().toISOString(),
    tier_id: tier?.id,
    services_allowed: tier?.allowed_services ?? undefined,
  });

  if (!existing) {
    const discount = await getDiscount(ctx, subscription);
    Object.assign(row, compact({
      started_at: iso(startedAt) ?? undefined,
      last_payment_date: iso(periodStart),
      used_coupon_on_start: !!discount,
      coupon_id: discount?.db_id ?? null,
      stripe_discount_id: discount?.discount_id ?? null,
      stripe_coupon_id: discount?.coupon_id ?? null,
      stripe_promotion_id: discount?.promotion_code_id ?? null,
    }));
  }

  const saved = await db(
    supabase
      .from(T.subscriptions)
      .upsert(row, { onConflict: "stripe_subscription_id" })
      .select("id, user_id, status, started_at, billing_cycle")
      .single(),
    "subscription upsert",
  );

  const wasActive = existing?.status === "active";

  // When a subscription stops, the provider's services go offline.
  if (wasActive && status === "inactive") {
    await db(
      supabase.from(SHARED.services).update({ status: "unpublished" }).eq("user_id", userId),
      "unpublish services",
    );
  }

  // Link the latest invoice to this subscription if we already stored it.
  const latestInvoiceId = idOf(subscription.latest_invoice);
  if (latestInvoiceId) {
    await db(
      supabase
        .from(T.invoices)
        .update({ subscription_id: saved.id })
        .eq("stripe_invoice_id", latestInvoiceId),
      "invoice link",
    );
  }

  return { row: saved, tier, created: !existing, wasActive };
}

async function handleSubscriptionCreated(ctx: Ctx, subscription: any) {
  const T = ctx.cfg.tables;
  const result = await syncSubscription(ctx, subscription);
  if (!result) return;

  // Two active subscriptions mean the user was charged twice; flag it.
  const others = await db<any[]>(
    supabase
      .from(T.subscriptions)
      .select("id")
      .eq("user_id", result.row.user_id)
      .eq("status", "active")
      .neq("stripe_subscription_id", subscription.id),
    "duplicate subscription check",
  );
  if (others?.length) {
    console.warn(`[${ctx.cfg.name}] user ${result.row.user_id} has more than one active subscription`);
  }

  // Sent from this event only (even if another event created the row first),
  // so the user gets exactly one welcome email per subscription.
  if (!result.tier) return;

  const item = subscriptionItem(subscription);
  const profile = await getProfile(result.row.user_id);
  await sendEmail(ctx, subscription.metadata?.email ?? profile?.email, "subscription-created", {
    name: profile?.full_name ?? DEFAULT_NAME,
    tier: result.tier.title,
    free_trial_period: result.tier.free_trial_period_text,
    billing_cycle: result.row.billing_cycle === "yearly" ? "سنوي" : "شهري",
    subscription_date: formatDate(result.row.started_at),
    due_date: formatDate(fromUnix(item?.current_period_end ?? subscription.current_period_end)),
    first_payment_date: formatDate(fromUnix(item?.current_period_start ?? subscription.current_period_start)),
    total: money(item?.price?.unit_amount ?? item?.plan?.amount),
    action_link: ctx.cfg.urls.accountPage,
    help_url: ctx.cfg.urls.helpUrl,
  });
}

async function handleSubscriptionUpdated(ctx: Ctx, subscription: any, previous: any) {
  const result = await syncSubscription(ctx, subscription);
  if (!result) return;

  const justCanceled = subscription.status === "canceled" &&
    previous?.status !== undefined && previous.status !== "canceled";

  if (justCanceled) {
    const item = subscriptionItem(subscription);
    const profile = await getProfile(result.row.user_id);
    await sendEmail(ctx, subscription.metadata?.email ?? profile?.email, "subscription-canceled", {
      name: profile?.full_name ?? DEFAULT_NAME,
      subscription_date: formatDate(result.row.started_at),
      last_payment_date: formatDate(fromUnix(item?.current_period_start ?? subscription.current_period_start)),
      subscription_cancel_date: formatDate(fromUnix(subscription.ended_at) ?? new Date()),
      help_url: ctx.cfg.urls.helpUrl,
    });
  }
}

async function handleTrialWillEnd(ctx: Ctx, subscription: any) {
  const userId =
    subscription.metadata?.user_id ?? (await findUserIdByCustomer(idOf(subscription.customer)));
  const profile = await getProfile(userId);

  await sendEmail(ctx, subscription.metadata?.email ?? profile?.email, "trial-will-end", {
    name: profile?.full_name ?? DEFAULT_NAME,
    trial_end_date: formatDate(fromUnix(subscription.trial_end)),
    cancel_subscription: ctx.cfg.urls.accountPage,
  });
}

// ---------------------------------------------------------------------------
// Invoices
// ---------------------------------------------------------------------------

function invoiceRow(invoice: any, userId: string | null, amountMinor: number | null | undefined, extra: boolean) {
  return compact({
    stripe_invoice_id: invoice.id,
    user_id: userId ?? undefined,
    status: invoice.status,
    amount: amountMinor != null ? amountMinor / 100 : undefined,
    subtotal: invoice.subtotal ?? undefined,
    currency: invoice.currency,
    url: invoice.invoice_pdf ?? undefined,
    stripe_customer_id: idOf(invoice.customer) ?? undefined,
    stripe_price_id: invoicePriceId(invoice) ?? undefined,
    stripe_product_id: invoiceProductId(invoice) ?? undefined,
    stripe_subscription_id: extra ? undefined : invoiceSubscriptionId(invoice) ?? undefined,
    stripe_subscription_item_id: extra ? undefined : invoiceSubscriptionItemId(invoice) ?? undefined,
    billing_reason: extra
      ? `${invoice.billing_reason}: extra_product_payment`
      : invoice.billing_reason,
  });
}

async function handleInvoiceCreated(ctx: Ctx, invoice: any) {
  const extra = !invoiceSubscriptionId(invoice);
  const userId = await resolveInvoiceUserId(invoice);

  // Insert only: invoice.created can arrive after invoice.paid, and must not
  // overwrite a newer status.
  await db(
    supabase
      .from(ctx.cfg.tables.invoices)
      .upsert(invoiceRow(invoice, userId, invoice.amount_due, extra), {
        onConflict: "stripe_invoice_id",
        ignoreDuplicates: true,
      }),
    "invoice insert",
  );
}

async function handleInvoicePaid(ctx: Ctx, invoice: any) {
  const T = ctx.cfg.tables;
  const subscriptionId = invoiceSubscriptionId(invoice);

  // One-off (extra product) invoice: store it and link it to the
  // transaction that checkout.session.completed creates.
  if (!subscriptionId) {
    const userId = await resolveInvoiceUserId(invoice);
    const inv = await db(
      supabase
        .from(T.invoices)
        .upsert(invoiceRow(invoice, userId, invoice.amount_paid, true), { onConflict: "stripe_invoice_id" })
        .select("id")
        .single(),
      "invoice upsert",
    );
    const tx = await db(
      supabase.from(T.transactions).select("id").eq("stripe_invoice_id", invoice.id).maybeSingle(),
      "transaction lookup",
    );
    if (tx) {
      await db(
        supabase
          .from(T.transactions)
          .update({ invoice_id: inv.id, invoice_url: invoice.invoice_pdf ?? null })
          .eq("id", tx.id),
        "transaction link",
      );
      await db(
        supabase.from(T.invoices).update({ subscription_transaction_id: tx.id }).eq("id", inv.id),
        "invoice link",
      );
    }
    return;
  }

  // Subscription invoice.
  let sub = await db(
    supabase
      .from(T.subscriptions)
      .select("id, user_id")
      .eq("stripe_subscription_id", subscriptionId)
      .maybeSingle(),
    "subscription lookup",
  );

  if (!sub) {
    // customer.subscription.created hasn't been handled yet: sync from Stripe.
    let stripeSub: any;
    try {
      stripeSub = await ctx.stripe.subscriptions.retrieve(subscriptionId);
    } catch (error) {
      throw new RetryableError(`subscription fetch: ${(error as Error).message}`);
    }
    const synced = await syncSubscription(ctx, stripeSub);
    sub = synced ? { id: synced.row.id, user_id: synced.row.user_id } : null;
  }

  const userId = (await resolveInvoiceUserId(invoice)) ?? sub?.user_id ?? null;

  const inv = await db(
    supabase
      .from(T.invoices)
      .upsert(
        { ...invoiceRow(invoice, userId, invoice.amount_paid, false), subscription_id: sub?.id ?? null },
        { onConflict: "stripe_invoice_id" },
      )
      .select("id")
      .single(),
    "invoice upsert",
  );

  const line = invoiceLine(invoice);
  const paidAt = fromUnix(invoice.status_transitions?.paid_at) ?? new Date();
  const periodStart = fromUnix(line?.period?.start);
  const periodEnd = fromUnix(line?.period?.end);

  // Unique on stripe_invoice_id, so a retry updates the same row.
  const tx = await db(
    supabase
      .from(T.transactions)
      .upsert(
        compact({
          user_id: userId ?? undefined,
          invoice_id: inv.id,
          subscription_id: sub?.id ?? null,
          amount: invoice.amount_paid,
          currency: invoice.currency,
          payment_date: paidAt.toISOString(),
          payment_status: "paid",
          billing_period_start: iso(periodStart),
          billing_period_end: iso(periodEnd),
          invoice_url: invoice.invoice_pdf ?? null,
          stripe_invoice_id: invoice.id,
          stripe_subscription_id: subscriptionId,
          stripe_subscription_item_id: invoiceSubscriptionItemId(invoice),
          stripe_price_id: invoicePriceId(invoice),
          stripe_product_id: invoiceProductId(invoice),
          stripe_customer_id: idOf(invoice.customer),
          billing_reason: invoice.billing_reason,
        }),
        { onConflict: "stripe_invoice_id" },
      )
      .select("id, email_sent")
      .single(),
    "transaction upsert",
  );

  await db(
    supabase.from(T.invoices).update({ subscription_transaction_id: tx.id }).eq("id", inv.id),
    "invoice link",
  );

  if (sub) {
    await db(
      supabase
        .from(T.subscriptions)
        .update(compact({
          last_payment_date: paidAt.toISOString(),
          next_payment_date: iso(periodEnd) ?? undefined,
          latest_stripe_invoice_id: invoice.id,
          is_payment_pastdue: false,
          past_due_since: null,
          grace_ends_at: null,
        }))
        .eq("id", sub.id),
      "subscription payment update",
    );
  }

  // No receipt for the 0 invoice created at the start of a free trial.
  if (tx.email_sent || !invoice.amount_paid) return;

  const profile = await getProfile(userId);
  const sent = await sendEmail(
    ctx,
    invoiceMetadata(invoice).email ?? invoice.customer_email ?? profile?.email,
    "payment-confirmation",
    {
      name: invoice.customer_name ?? profile?.full_name ?? DEFAULT_NAME,
      total: money(invoice.amount_paid),
      subscription_date: formatDate(periodStart),
      invoice_url: invoice.hosted_invoice_url,
      due_date: formatDate(periodEnd),
      action_link: ctx.cfg.urls.accountPage,
      help_url: ctx.cfg.urls.helpUrl,
    },
  );

  if (sent) {
    await db(
      supabase.from(T.transactions).update({ email_sent: true }).eq("id", tx.id),
      "email flag",
    );
  }
}

async function handleInvoicePaymentFailed(ctx: Ctx, invoice: any) {
  const T = ctx.cfg.tables;
  const subscriptionId = invoiceSubscriptionId(invoice);
  const userId = await resolveInvoiceUserId(invoice);

  await db(
    supabase
      .from(T.invoices)
      .upsert(invoiceRow(invoice, userId, invoice.amount_due, !subscriptionId), {
        onConflict: "stripe_invoice_id",
      }),
    "invoice upsert",
  );

  const sub = subscriptionId
    ? await db(
      supabase
        .from(T.subscriptions)
        .select("started_at, user_id")
        .eq("stripe_subscription_id", subscriptionId)
        .maybeSingle(),
      "subscription lookup",
    )
    : null;

  const profile = await getProfile(userId ?? sub?.user_id ?? null);
  await sendEmail(ctx, invoice.customer_email ?? profile?.email, "payment-failed", {
    name: profile?.full_name ?? invoice.customer_name ?? DEFAULT_NAME,
    total: money(invoice.amount_due),
    subscription_date: formatDate(sub?.started_at),
    invoice_url: invoice.hosted_invoice_url,
    help_url: ctx.cfg.urls.helpUrl,
  });
}

// ---------------------------------------------------------------------------
// Checkout and customers
// ---------------------------------------------------------------------------

async function handleSubscriptionCheckout(ctx: Ctx, session: any) {
  const userId = session.client_reference_id ?? session.metadata?.user_id ?? null;
  const customerId = idOf(session.customer);
  const invoiceId = idOf(session.invoice);

  if (userId && customerId) {
    await db(
      supabase.from(SHARED.profiles).update({ stripe_customer_id: customerId }).eq("id", userId),
      "profile customer update",
    );
  }

  if (userId && invoiceId) {
    await db(
      supabase.from(ctx.cfg.tables.invoices).update({ user_id: userId }).eq("stripe_invoice_id", invoiceId),
      "invoice user update",
    );
  }

  // Make sure the subscription row exists even if
  // customer.subscription.created is late or was missed.
  const subscriptionId = idOf(session.subscription);
  if (subscriptionId) {
    let subscription: any;
    try {
      subscription = await ctx.stripe.subscriptions.retrieve(subscriptionId);
    } catch (error) {
      throw new RetryableError(`subscription fetch: ${(error as Error).message}`);
    }
    await syncSubscription(ctx, subscription);
  }
}

/**
 * Extra product purchase. Everything is driven from the checkout session
 * (keyed by its payment intent), so it no longer depends on
 * payment_intent.succeeded arriving first.
 */
async function handleExtraProductCheckout(ctx: Ctx, session: any) {
  const T = ctx.cfg.tables;
  const log = `[${ctx.cfg.name}] checkout ${session.id}`;

  if (session.payment_status !== "paid") {
    console.warn(`${log}: payment_status is ${session.payment_status}, nothing to do yet`);
    return;
  }

  const userId = session.client_reference_id ?? session.metadata?.user_id ?? null;
  const paymentIntentId = idOf(session.payment_intent);
  if (!userId || !paymentIntentId) {
    console.warn(`${log}: missing user or payment intent, skipping`);
    return;
  }

  const metadata = session.metadata ?? {};
  const invoiceId = idOf(session.invoice);
  const customerId = idOf(session.customer);

  let chargeId: string | null = null;
  let invoiceUrl: string | null = null;
  let hostedInvoiceUrl: string | null = null;
  try {
    const paymentIntent: any = await ctx.stripe.paymentIntents.retrieve(paymentIntentId);
    chargeId = idOf(paymentIntent.latest_charge);
    if (invoiceId) {
      const invoice: any = await ctx.stripe.invoices.retrieve(invoiceId);
      invoiceUrl = invoice.invoice_pdf ?? null;
      hostedInvoiceUrl = invoice.hosted_invoice_url ?? null;
    }
  } catch (error) {
    throw new RetryableError(`stripe fetch: ${(error as Error).message}`);
  }

  const existingTx = await db(
    supabase
      .from(T.transactions)
      .select("id, email_sent")
      .eq("stripe_payment_intent_id", paymentIntentId)
      .limit(1)
      .maybeSingle(),
    "transaction lookup",
  );

  const invRow = invoiceId
    ? await db(
      supabase.from(T.invoices).select("id").eq("stripe_invoice_id", invoiceId).maybeSingle(),
      "invoice lookup",
    )
    : null;

  const txRow = compact({
    user_id: userId,
    billing_reason: "extra_product_payment",
    subscription_id: metadata.subscription_id ?? null,
    stripe_product_id: metadata.extra_product_id ?? null,
    stripe_price_id: metadata.extra_price_id ?? null,
    stripe_invoice_id: invoiceId,
    invoice_id: invRow?.id ?? undefined,
    invoice_url: invoiceUrl ?? undefined,
    stripe_payment_intent_id: paymentIntentId,
    stripe_charge_id: chargeId,
    stripe_customer_id: customerId,
    extra_stripe_customer_id: customerId,
    payment_status: "paid",
    payment_date: (fromUnix(session.created) ?? new Date()).toISOString(),
    // Same unit the previous payment_intent.succeeded handler stored.
    amount: session.amount_total != null ? session.amount_total / 100 : undefined,
    currency: session.currency,
  });

  const tx = existingTx
    ? await db(
      supabase.from(T.transactions).update(txRow).eq("id", existingTx.id).select("id, email_sent").single(),
      "transaction update",
    )
    : await db(
      supabase.from(T.transactions).insert(txRow).select("id, email_sent").single(),
      "transaction insert",
    );

  if (invRow) {
    await db(
      supabase
        .from(T.invoices)
        .update({ subscription_transaction_id: tx.id, user_id: userId })
        .eq("id", invRow.id),
      "invoice link",
    );
  }

  // Count the purchase only once, the first time this payment is seen.
  if (!existingTx) {
    const product = metadata.extra_product_id
      ? await db(
        supabase
          .from(SHARED.extraProducts)
          .select("id")
          .eq("stripe_product_id", metadata.extra_product_id)
          .eq("active", true)
          .limit(1)
          .maybeSingle(),
        "extra product lookup",
      )
      : null;

    const current = await db(
      supabase
        .from(SHARED.usersWithExtraProducts)
        .select("id, extra_products_count")
        .eq("user_id", userId)
        .maybeSingle(),
      "extra products lookup",
    );

    const values = compact({
      product_id: product?.id ?? undefined,
      stripe_product_id: metadata.extra_product_id ?? undefined,
      stripe_price_id: metadata.extra_price_id ?? undefined,
      stripe_customer_id: customerId ?? undefined,
      extra_products_count: (current?.extra_products_count ?? 0) + 1,
    });

    await db(
      current
        ? supabase.from(SHARED.usersWithExtraProducts).update(values).eq("id", current.id)
        : supabase.from(SHARED.usersWithExtraProducts).insert({ user_id: userId, ...values }),
      "extra products save",
    );
  }

  if (tx.email_sent) return;

  const sent = await sendEmail(
    ctx,
    session.customer_details?.email ?? metadata.email,
    "extra-product-confirmation",
    {
      name: session.customer_details?.name ?? DEFAULT_NAME,
      total: money(session.amount_total),
      paid_at_date: (fromUnix(session.created) ?? new Date()).toDateString(),
      invoice_url: hostedInvoiceUrl,
      action_link: ctx.cfg.urls.accountPage,
      help_url: ctx.cfg.urls.helpUrl,
    },
  );

  if (sent) {
    await db(
      supabase.from(T.transactions).update({ email_sent: true }).eq("id", tx.id),
      "email flag",
    );
  }
}

async function handleCheckoutCompleted(ctx: Ctx, session: any) {
  if (session.mode === "subscription") {
    await handleSubscriptionCheckout(ctx, session);
  } else if (
    session.mode === "payment" &&
    session.metadata?.billing_reason === "extra_product_payment"
  ) {
    await handleExtraProductCheckout(ctx, session);
  }
}

async function handleCustomerCreated(_ctx: Ctx, customer: any) {
  const userId = customer.metadata?.user_id ?? customer.metadata?.userId ?? null;

  const profile = userId
    ? await db(
      supabase.from(SHARED.profiles).select("id, stripe_customer_id").eq("id", userId).maybeSingle(),
      "profile lookup",
    )
    : customer.email
    ? await db(
      supabase
        .from(SHARED.profilesWithEmail)
        .select("id, stripe_customer_id")
        .ilike("email", customer.email)
        .limit(1)
        .maybeSingle(),
      "profile lookup by email",
    )
    : null;

  // Only fill an empty value; the checkout functions already set it, and live
  // and test customers share this column.
  if (!profile || profile.stripe_customer_id) return;

  await db(
    supabase.from(SHARED.profiles).update({ stripe_customer_id: customer.id }).eq("id", profile.id),
    "profile customer update",
  );
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

async function dispatch(ctx: Ctx, event: any) {
  const object = event.data.object;

  switch (event.type) {
    case "checkout.session.completed":
      return await handleCheckoutCompleted(ctx, object);
    case "invoice.created":
      return await handleInvoiceCreated(ctx, object);
    case "invoice.paid":
      return await handleInvoicePaid(ctx, object);
    case "invoice.payment_failed":
      return await handleInvoicePaymentFailed(ctx, object);
    case "customer.created":
      return await handleCustomerCreated(ctx, object);
    case "customer.subscription.created":
      return await handleSubscriptionCreated(ctx, object);
    case "customer.subscription.updated":
      return await handleSubscriptionUpdated(ctx, object, event.data.previous_attributes);
    case "customer.subscription.deleted":
      await syncSubscription(ctx, object);
      return;
    case "customer.subscription.trial_will_end":
      return await handleTrialWillEnd(ctx, object);
    default:
      // payment_intent.succeeded, charge.updated and anything else: the
      // checkout and invoice events above already carry what we need.
      return;
  }
}

function text(status: number, body: string) {
  return new Response(body, { status, headers: { "Content-Type": "text/plain" } });
}

export function createStripeWebhookHandler(cfg: StripeWebhookConfig) {
  const stripe = new Stripe(cfg.stripeSecretKey ?? "", {
    apiVersion: STRIPE_API_VERSION as any,
    httpClient: Stripe.createFetchHttpClient(),
  });
  const cryptoProvider = Stripe.createSubtleCryptoProvider();
  const resend = new Resend(Deno.env.get("RESEND_API_KEY") ?? "");
  const ctx: Ctx = { cfg, stripe, resend };

  return async (req: Request): Promise<Response> => {
    if (req.method !== "POST") return text(405, "Method Not Allowed");

    if (!cfg.stripeSecretKey || !cfg.webhookSecret) {
      console.error(`[${cfg.name}] Stripe secret key or webhook secret is not set`);
      return text(500, "Server misconfigured");
    }

    const signature = req.headers.get("stripe-signature");
    if (!signature) return text(400, "Missing signature");

    const body = await req.text();

    let event: any;
    try {
      event = await stripe.webhooks.constructEventAsync(
        body,
        signature,
        cfg.webhookSecret,
        undefined,
        cryptoProvider,
      );
    } catch (_error) {
      return text(400, "Invalid signature");
    }

    if (event.livemode !== cfg.livemode) {
      console.warn(`[${cfg.name}] ignoring ${event.livemode ? "live" : "test"} event ${event.id}`);
      return text(200, "ignored");
    }

    const { data: seen, error: seenError } = await supabase
      .from(SHARED.events)
      .select("id")
      .eq("event_id", event.id)
      .limit(1)
      .maybeSingle();

    if (seenError) {
      console.error(`[${cfg.name}] stripe_events lookup failed: `, seenError.message);
      return text(500, "Database error");
    }

    if (seen) return text(200, "already processed");

    try {
      await dispatch(ctx, event);
    } catch (error) {
      console.error(
        `[${cfg.name}] ${event.type} ${event.id} failed: `,
        error instanceof Error ? error.message : error,
      );
      // 500 makes Stripe retry the event later.
      return text(500, "Processing failed");
    }

    const { error: recordError } = await supabase
      .from(SHARED.events)
      .insert({ event_id: event.id, type: event.type });

    // 23505 = another delivery of the same event was recorded first.
    if (recordError && recordError.code !== "23505") {
      console.error(`[${cfg.name}] stripe_events insert failed: `, recordError.message);
    }

    return text(200, "ok");
  };
}
