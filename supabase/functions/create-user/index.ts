// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

// This endpoint uses 'publishable' | 'secret' access, apiKey is required.
// Use publishable for Client-facing, key-validated endpoints
// Use secret for Server-to-server, internal calls
export default {
  // Internal only: called by verify-phone-whatsapp-otp with the secret key.
  // Never allow the publishable key here, or anyone could create
  // pre-verified accounts.
  fetch: withSupabase({ auth: ["secret"] }, async (req, ctx) => {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({
          error: "Method not allowed",
        }),
        {
          status: 405,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
    }

    const { supabaseAdmin } = ctx;

    try {
      const { phone, password, fullName, phoneConfirm, emailConfirm } = await req.json();

      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        phone: phone,
        password: password,
        phone_confirm: phoneConfirm ?? false,
        email_confirm: emailConfirm ?? false,
        user_metadata: { name: fullName },
      });

      if (error) {
        console.error("error creating user", error)
        return Response.json(
          {
            success: false,
            error: "server_error",
          },
          {
            status: 400,
          },
        );
      }

      console.log("USER CREATED")

      return Response.json({
        success: true,
        error: null
      });
    } catch (error) {
      console.error(error);

      return Response.json(
        {
          success: false,
          error: "server_error",
        },
        { status: 500 },
      );
    }
  }),
};

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/create-user' \
    --header 'apiKey: sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH' \
    --data '{"name":"Functions"}'

*/
