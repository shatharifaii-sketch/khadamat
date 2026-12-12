-- Pre-launch check before setting VITE_BILLING_MODE=live.
-- Read-only: every query only SELECTs. Run each block in the SQL Editor;
-- an empty result means that check passed.
--
-- Stripe ids look the same in test and live mode (cus_, price_, prod_), so
-- these checks find ids that are *known* to be test ids because they appear
-- in the _dev tables. Anything listed in check 6 still needs a quick look
-- in the live Stripe dashboard.

-- 1. Live tiers with missing Stripe ids.
SELECT id, title, stripe_product_id, stripe_monthly_price_id, stripe_yearly_price_id
FROM public.subscription_tiers
WHERE stripe_product_id IS NULL
   OR stripe_monthly_price_id IS NULL
   OR stripe_yearly_price_id IS NULL;

-- 2. Live tiers that use the same Stripe id as a test tier (one of them is wrong).
SELECT l.title AS live_tier, d.title AS test_tier, ids.kind, ids.stripe_id
FROM public.subscription_tiers l
CROSS JOIN LATERAL (VALUES
  ('product', l.stripe_product_id),
  ('monthly price', l.stripe_monthly_price_id),
  ('yearly price', l.stripe_yearly_price_id)
) AS ids(kind, stripe_id)
JOIN public.subscription_tiers_dev d
  ON ids.stripe_id IN (d.stripe_product_id, d.stripe_monthly_price_id, d.stripe_yearly_price_id);

-- 3. Live tiers without English notes (shown to English-speaking users).
SELECT id, title
FROM public.subscription_tiers
WHERE notes_english IS NULL;

-- 4. Active extra products whose price/product was used in a test purchase.
SELECT DISTINCT e.id, e.name, e.stripe_product_id, e.stripe_price_id
FROM public.extra_products e
WHERE e.active
  AND (
    EXISTS (SELECT 1 FROM public.subscription_transactions_dev t
            WHERE t.stripe_price_id = e.stripe_price_id
               OR t.stripe_product_id = e.stripe_product_id)
    OR EXISTS (SELECT 1 FROM public.invoices_dev i
               WHERE i.stripe_price_id = e.stripe_price_id
                  OR i.stripe_product_id = e.stripe_product_id)
  );

-- 5. Active coupons that were used on a test subscription.
SELECT DISTINCT c.id, c.code, c.stripe_coupon_id, c.stripe_promo_id
FROM public.coupons c
JOIN public.subscriptions_dev s
  ON s.stripe_coupon_id = c.stripe_coupon_id
  OR s.stripe_promotion_id = c.stripe_promo_id
WHERE c.active;

-- 6. Everything that still needs a look in the live Stripe dashboard:
--    active extra products and coupons (any of them could be test ids).
SELECT 'extra product' AS kind, name AS label, stripe_product_id AS id_1, stripe_price_id AS id_2
FROM public.extra_products WHERE active
UNION ALL
SELECT 'coupon', code, stripe_coupon_id, stripe_promo_id
FROM public.coupons WHERE active
ORDER BY kind, label;

-- 7. Profiles that point to a test-mode Stripe customer.
--    Not a blocker: checkout now replaces these automatically. Clean them up
--    with the optional statement at the bottom if you prefer.
WITH test_customers AS (
  SELECT stripe_customer_id FROM public.subscriptions_dev
  UNION SELECT stripe_customer_id FROM public.invoices_dev
  UNION SELECT stripe_customer_id FROM public.subscription_transactions_dev
),
live_customers AS (
  SELECT stripe_customer_id FROM public.subscriptions
  UNION SELECT stripe_customer_id FROM public.invoices
  UNION SELECT stripe_customer_id FROM public.subscription_transactions
)
SELECT p.id, p.full_name, p.stripe_customer_id
FROM public.profiles p
WHERE p.stripe_customer_id IN (SELECT stripe_customer_id FROM test_customers WHERE stripe_customer_id IS NOT NULL)
  AND p.stripe_customer_id NOT IN (SELECT stripe_customer_id FROM live_customers WHERE stripe_customer_id IS NOT NULL);

-- Optional cleanup for check 7 (changes data, so it's commented out):
-- UPDATE public.profiles p
-- SET stripe_customer_id = NULL
-- WHERE p.stripe_customer_id IN (
--     SELECT stripe_customer_id FROM public.subscriptions_dev
--     UNION SELECT stripe_customer_id FROM public.invoices_dev
--     UNION SELECT stripe_customer_id FROM public.subscription_transactions_dev)
--   AND p.stripe_customer_id NOT IN (
--     SELECT stripe_customer_id FROM public.subscriptions WHERE stripe_customer_id IS NOT NULL
--     UNION SELECT stripe_customer_id FROM public.invoices WHERE stripe_customer_id IS NOT NULL
--     UNION SELECT stripe_customer_id FROM public.subscription_transactions WHERE stripe_customer_id IS NOT NULL);
