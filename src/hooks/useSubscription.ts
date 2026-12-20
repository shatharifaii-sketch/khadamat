import { useQuery, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { billingFunction, billingTables, subscriptionWithTierSelect } from '@/lib/billing';
import { EdgeFunctionError, edgeErrorMessage, invokeEdge } from '@/lib/edgeFunctions';

export interface Subscription {
  id: string;
  user_id: string;
  services_allowed: number;
  services_used: number;
  amount: number;
  currency: string;
  payment_method: string;
  status: string;
  expires_at: string;
  auto_renew: boolean;
  created_at: string;
  updated_at: string;
  auto_bump_service?: boolean;
  billing_cycle: string;
  is_in_trial: boolean;
  trial_expires_at: string;
  is_payment_pastdue: boolean;
  next_payment_date: string;
  last_payment_date: string;
  subscription_ended_at: string;
  used_coupon_on_start: boolean;
  stripe_subscription_id: string;
  coupon_id?: string;
  subscription_tier: {
    id: string;
    title: string;
    allowed_services: number;
    price_monthly_title: string;
    price_yearly_title: string;
    price_monthly_value: number;
    price_yearly_value: number;
    class_name: string;
    badge_class_name: string;
    free_trial_period_text: string;
    notes: string[];
  }
  stripe_customer_id: string;
  /** Set while a failed renewal payment is in its 7-day grace period. */
  past_due_since?: string | null;
  grace_ends_at?: string | null;
}

type CancelSubscriptionInput = {
  sub_id: string;
  email: string;
  name: string;
  stripe_sub_id: string;
}

async function cancelSubscription({
  sub_id,
  email,
  name,
  stripe_sub_id
}: CancelSubscriptionInput) {
  // The server checks that this subscription belongs to the signed-in user.
  const { data, error, details } = await invokeEdge(billingFunction('cancel-subscription'), {
    sub_id,
    email,
    name,
    stripe_sub_id
  });

  if (error) {
    console.error('Error cancelling subscription:', error);
    throw new EdgeFunctionError(error, details);
  }

  return {
    data,
    success: true
  }
}

export const useSubscription = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { t } = useTranslation("responses");
  const navigate = useNavigate();

  // Get user's current subscription
  const getUserSubscription = useSuspenseQuery({
    queryKey: ['user-subscription', user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from(billingTables.subscriptions)
        .select(subscriptionWithTierSelect)
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching subscription:', error);
        throw error;
      }

      return data as unknown as Subscription | null;
    },
  });

  const getUserSubscriptions = useSuspenseQuery({
    queryKey: ['user-subscriptions', user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data: activeSubscriptionData, error: activeSubscriptionError } = await supabase
        .from(billingTables.subscriptions)
        .select(subscriptionWithTierSelect)
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (activeSubscriptionError && activeSubscriptionError.code !== 'PGRST116') {
        console.error('Error fetching subscription:', activeSubscriptionError);
        throw activeSubscriptionError;
      }

      const activeSubscription = activeSubscriptionData as unknown as Subscription | null;

      const { data: inactiveSubscriptions, error: inactiveSubscriptionsError } = await supabase
        .from(billingTables.subscriptions)
        .select(subscriptionWithTierSelect)
        .eq('user_id', user.id)
        .eq('status', 'inactive');

      if (inactiveSubscriptionsError && inactiveSubscriptionsError.code !== 'PGRST116') {
        console.error('Error fetching subscription:', inactiveSubscriptionsError);
        throw inactiveSubscriptionsError;
      }

      const { data: userExtraProducts, error: userExtraProductsError } = await supabase
        .from('users_with_extra_products')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (userExtraProductsError && userExtraProductsError.code !== 'PGRST116') {
        console.error('Error fetching subscription:', userExtraProductsError);
      }

      const { count: pendingServicesCount, error: pendingServicesCountError } = await supabase.from("services").select("*", { count: 'exact', head: true }).eq("user_id", user?.id);

      if (pendingServicesCountError && pendingServicesCountError.code !== 'PGRST116') {
        console.error('Error pending services data:', pendingServicesCountError);
      }

      const extraProductsCount = userExtraProducts?.extra_products_count || 0;
      const usedServices = pendingServicesCount ?? 0;
      const totalServiceSlots = activeSubscription
        ? (activeSubscription.services_allowed ?? 0) + extraProductsCount
        : 0;

      return {
        activeSubscription,
        inactiveSubscriptions,
        extraProductsCount,
        usedServices,
        totalServiceSlots,
        // Same rule as the server: an extra slot can be bought once every
        // slot (plan + earlier extras) is in use.
        isEligibleForExtraProduct: !!activeSubscription && usedServices >= totalServiceSlots,
      } as unknown as {
        activeSubscription: Subscription;
        inactiveSubscriptions: Subscription[];
        extraProductsCount: number;
        usedServices: number;
        totalServiceSlots: number;
        isEligibleForExtraProduct: boolean;
      };
    },
  });


  // Check if user can post more services
  const { data: canPostService } = useQuery({
    queryKey: ['can-post-service', user?.id],
    queryFn: async () => {
      const subscription = getUserSubscription.data;
      if (!subscription || !user) return {
        user: false,
        subscription: false,
        canPost: false
      };

      // Get actual count of user's services
      const { data: userServices, error } = await supabase
        .from('services')
        .select('id, status')
        .eq('user_id', user.id);

      const pendingServices = userServices.filter((s) => s.status === "pending-approval")

      if (error) {
        console.error('Error checking user services for quota:', error);
        return {
          user: true,
          subscription: true,
          canPost: false
        };
      }

      const { data: userExtraProducts, error: extraProductsError } = await supabase.from("users_with_extra_products").select("*").eq("user_id", user.id).maybeSingle();

      if (extraProductsError) {
        console.error('Error checking user extra products for quota:', extraProductsError);
      }

      const currentServiceCount = userServices?.length || 0;

      const canPost = currentServiceCount < (subscription.services_allowed + (userExtraProducts?.extra_products_count || 0));

      return {
        user: true,
        subscription: true,
        canPost,
        allServicesPending: pendingServices.length > 0 && pendingServices.length === userServices.length
      };
    }
  })

  const deactivateSubscription = useMutation({
    mutationKey: ['deactivate-subscription'],
    mutationFn: cancelSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-subscription', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['user-subscriptions', user?.id] });
      toast.success(t("subscription_deactivation_success") || 'تم انهاء الاشتراك بنجاح!.');
    },
    onError(error: unknown) {
      console.error('Error deactivating subscription:', error);
      if (error instanceof EdgeFunctionError && error.code !== 'server_error') {
        toast.error(edgeErrorMessage(error.code));
      } else {
        toast.error(t("subscription_deactivation_error"));
      }
    },
  })

  return {
    getUserSubscription,
    getUserSubscriptions,
    //createPaymentTransaction,
    //completePayment,
    canPostService,
    hasSubscription: getUserSubscription.data?.status === 'active' || getUserSubscription.data,
    //isCreatingTransaction: createPaymentTransaction.isPending,
    //isCompletingPayment: completePayment.isPending,
    deactivateSubscription,
    deactivatingSubscription: deactivateSubscription.isPending,
    deactivatingSubscriptionError: deactivateSubscription.error,
    deactivateSubscriptionSuccess: deactivateSubscription.isSuccess,
  };
};
