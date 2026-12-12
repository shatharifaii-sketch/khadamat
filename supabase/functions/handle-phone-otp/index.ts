// Sends a phone verification code over WhatsApp.
//
// Called by the app (publishable key) to resend a code, and by other
// functions (secret key). Sends are rate limited per phone number and per
// client IP (see ../_shared/rate-limit.ts).

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { hashOtp } from "../_shared/otp.ts";
import { checkAndRecordOtpSend, getClientIp } from "../_shared/rate-limit.ts";

const whatsappAccessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN")!;
const whatsappPhoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID")!;
const whatsappGraphApiVersion = Deno.env.get("WHATSAPP_GRAPH_API_VERSION")!;

const OTP_TTL_MS = 5 * 60 * 1000;

/** Accepts "+972501234567" / "972501234567", spaces and dashes ignored. */
function normalizePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\s()-]/g, "");
  return /^\+?[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
}

function generateCode(): string {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return ((array[0] % 900000) + 100000).toString();
}

// deno-lint-ignore no-explicit-any
async function storeCode(phone: string, code: string, supabase: any) {
  // A new code replaces any earlier one for this number.
  const { error: deleteError } = await supabase
    .from("phone_verification_codes")
    .delete()
    .eq("phone", phone);

  if (deleteError) return deleteError;

  const { error } = await supabase.from("phone_verification_codes").insert({
    phone,
    code_hash: await hashOtp(phone, code),
    expires_at: new Date(Date.now() + OTP_TTL_MS).toISOString(),
  });

  return error;
}

async function sendWhatsappCode(code: string, phone: string) {
  const url =
    `https://graph.facebook.com/${whatsappGraphApiVersion}/${whatsappPhoneNumberId}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${whatsappAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: phone.replace(/^\+/, ""),
      type: "template",
      template: {
        name: "verification_code",
        language: { code: "en_US" },
        components: [
          {
            type: "body",
            // The template uses a named {{code}} variable. The key is
            // "parameters" (the old code sent "parameter", which Meta rejects).
            parameters: [{ type: "text", parameter_name: "code", text: code }],
          },
          {
            type: "button",
            sub_type: "url",
            index: "0",
            parameters: [{ type: "text", text: code }],
          },
        ],
      },
    }),
  });

  if (!response.ok) {
    // Log Meta's error (it names the problem), never the code itself.
    console.error("WhatsApp send failed: ", response.status, await response.text());
    return false;
  }

  return true;
}

export default {
  fetch: withSupabase({ auth: ["publishable", "secret"] }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ success: false, error: "method_not_allowed" }, { status: 405 });
    }

    const { supabaseAdmin } = ctx;

    try {
      const body = await req.json();
      const phone = normalizePhone(body?.phone);

      if (!phone) {
        return Response.json({ success: false, error: "invalid_phone" }, { status: 400 });
      }

      // Server-to-server callers pass the end user's IP; for app calls it
      // comes from the request.
      // deno-lint-ignore no-explicit-any
      const isInternal = (ctx as any).authMode === "secret";
      const ip = isInternal && typeof body?.client_ip === "string"
        ? body.client_ip
        : getClientIp(req);

      const limit = await checkAndRecordOtpSend({
        table: "otp_requests",
        column: "phone",
        identifier: phone,
        ip,
      });

      if (!limit.ok) {
        // 200 with an error code, as the app expects for this case.
        return Response.json({
          success: false,
          error: limit.error,
          retry_after: limit.retryAfterSeconds,
        });
      }

      const code = generateCode();
      const storeError = await storeCode(phone, code, supabaseAdmin);

      if (storeError) {
        console.error("Storing OTP failed: ", storeError.message);
        return Response.json({ success: false, error: "server_error" }, { status: 500 });
      }

      if (!(await sendWhatsappCode(code, phone))) {
        return Response.json({ success: false, error: "error_sending_otp" }, { status: 502 });
      }

      return Response.json({ success: true, error: null });
    } catch (error) {
      console.error("handle-phone-otp error: ", error instanceof Error ? error.message : error);
      return Response.json({ success: false, error: "server_error" }, { status: 500 });
    }
  }),
};
