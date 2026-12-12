-- subscription_tiers_dev was missing notes_english, which the app reads for the
-- English plan notes (SubscriptionTierType, subscriptionWithTierSelect).
-- Both tier tables must have the same columns for the test/live switch.
-- Safe to run more than once.

ALTER TABLE public.subscription_tiers_dev
  ADD COLUMN IF NOT EXISTS notes_english json;

-- Fill it from the live tiers with the same title, where it's still empty.
UPDATE public.subscription_tiers_dev AS d
SET notes_english = l.notes_english
FROM public.subscription_tiers AS l
WHERE d.notes_english IS NULL
  AND l.title IS NOT DISTINCT FROM d.title
  AND l.notes_english IS NOT NULL;
