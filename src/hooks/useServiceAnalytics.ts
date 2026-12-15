import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ServiceAnalyticsData {
  totalViews: number;
  totalContacts: number;
  totalEmailClicks: number;
  totalPhoneClicks: number;
  recentViews: Array<{
    created_at: string;
    user_id?: string;
  }>;
}

type AnalyticsType = {
    service_id: string;
    action_type: string;
    created_at: string;
    service: {
        title: string;
        category: string;
    };
}

export const useServiceAnalytics = (serviceId: string) => {
  return useQuery({
    queryKey: ['service-analytics', serviceId],
    queryFn: async (): Promise<ServiceAnalyticsData> => {
      const { data, error } = await supabase
        .from('service_analytics')
        .select('action_type, created_at, user_id')
        .eq('service_id', serviceId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const analytics = data || [];
      
      const totalViews = analytics.filter(item => item.action_type === 'view').length;
      const totalEmailClicks = analytics.filter(item => item.action_type === 'email_click').length;
      const totalPhoneClicks = analytics.filter(item => item.action_type === 'phone_click').length;
      const totalContactClicks = analytics.filter(item => item.action_type === 'contact_click').length;
      const totalContacts = totalEmailClicks + totalPhoneClicks + totalContactClicks;
      
      const recentViews = analytics
        .filter(item => item.action_type === 'view')
        .slice(0, 10)
        .map(item => ({
          created_at: item.created_at,
          user_id: item.user_id
        }));
      
      return {
        totalViews,
        totalContacts,
        totalEmailClicks,
        totalPhoneClicks,
        recentViews
      };
    },
    enabled: !!serviceId
  });
};

