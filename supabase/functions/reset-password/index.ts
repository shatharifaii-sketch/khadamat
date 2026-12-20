// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireUser, jsonError, supabaseAdmin } from "../_shared/auth.ts";
import { validatePassword } from "../_shared/password.ts";

// Sets a new password for the signed-in user.
//
// The caller must send their own access token: either a normal session or the
// recovery session they get from the password-reset email link. The password
// is checked against the app's password policy before it is saved.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: corsHeaders,
    });
  }

  try {
    const auth = await requireUser(req, corsHeaders);
    if (auth.response) return auth.response;

    const { password, passwordConfirm } = await req.json();

    if (typeof password !== "string" || password.length === 0) {
      return jsonError(400, "password_required", corsHeaders);
    }

    if (passwordConfirm !== undefined && passwordConfirm !== password) {
      return jsonError(400, "passwords_do_not_match", corsHeaders);
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return jsonError(400, passwordError, corsHeaders);
    }

    // updateUser() needs a client-side session, which an edge function does
    // not have, so update the verified caller by id with the admin API.
    const { error } = await supabaseAdmin.auth.admin.updateUserById(
      auth.user.id,
      { password },
    );

    if (error) {
      console.error("Error changing password: ", error.message);
      return jsonError(500, "error_changing_password", corsHeaders);
    }

    return new Response(JSON.stringify({ success: true, error: null }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("reset-password error: ", error);
    return jsonError(500, "server_error", corsHeaders);
  }
});
