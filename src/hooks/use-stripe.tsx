import { supabase } from "@/integrations/supabase/client";
import { useMutation } from "@tanstack/react-query";
import { Subscription } from "./useSubscription";
import { toast } from "sonner";
import { billingFunction, billingTables, subscriptionWithTierSelect } from "@/lib/billing";
import { EdgeFunctionError, edgeErrorMessage, invokeEdge } from "@/lib/edgeFunctions";

interface StripeActions {
  createCheckoutSession: ({
    priceId,
    userId,
    email,
  }: {
    priceId: string;
    userId: string;
    email: string;
  }) => void;
  isCreatingCheckoutSessionPending: boolean;
  isCreateCheckoutSessionError: boolean;
  isCreateCheckoutSessionSuccess: boolean;

  verifySession: (sessionId: string) => Promise<Subscription>;
  isVerifyingSessionPending: boolean;
  isVerifySessionError: boolean;
  isVerifySessionSuccess: boolean;

  verifyExtraSession: (sessionId: string) => Promise<boolean>;
  isVerifyingExtraSessionPending: boolean;
  isVerifyExtraSessionError: boolean;
  isVerifyExtraSessionSuccess: boolean;

  billingPortalSession: (customerId: string) => void;
  isCreatingBillingPortalSession: boolean;
  isCreateBillingPortalSessionError: boolean;
  isCreateBillingPortalSessionSuccess: boolean;

  createExtraCheckoutSession: ({
    userId,
    email,
    name,
  }: {
    userId: string;
    email: string;
    name: string;
  }) => void;
  isCreatingExtraCheckoutSessionPending: boolean;
  isCreateExtraCheckoutSessionError: boolean;
  isCreateExtraCheckoutSessionSuccess: boolean;
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function openInNewTab(url: unknown) {
  if (typeof url === "string" && url) {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

function showError(error: unknown) {
  if (error instanceof EdgeFunctionError) {
    toast.error(
      edgeErrorMessage(error.code, {
        used: error.details?.used_services,
        total: error.details?.allowed_services,
      }),
    );
  } else {
    toast.error(edgeErrorMessage("unknown_error_occurred"));
  }
}

const createStripeCheckoutSession = async ({
  priceId,
  email,
}: {
  priceId: string;
  userId: string;
  email: string;
}) => {
  if (!priceId) return null;

  if (!email || email.length < 3) {
    throw new EdgeFunctionError("no_email");
  }

  // The server takes the user from the login session, not from the body.
  const { data, error, details } = await invokeEdge<{ sessionUrl: string }>(
    billingFunction("create-checkout-session"),
    { priceId, email },
  );

  if (error) throw new EdgeFunctionError(error, details);

  return data?.sessionUrl ?? null;
};

const verifyStripeSessionId = async (sessionId: string) => {
  const { data, error, details } = await invokeEdge<{
    subscription?: { metadata?: { user_id?: string } };
  }>(billingFunction("verify-stripe-checkout-session-id"), { sessionId });

  if (error) throw new EdgeFunctionError(error, details);

  const userId = data?.subscription?.metadata?.user_id;
  if (!userId) return null;

  // The webhook may still be saving the subscription when the user lands
  // here, so try a few times before giving up.
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data: userSub, error: userSubError } = await supabase
      .from(billingTables.subscriptions)
      .select(subscriptionWithTierSelect)
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (userSubError) throw userSubError;
    if (userSub) return userSub as unknown as Subscription;

    await wait(1500);
  }

  return null;
};

const verifyExtraStripeSessionId = async (sessionId: string): Promise<boolean> => {
  const { error } = await invokeEdge(
    billingFunction("verify-extra-stripe-checkout-session-id"),
    { sessionId },
  );

  if (error) {
    console.error("Extra product verification failed: ", error);
    return false;
  }

  return true;
};

const getBillingPortalSession = async (customerId: string) => {
  const { data, error, details } = await invokeEdge<{ url: string }>(
    billingFunction("stripe-billing-portal"),
    { customerId },
  );

  if (error) throw new EdgeFunctionError(error, details);

  return data?.url ?? null;
};

const createExtraStripeCheckoutSession = async ({
  email,
  name,
}: {
  userId: string;
  email: string;
  name: string;
}) => {
  // The server checks that every service slot is in use before allowing it.
  const { data, error, details } = await invokeEdge<{ sessionUrl: string }>(
    billingFunction("create-extra-product-checkout-session"),
    { email, name },
  );

  if (error) throw new EdgeFunctionError(error, details);

  return data?.sessionUrl ?? null;
};

const useStripe = (): StripeActions => {
  const {
    mutate: createCheckoutSession,
    isPending: isCreatingCheckoutSessionPending,
    isError: isCreateCheckoutSessionError,
    isSuccess: isCreateCheckoutSessionSuccess,
  } = useMutation({
    mutationKey: ["create-checkout-session"],
    mutationFn: createStripeCheckoutSession,
    onSuccess: openInNewTab,
    onError: showError,
  });

  const {
    mutateAsync: verifySession,
    isPending: isVerifyingSessionPending,
    isError: isVerifySessionError,
    isSuccess: isVerifySessionSuccess,
  } = useMutation({
    mutationKey: ["verify-session"],
    mutationFn: verifyStripeSessionId,
    onError: (error) => console.error(error),
  });

  const {
    mutateAsync: billingPortalSession,
    isPending: isCreatingBillingPortalSession,
    isError: isCreateBillingPortalSessionError,
    isSuccess: isCreateBillingPortalSessionSuccess,
  } = useMutation({
    mutationKey: ["create-billing-portal-session"],
    mutationFn: getBillingPortalSession,
    onSuccess: openInNewTab,
    onError: showError,
  });

  const {
    mutateAsync: createExtraCheckoutSession,
    isPending: isCreatingExtraCheckoutSessionPending,
    isError: isCreateExtraCheckoutSessionError,
    isSuccess: isCreateExtraCheckoutSessionSuccess,
  } = useMutation({
    mutationKey: ["create-extra-checkout-session"],
    mutationFn: createExtraStripeCheckoutSession,
    onSuccess: openInNewTab,
    onError: showError,
  });

  const {
    mutateAsync: verifyExtraSession,
    isPending: isVerifyingExtraSessionPending,
    isError: isVerifyExtraSessionError,
    isSuccess: isVerifyExtraSessionSuccess,
  } = useMutation({
    mutationKey: ["verify-extra-session"],
    mutationFn: verifyExtraStripeSessionId,
    onError: (error) => console.error(error),
  });

  return {
    createCheckoutSession,
    isCreatingCheckoutSessionPending,
    isCreateCheckoutSessionError,
    isCreateCheckoutSessionSuccess,

    verifySession,
    isVerifyingSessionPending,
    isVerifySessionError,
    isVerifySessionSuccess,

    verifyExtraSession,
    isVerifyingExtraSessionPending,
    isVerifyExtraSessionError,
    isVerifyExtraSessionSuccess,

    billingPortalSession,
    isCreatingBillingPortalSession,
    isCreateBillingPortalSessionError,
    isCreateBillingPortalSessionSuccess,

    createExtraCheckoutSession,
    isCreatingExtraCheckoutSessionPending,
    isCreateExtraCheckoutSessionError,
    isCreateExtraCheckoutSessionSuccess,
  };
};

export default useStripe;
