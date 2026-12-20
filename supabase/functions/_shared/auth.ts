// Shared authentication helpers for edge functions.
//
// Never trust user ids, roles or flags sent in a request body. Always derive
// the caller from the JWT in the Authorization header with requireUser(), and
// check admin rights on the server with requireAdmin().

import {
  createClient,
  type User,
} from "https://esm.sh/@supabase/supabase-js@2";

export const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

export type AuthResult =
  | { user: User; response?: undefined }
  | { user?: undefined; response: Response };

export function jsonError(
  status: number,
  error: string,
  corsHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify({ success: false, error }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.get("Authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

/**
 * Resolves the signed-in user from the request's JWT.
 * Fails with 401 for missing/invalid tokens, including the anon/publishable
 * key, which is public and identifies no user.
 */
export async function requireUser(
  req: Request,
  corsHeaders: Record<string, string> = {},
): Promise<AuthResult> {
  const token = getBearerToken(req);
  if (!token) return { response: jsonError(401, "unauthorized", corsHeaders) };

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) {
    return { response: jsonError(401, "unauthorized", corsHeaders) };
  }

  return { user: data.user };
}

/** True when the user has the 'admin' role in public.user_roles. */
export async function isAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

/** Like requireUser, but also requires the admin role (403 otherwise). */
export async function requireAdmin(
  req: Request,
  corsHeaders: Record<string, string> = {},
): Promise<AuthResult> {
  const result = await requireUser(req, corsHeaders);
  if (result.response) return result;

  try {
    if (!(await isAdmin(result.user.id))) {
      return { response: jsonError(403, "forbidden", corsHeaders) };
    }
  } catch (error) {
    console.error("Admin role check failed: ", error);
    return { response: jsonError(500, "server_error", corsHeaders) };
  }

  return result;
}
