import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Json } from "./useAnalyticsTracking";

export interface SearchAnalytic {
  id: string;
  search_query: string;
  category?: string;
  location?: string;
  results_count: number;
  created_at: string;
  user_id?: string;
}

export interface ServiceAnalytic {
  id: string;
  service_id: string;
  action_type: string;
  created_at: string;
  user_id?: string;
  service?: {
    title: string;
    category: string;
  };
}

export interface ConversationAnalytic {
  id: string;
  conversation_id: string;
  service_id: string;
  message_count: number;
  started_at: string;
  last_activity_at: string;
  status: string;
  service?: {
    title: string;
    category: string;
  };
}

export interface AnalyticsSummary {
  totalSearches: number;
  totalServiceViews: number;
  totalContacts: number;
  totalConversations: number;
  topSearchTerms: Array<{ query: string; count: number }>;
  topViewedServices: Array<{
    service_id: string;
    title: string;
    views: number;
  }>;
  topCategories: Array<{ category: string; searches: number; views: number }>;
}

type TopServiceType = {
  service_id: string;
  service: {
    title: string;
  };
};

type ServiceViewCountType = { service_id: string, title: string, views: number }

export const useAnalytics = () => {
  const { user } = useAuth();

  // Track search query
  const trackSearch = useMutation({
    mutationFn: async ({
      query,
      category,
      location,
      resultsCount,
    }: {
      query: string;
      category?: string;
      location?: string;
      resultsCount: number;
    }) => {
      const { error } = await supabase.from("search_analytics").insert({
        user_id: user?.id,
        search_query: query,
        category,
        location,
        results_count: resultsCount,
      });

      if (error) throw error;
    },
  });

  // Track service action
  const trackServiceAction = useMutation({
    mutationFn: async ({
      serviceId,
      actionType,
    }: {
      serviceId: string;
      actionType: string;
    }) => {
      const { error } = await supabase.from("service_analytics").insert({
        service_id: serviceId,
        user_id: user?.id,
        action_type: actionType,
      });

      if (error) throw error;
    },
  });

  // Track user activity
  const trackUserActivity = useMutation({
    mutationFn: async ({
      details,
    }: {
      activityType: string;
      details?: Json;
    }) => {
      if (!user) return;

      const { error } = await supabase.from("user_activity").insert({
        user_id: user.id,
        details,
      });

      if (error) throw error;
    },
  });

  return {
    trackSearch,
    trackServiceAction,
    trackUserActivity,
  };
};

