// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireAdmin } from "../_shared/auth.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { validateAdminUserForm } from "../_shared/password.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

Deno.serve(async (req) => {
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
    // Admin rights come from the caller's JWT + user_roles, never the body.
    const auth = await requireAdmin(req, corsHeaders);
    if (auth.response) return auth.response;

    const {
      email,
      password,
      phone,
      verify_email,
      verify_phone,
      admin,
      full_name,
    } = await req.json();

    console.log("CREATING USER");

    if (!password || (password && !email && !phone)) {
      return new Response(
        JSON.stringify({
          success: false,
          user: null,
          error: "missing_data",
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // Validate the whole form (it checks the password and the verify flags),
    // not just the password string.
    const formError = validateAdminUserForm({
      email,
      phone,
      password,
      verify_email,
      verify_phone,
    });

    if (formError) {
      console.error("Error validating error");
      return new Response(
        JSON.stringify(
          { success: false, error: formError }
        ),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // if (await isPwned(password)) {
    //   return new Response(
    //     JSON.stringify({
    //     success: false,
    //     error: "password_breached",
    //   }),
    //   {
    //       headers: {
    //         ...corsHeaders,
    //         "Content-Type": "application/json",
    //       },
    //   }
    //   );
    // }

    const { data: userData, error: userError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        phone,
        user_metadata: { full_name: full_name ?? "new_user" },
        phone_confirm: !!phone && !verify_phone,
        email_confirm: !!email && !verify_email,
      });

    if (userError) {
      console.error("Error creating user: ", userError);
      return new Response(
        JSON.stringify({
          success: false,
          user: null,
          error: userError,
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    if (admin) {
      const { error: adminError } = await supabase
        .from("user_roles")
        .insert({ user_id: userData.user?.id, role: "admin" });

      if (adminError) {
        console.error("Error creating admin user: ", adminError);
        return new Response(
          JSON.stringify({
            success: false,
            user: null,
            error: "error_updating_admin",
          }),
          {
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          },
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        user: userData.user,
        error: null,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.error("SERVER ERROR: ", error)
    return new Response(
      JSON.stringify({
        success: false,
        user: null,
        error: "server_error",
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/admin-create-user' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
