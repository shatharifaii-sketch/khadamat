-- Failed sign-up code checks, used by the complete-signup function to limit
-- guessing (5 wrong codes per email / 30 per IP in 15 minutes).
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS public.otp_verify_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier text NOT NULL,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS otp_verify_attempts_identifier_created_idx
  ON public.otp_verify_attempts (identifier, created_at DESC);

CREATE INDEX IF NOT EXISTS otp_verify_attempts_ip_created_idx
  ON public.otp_verify_attempts (ip, created_at DESC);

-- Only edge functions (service role) use it.
ALTER TABLE public.otp_verify_attempts ENABLE ROW LEVEL SECURITY;

-- Nightly cleanup.
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname = 'cleanup-otp-verify-attempts';

SELECT cron.schedule(
  'cleanup-otp-verify-attempts',
  '20 3 * * *',
  $$DELETE FROM public.otp_verify_attempts WHERE created_at < now() - interval '1 day';$$
);
