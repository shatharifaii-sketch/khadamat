// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { requireUser, jsonError } from "../_shared/auth.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders,
    });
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

    const { email, user_id } = await req.json();

    // Users may only change their own email.
    if (user_id && user_id !== auth.user.id) {
      return jsonError(403, "forbidden", corsHeaders);
    }

    if (!email || !user_id) {
      return new Response(JSON.stringify({ success: false, error: "Email is required" }), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    // Only allow an address the user has just verified with the email_change
    // OTP: it is either their pending new_email or already their email.
    const { data: current, error: currentError } =
      await supabase.auth.admin.getUserById(auth.user.id);

    if (currentError || !current?.user) {
      console.error("Error loading user: ", currentError);
      return jsonError(500, "server_error", corsHeaders);
    }

    const requested = String(email).trim().toLowerCase();
    const allowed = [current.user.new_email, current.user.email]
      .filter(Boolean)
      .map((e) => String(e).toLowerCase());

    if (!allowed.includes(requested)) {
      return jsonError(403, "email_not_verified", corsHeaders);
    }

    const { data, error } = await supabase.auth.admin.updateUserById(
      user_id,
      {
        email: email
      }
    );

    if (error) {
      console.log(error);
      return new Response(JSON.stringify({ success: false, error }), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    return new Response(JSON.stringify({ success: true, data }), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });

  } catch (error) {
    console.log(error);

    return new Response(JSON.stringify({ success: false, error }), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      status: 400
    });
  }
})

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/confirm-new-email' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
