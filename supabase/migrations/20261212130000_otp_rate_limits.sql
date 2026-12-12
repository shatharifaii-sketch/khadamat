-- Rate limits for one-time codes (handle-phone-otp, send-email-otp).
-- Safe to run more than once. Review before applying to production.

-- 1. WhatsApp codes: otp_requests gets the client IP, plus indexes for the
--    "last send" and "sends in the last hour" lookups.
ALTER TABLE public.otp_requests
  ADD COLUMN IF NOT EXISTS ip text;

ALTER TABLE public.otp_requests
  ALTER COLUMN created_at SET DEFAULT now();

CREATE INDEX IF NOT EXISTS otp_requests_phone_created_idx
  ON public.otp_requests (phone, created_at DESC);

CREATE INDEX IF NOT EXISTS otp_requests_ip_created_idx
  ON public.otp_requests (ip, created_at DESC);

-- Only edge functions (service role) use this table. With RLS on and no
-- policies, app users can't read the phone numbers in it.
ALTER TABLE public.otp_requests ENABLE ROW LEVEL SECURITY;

-- 2. Email codes: same log for send-email-otp.
CREATE TABLE IF NOT EXISTS public.email_otp_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_otp_requests_email_created_idx
  ON public.email_otp_requests (email, created_at DESC);

CREATE INDEX IF NOT EXISTS email_otp_requests_ip_created_idx
  ON public.email_otp_requests (ip, created_at DESC);

ALTER TABLE public.email_otp_requests ENABLE ROW LEVEL SECURITY;

-- 3. Keep the logs small: delete entries older than a day, every night.
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname = 'cleanup-otp-request-logs';

SELECT cron.schedule(
  'cleanup-otp-request-logs',
  '15 3 * * *',
  $$DELETE FROM public.otp_requests WHERE created_at < now() - interval '1 day';
    DELETE FROM public.email_otp_requests WHERE created_at < now() - interval '1 day';$$
);
