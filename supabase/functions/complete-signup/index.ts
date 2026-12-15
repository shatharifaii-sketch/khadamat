// Finishes an email sign-up: checks the emailed code and sets the password.
//
// Why the password is set here and not at sign-up:
// Anyone can start a sign-up with someone else's email. If the password typed
// at sign-up were kept, a stranger could register the address first, and the
// real owner confirming the code later would activate an account whose
// password the stranger knows. Accounts are therefore created with a random
// password (register-user), and the real password is only saved by the person
// who proves they can read the inbox, together with the code.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { validatePassword } from "../_shared/password.ts";
import { getClientIp } from "../_shared/rate-limit.ts";

const MAX_FAILED_PER_EMAIL = 5; // per 15 minutes
const MAX_FAILED_PER_IP = 30; // per 15 minutes
const WINDOW_MS = 15 * 60 * 1000;

function fail(error: string, status = 400) {
  return Response.json({ success: false, error }, { status });
}

export default {
  fetch: withSupabase({ auth: ["publishable"] }, async (req, ctx) => {
    if (req.method !== "POST") return fail("method_not_allowed", 405);

    const { supabase, supabaseAdmin } = ctx;

    try {
      const body = await req.json();
      const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
      const token = typeof body?.token === "string" ? body.token.trim() : "";
      const password = body?.password;

      if (!email || !email.includes("@")) return fail("invalid_email");
      if (!/^\d{6,10}$/.test(token)) return fail("invalid_code");
      if (typeof password !== "string" || !password) return fail("password_required");
      if (body?.passwordConfirm !== undefined && body.passwordConfirm !== password) {
        return fail("passwords_do_not_match");
      }

      const passwordError = validatePassword(password);
      if (passwordError) return fail(passwordError);

      // Our own limit on wrong codes, since all checks now come from this
      // function rather than from each user's browser.
      const ip = getClientIp(req);
      const since = new Date(Date.now() - WINDOW_MS).toISOString();

      const [{ count: emailFails, error: e1 }, { count: ipFails, error: e2 }] = await Promise.all([
        supabaseAdmin
          .from("otp_verify_attempts")
          .select("id", { count: "exact", head: true })
          .eq("identifier", email)
          .gte("created_at", since),
        ip
          ? supabaseAdmin
            .from("otp_verify_attempts")
            .select("id", { count: "exact", head: true })
            .eq("ip", ip)
            .gte("created_at", since)
          : Promise.resolve({ count: 0, error: null }),
      ]);

      if (e1 || e2) {
        console.error("complete-signup attempt lookup failed: ", (e1 ?? e2)?.message);
        return fail("server_error", 500);
      }

      if ((emailFails ?? 0) >= MAX_FAILED_PER_EMAIL || (ipFails ?? 0) >= MAX_FAILED_PER_IP) {
        return fail("too_many_attempts", 429);
      }

      const { data: verified, error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "email",
      });

      if (verifyError || !verified?.user) {
        const { error: logError } = await supabaseAdmin
          .from("otp_verify_attempts")
          .insert({ identifier: email, ip });
        if (logError) console.error("complete-signup attempt log failed: ", logError.message);
        return fail("invalid_or_expired_code");
      }

      // The code holder owns this inbox: save the password they chose.
      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
        verified.user.id,
        { password },
      );

      if (updateError) {
        console.error("complete-signup password update failed: ", updateError.message);
        return fail("server_error", 500);
      }

      // Fresh session with the new password, for the app to use.
      const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError || !signedIn?.session) {
        console.error("complete-signup sign-in failed: ", signInError?.message);
        // The account is confirmed and the password saved; the user can log in.
        return Response.json({ success: true, session: null, error: null });
      }

      return Response.json({
        success: true,
        session: {
          access_token: signedIn.session.access_token,
          refresh_token: signedIn.session.refresh_token,
        },
        error: null,
      });
    } catch (error) {
      console.error("complete-signup error: ", error instanceof Error ? error.message : error);
      return fail("server_error", 500);
    }
  }),
};
