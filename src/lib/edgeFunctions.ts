import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import i18n from "@/i18n";

// Calls an edge function and always returns an error *code* (e.g.
// "forbidden", "too_many_requests") instead of throwing, whether the function
// answered with an error status (4xx/5xx) or with { success: false }.

export interface EdgeResult<T> {
  data: T | null;
  error: string | null;
  /** The whole error payload, e.g. { retry_after: 60 } for rate limits. */
  details?: Record<string, unknown>;
}

function codeOf(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  if (value && typeof value === "object" && typeof (value as { code?: unknown }).code === "string") {
    return (value as { code: string }).code;
  }
  return null;
}

export async function invokeEdge<T = Record<string, unknown>>(
  name: string,
  body?: Record<string, unknown>,
): Promise<EdgeResult<T>> {
  const { data, error } = await supabase.functions.invoke(name, { body });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      try {
        const payload = await error.context.json();
        return {
          data: null,
          error: codeOf(payload?.error) ?? "server_error",
          details: payload,
        };
      } catch {
        return { data: null, error: "server_error" };
      }
    }
    return { data: null, error: "network_error" };
  }

  if (data && typeof data === "object" && (data as { success?: unknown }).success === false) {
    return {
      data: null,
      error: codeOf((data as { error?: unknown }).error) ?? "unknown_error_occurred",
      details: data as Record<string, unknown>,
    };
  }

  return { data: data as T, error: null };
}

/** Error with the function's code, for react-query mutations. */
export class EdgeFunctionError extends Error {
  constructor(public code: string, public details?: Record<string, unknown>) {
    super(code);
    this.name = "EdgeFunctionError";
  }
}

/** Translated message for an error code (falls back to a generic one). */
export function edgeErrorMessage(code: string | null | undefined, options?: Record<string, unknown>): string {
  const key = code || "unknown_error_occurred";
  return i18n.t(key, {
    ns: "responses",
    defaultValue: i18n.t("unknown_error_occurred", { ns: "responses" }),
    ...options,
  });
}
