import type { PublicService } from "./usePublicServices";

import { useQuery, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { EdgeFunctionError, edgeErrorMessage, invokeEdge } from '@/lib/edgeFunctions';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

export interface UserProfile {
  id: string;
  full_name?: string;
  phone?: string;
  location?: string;
  bio?: string;
  experience_years?: number;
  profile_image_url?: string;
  is_service_provider?: boolean;
  created_at?: string;
}

export interface TopProviderType {
  id: string;
  full_name?: string;
  phone?: string;
  location?: string;
  profile_image_url?: string;
  is_service_provider?: boolean;
  services?: {
    id: string;
    title: string;
    category: string;
  }[];
}

export type SavedService = {
  id: string,
  user_id: string,
  service_id: string,
  service: {
    id: string,
    title: string,
    price_range: string,
    location: string,
    is_online: boolean,
    phone: string
  }
}

export const useProfile = () => {
  const { user } = useAuth();
  const { t } = useTranslation("responses");
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const getProfile = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      return data;
    },
    enabled: !!user
  });

  const {
    data: savedServices
  } = useQuery({
    queryKey: ['saved_services', user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from("saved_services")
        .select(`
            id,
            user_id,
            service_id,
            service:saved_services_service_id_fkey(
              id,
              title,
              price_range,
              location,
              phone,
              is_online
            )
          `)
        .eq("user_id", user?.id);
      
      if (error) throw error;

      return data as SavedService[];
    },
    enabled: !!user
  });

  const {
    mutate: removeSavedService,
    isPending: isRemovingService
  } = useMutation({
    mutationFn: async (id: string) => {
      if (!user || !id) {
        return { success: false, error: "invalid_request" };
      }

      const { error } = await supabase
        .from("saved_services")
        .delete()
        .eq("id", id);

      if (error) {
        return {
          success: false,
          error: "error_deleting"
        }
      }

      return {
        success: true,
        error: null
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['saved_services', user?.id]
      })
    }
  })

  const updateProfile = useMutation({
    mutationFn: async (profileData: Partial<UserProfile>) => {
      if (!user) throw new Error('User must be authenticated');

      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: profileData.full_name,
          bio: profileData.bio,
          location: profileData.location,
          experience_years: profileData.experience_years,
          phone: profileData.phone
        })
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;

      // const { data: updatePhoneData, error: updatePhoneError } = await supabase.auth.updateUser({
      //   phone: profileData.phone
      // });

      // if (updatePhoneError) throw updatePhoneError;

      // if (user.phone != profileData.phone) {
      //   return { ...data, updatingPhone: true }
      // }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success(t("profile_updated_successfully"));
    },
    onError: (error: unknown) => {
      console.error('Error updating profile:', error);
      toast.error(t("profile_update_failed"));
    }
  });

  const {
    mutateAsync: deleteProfile,
    isPending: isDeleting,
    isError: isDeleteError,
    error: deleteError
  } = useMutation({
    mutationKey: ['delete-profile'],
    mutationFn: async () => {
      if (!user) throw new Error('User must be authenticated');

      const { error } = await invokeEdge('delete-user-profile', { user_id: user.id });

      if (error) {
        throw new EdgeFunctionError(error);
      }

      await supabase.auth.signOut();

      return navigate('/', { replace: true });
    },
    onError: (error: unknown) => {
      console.error('Error deleting profile:', error);
      toast.error(t("profile_delete_failed"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success(t("profile_deleted_successfully"));
    }
  })

  const confirmEmail = useMutation({
    mutationFn: async ({ otp, email, user_id }: { otp: string; email: string; user_id: string; }) => {
      if (!user) throw new Error('User must be authenticated');

      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'email_change'
      });

      if (error) {
        toast.error(error.code === "otp_expired" ? t("otp_expired") : t("unknown_validation_error"));
        console.error('Error verifying OTP:', error);
        return { error };
      }

      toast.success('تم التحقق من البريد الألكتروني');

      const { error: confirmError } = await invokeEdge('confirm-new-email', { email, user_id });

      if (confirmError) {
        toast.error(edgeErrorMessage(confirmError === 'server_error' ? 'unknown_validation_error' : confirmError));
        console.error('Error confirming new email:', confirmError);
        return { error: confirmError };
      }

      return 'OTP verified successfully';
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      window.location.reload();
    },
    onError: (error: unknown) => {
      console.error('Error updating profile:', error);
      toast.error('حدث خطأ في تحديث الملف الشخصي');
    }
  });

  const changePassword = useMutation({
    mutationFn: async (password: string) => {
      if (!user) throw new Error('User must be authenticated');

      const { data, error } = await supabase.auth.updateUser({
        password
      });

      if (error) {
        console.error('Error changing password:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success(t("password_updated_successfully"));

      navigate('/', { replace: true });
    }
  });

  return {
    profile: getProfile.data,
    updateProfile,
    isLoading: getProfile.isLoading,
    isUpdating: updateProfile.isPending,
    confirmEmail,
    changePassword,
    deleteProfile,
    isDeleting,
    isDeleteError,
    deleteError,

    savedServices,
    removeSavedService,
    isRemoving: isRemovingService
  };
};

export const usePublisherProfile = (userId: string) => {
  const { data: getProfile } = useSuspenseQuery({
    queryKey: ['publisher-profile', userId],
    queryFn: async () => {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone, bio, location, experience_years, created_at, profile_image_url, is_service_provider')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      return profile as UserProfile;
    }
  });

  const { data: getServices } = useSuspenseQuery({
    queryKey: ['publisher-services', userId],
    queryFn: async () => {
      // Public page: published services only (drafts / pending stay private)
      const { data: services, error } = await supabase
        .from('services')
        .select(`
          *,
          publisher:fk_services_user_id (
            id,
            full_name,
            profile_image_url
          ),
          media:service_media (
            url,
            type,
            thumbnail_url,
            display_order
          )
        `)
        .eq('user_id', userId)
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return services as unknown as PublicService[];
    }
  })

  return { profile: getProfile, services: getServices };
}

export const useProviderProfiles = () => {
  const { user } = useAuth();

  const {
    data: providers,
    isLoading,
    isError
  } = useSuspenseQuery({
    queryKey: ['active-providers'],
    queryFn: async () => {
      const { data: topProviders, error: topProvidersError } = await supabase.rpc('get_top_provider_ids');

      if (topProvidersError) {
        console.error('Error fetching top providers:', topProvidersError);
        throw topProvidersError;
      }

      const providerIds = topProviders.map((p) => p.provider_id);

      const { data, error } = await supabase
        .from("profiles")
        .select(`
            id,
            full_name,
            profile_image_url,
            location,
            phone,
            is_service_provider,
            services (
              id,
              title,
              category
            )
          `)
          .eq("is_service_provider", true)
          .neq("id", user?.id)
          .in("id", providerIds);
      
      if (error) {
        console.error('Error fetching active providers:', error);
        throw error;
      }

      return data as TopProviderType[];
    }
  })

  return { providers, isLoading, isError };
}