// Rate limits for sending one-time codes (WhatsApp and email).
//
// Each send is recorded in a log table before the code goes out, so failed
// sends count too. Limits per identifier (phone or email) and per client IP:
//   - 1 code per 60 seconds per identifier
//   - 5 codes per hour per identifier
//   - 20 codes per hour per IP

import { supabaseAdmin } from "./auth.ts";

export const OTP_LIMITS = {
  cooldownSeconds: 60,
  perIdentifierPerHour: 5,
  perIpPerHour: 20,
};

export type RateLimitResult =
  | { ok: true }
  | { ok: false; error: "too_many_requests"; retryAfterSeconds: number }
  | { ok: false; error: "server_error"; retryAfterSeconds: 0 };

/**
 * Best-effort client IP for rate limiting. Supabase's gateway puts the
 * client address first in x-forwarded-for.
 */
export function getClientIp(req: Request): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? null;
}

/**
 * Checks the limits and, if allowed, records this send.
 * `table` is the log table and `column` the identifier column in it
 * (otp_requests.phone or email_otp_requests.email).
 */
export async function checkAndRecordOtpSend(opts: {
  table: "otp_requests" | "email_otp_requests";
  column: "phone" | "email";
  identifier: string;
  ip: string | null;
}): Promise<RateLimitResult> {
  const { table, column, identifier, ip } = opts;
  const now = Date.now();
  const hourAgo = new Date(now - 60 * 60 * 1000).toISOString();

  const { data: last, error: lastError } = await supabaseAdmin
    .from(table)
    .select("created_at")
    .eq(column, identifier)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastError) {
    console.error(`rate limit lookup on ${table} failed: `, lastError.message);
    return { ok: false, error: "server_error", retryAfterSeconds: 0 };
  }

  if (last?.created_at) {
    const elapsed = (now - new Date(last.created_at).getTime()) / 1000;
    if (elapsed < OTP_LIMITS.cooldownSeconds) {
      return {
        ok: false,
        error: "too_many_requests",
        retryAfterSeconds: Math.ceil(OTP_LIMITS.cooldownSeconds - elapsed),
      };
    }
  }

  const { count: identifierCount, error: idCountError } = await supabaseAdmin
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq(column, identifier)
    .gte("created_at", hourAgo);

  if (idCountError) {
    console.error(`rate limit count on ${table} failed: `, idCountError.message);
    return { ok: false, error: "server_error", retryAfterSeconds: 0 };
  }

  if ((identifierCount ?? 0) >= OTP_LIMITS.perIdentifierPerHour) {
    return { ok: false, error: "too_many_requests", retryAfterSeconds: 60 * 60 };
  }

  if (ip) {
    const { count: ipCount, error: ipCountError } = await supabaseAdmin
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("ip", ip)
      .gte("created_at", hourAgo);

    if (ipCountError) {
      console.error(`rate limit IP count on ${table} failed: `, ipCountError.message);
      return { ok: false, error: "server_error", retryAfterSeconds: 0 };
    }

    if ((ipCount ?? 0) >= OTP_LIMITS.perIpPerHour) {
      return { ok: false, error: "too_many_requests", retryAfterSeconds: 60 * 60 };
    }
  }

  const { error: insertError } = await supabaseAdmin
    .from(table)
    .insert({ [column]: identifier, ip });

  if (insertError) {
    console.error(`rate limit insert on ${table} failed: `, insertError.message);
    return { ok: false, error: "server_error", retryAfterSeconds: 0 };
  }

  return { ok: true };
}
