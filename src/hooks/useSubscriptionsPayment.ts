import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { billingRelations, billingTables } from '@/lib/billing';
import { useSuspenseQuery } from "@tanstack/react-query"

export interface SubscriptionTransaction {
    id: string;
    currency: string;
    payment_date: string;
    coupon_used: boolean;
    payment_status: string;
    invoice_url: string;
    billing_reason: string;
    coupon?: {
        code: string;
        type: string;
    } | null;
    subscription?: {
        tier: {
            title: string;
        },
        billing_cycle: string | null;
        started_at: string;
        expires_at: string;
        services_allowed: number;
        services_used: number;
    },
    amount: number;
}

export const useSubscriptionsPayment = () => {
    const { user } = useAuth();

    const getUserTransactions = useSuspenseQuery({
        queryKey: ['subscriptions-transactions'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from(billingTables.transactions)
                .select(`
                    *,
                    subscription: ${billingRelations.transactionSubscription} (
                        tier: ${billingRelations.subscriptionTier} (title),
                        billing_cycle,
                        started_at,
                        expires_at,
                        services_allowed,
                        services_used
                    ),
                    coupon: ${billingRelations.transactionCoupon} (
                        code,
                        type
                    )
                    `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            return data as SubscriptionTransaction[];
        }
    });
    
    return {
        paymentTransactions: getUserTransactions?.data || [],
    }
}