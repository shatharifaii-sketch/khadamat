-- Fixes needed by the reworked Stripe webhooks (stripe-webhook, stripe-webhook-dev).
-- Safe to run more than once. Review before applying to production.

-- 1. Stripe event ids must be unique, so a processed event is recorded once.
--    Remove any duplicate rows first (stripe_events is only a processing log).
DELETE FROM public.stripe_events a
USING public.stripe_events b
WHERE a.event_id IS NOT NULL
  AND a.event_id = b.event_id
  AND a.id > b.id;

CREATE UNIQUE INDEX IF NOT EXISTS stripe_events_event_id_key
  ON public.stripe_events (event_id);

-- 2. The extra-product purchase flow writes these columns. They exist on
--    subscription_transactions_dev but not on the live table.
ALTER TABLE public.subscription_transactions
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text,
  ADD COLUMN IF NOT EXISTS stripe_charge_id text,
  ADD COLUMN IF NOT EXISTS extra_stripe_customer_id text;

-- 3. The webhook looks transactions up by payment intent.
CREATE INDEX IF NOT EXISTS subscription_transactions_payment_intent_idx
  ON public.subscription_transactions (stripe_payment_intent_id);

CREATE INDEX IF NOT EXISTS subscription_transactions_dev_payment_intent_idx
  ON public.subscription_transactions_dev (stripe_payment_intent_id);

-- 4. 7-day grace period after a failed renewal payment.
--    The webhook sets these when Stripe reports the subscription past_due and
--    clears them when the payment succeeds.
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS past_due_since timestamptz,
  ADD COLUMN IF NOT EXISTS grace_ends_at timestamptz;

ALTER TABLE public.subscriptions_dev
  ADD COLUMN IF NOT EXISTS past_due_since timestamptz,
  ADD COLUMN IF NOT EXISTS grace_ends_at timestamptz;

CREATE INDEX IF NOT EXISTS subscriptions_grace_ends_at_idx
  ON public.subscriptions (grace_ends_at) WHERE grace_ends_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS subscriptions_dev_grace_ends_at_idx
  ON public.subscriptions_dev (grace_ends_at) WHERE grace_ends_at IS NOT NULL;

-- Ends subscriptions whose grace period is over and unpublishes the
-- provider's services. Runs every hour (see the cron job below), so access
-- ends at most an hour after the 7 days, even if Stripe sends no event.
CREATE OR REPLACE FUNCTION public.expire_past_due_subscriptions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  WITH expired AS (
    UPDATE public.subscriptions
    SET status = 'inactive',
        subscription_ended_at = now(),
        updated_at = now()
    WHERE status = 'active'
      AND grace_ends_at IS NOT NULL
      AND grace_ends_at <= now()
    RETURNING user_id
  )
  UPDATE public.services
  SET status = 'unpublished'
  WHERE user_id IN (SELECT user_id FROM expired);

  WITH expired AS (
    UPDATE public.subscriptions_dev
    SET status = 'inactive',
        subscription_ended_at = now(),
        updated_at = now()
    WHERE status = 'active'
      AND grace_ends_at IS NOT NULL
      AND grace_ends_at <= now()
    RETURNING user_id
  )
  UPDATE public.services
  SET status = 'unpublished'
  WHERE user_id IN (SELECT user_id FROM expired);
END;
$$;

-- Only the scheduler (postgres) may run it, not app users through the API.
REVOKE ALL ON FUNCTION public.expire_past_due_subscriptions() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.expire_past_due_subscriptions() FROM anon, authenticated;

-- Hourly job (pg_cron). Re-running this migration replaces the job.
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname = 'expire-past-due-subscriptions';

SELECT cron.schedule(
  'expire-past-due-subscriptions',
  '0 * * * *',
  $$SELECT public.expire_past_due_subscriptions();$$
);
