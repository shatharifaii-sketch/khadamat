import { useState } from 'react';
import { useQuery, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { billingTables } from '@/lib/billing';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { PublicService } from './usePublicServices';
import { useParams } from 'react-router-dom';
import { useImageUpload } from './useImageUpload';
import { ServiceFormData } from '@/types/service';
import { ServiceLink } from '@/components/PostService/ServiceLinks';
import { useTranslation } from 'react-i18next';
import { AvailabilityType } from '@/contexts/ReservationsContext';
import { Json } from '@/integrations/supabase/types';

export interface Service {
  id?: string;
  title: string;
  category: string;
  description: string;
  price_range: string;
  location: string;
  phone: string;
  email: string;
  experience?: string;
  status?: string;
  user_id?: string;
  is_online?: boolean;
  links?: [];
  whatsapp_number?: string;
  with_appointments: boolean;
}

export interface ServiceImageProps {
  id: string;
  service_id: string;
  url: string;
  name: string;
  thumbnail_url?: string;
  type?: string;
  display_order?: number | null;
}

async function setAvailability({ availability, serviceId, userId }: { availability: AvailabilityType[], serviceId: string, userId: string }): Promise<{ success: boolean, errors: string[] }> {
  if (!availability || availability.length == 0) return;
  let errors: string[];

  for (const av of availability) {
    const { error } = await supabase.from("calendar_provider_availability").insert({
      to_time: av.toTime,
      from_time: av.fromTime,
      day_of_week: av.dayOfWeek,
      provider_id: userId,
      service_id: serviceId
    });

    if (error) {
      const errorMessage = `data of ${av.dayOfWeek} faced an error`
      console.error(errorMessage, error);
      
      errors.push(errorMessage);

      throw {
        success: false,
        errors
      }
    }
  }

  return {
    success: true,
    errors
  }
}

async function handleSaveService({
  serviceId,
  userId,
  isSaved
}: { serviceId: string, userId: string, isSaved: boolean }): Promise<{ success: boolean, error: string, serviceId?: string }> {
  if (!serviceId || !userId) {
    return {
      success: false,
      error: "more_data_required"
    };
  }

  const { data, error } = await supabase.from("saved_services").select("id").eq("service_id", serviceId).eq("user_id", userId);

  if (error) {
    return {
      success: false,
      error: error.message
    }
  }

  const query = supabase.from("saved_services")

  if (data.length > 0) {
    const { error } = await query.delete().eq("service_id", serviceId).eq("user_id", userId);

    if (error) {
      console.error('Error unsaving service:', error);
      return {
        success: false,
        error: "error_unsaving_service",
        serviceId: undefined
      }
    }
  } else {
    const { error } = await query.insert({ service_id: serviceId, user_id: userId });

    if (error) {
      console.error('Error saving service:', error);
      return {
        success: false,
        error: "error_saving_service",
        serviceId: undefined
      }
    }
  }

  return {
    success: true,
    error: "",
    serviceId: serviceId
  }
}

export const useServices = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { t } = useTranslation("responses");

  const saveImages = async ({serviceId, images}: {serviceId: string, images: ServiceFormData['media']}) => {
    console.log('saving service images: ', images);
      if (!user || images.length === 0 || !serviceId) {
        console.error('No user or images found when trying to upload service images');

        return
      }

      for (const image of images) {
        const { data, error } = await supabase
          .from('service_media')
          .insert({
            service_id: serviceId,
            url: image.url,
            name: image.name,
            thumbnail_url: image.thumbnail,
            type: image.type
          })
          .single();

        if (error) {
          console.error('Error uploading service image:', error);
          return;
        }
      }

      toast.success(t("service_images_uploaded") || 'تم تحميل صور الخدمة بنجاح!');
      return true;
  }

  const createService = useMutation({
    mutationFn: async (serviceData: Service) => {
      if (!user) {
        console.error('No user found when trying to create service');
        throw new Error(t("unauthorized") || 'يجب تسجيل الدخول أولاً');
      }
      
      const { data: subscription, error: subError } = await supabase
        .from(billingTables.subscriptions)
        .select('services_allowed, services_used')
        .eq('user_id', user?.id)
        .eq('status', 'active')
        .single();

      if (subError) {
        console.error('Error checking subscription:', subError);
        throw new Error(t("subscription_check_error") || ('خطأ في التحقق من الاشتراك: ' + subError.message));
      }

      // For new subscription model: Check actual service count vs allowed
      const { data: userServices, error: servicesError } = await supabase
        .from('services')
        .select('id')
        .eq('user_id', user.id);
        
      if (servicesError) {
        console.error('Error checking user services:', servicesError);
        throw new Error(t("service_check_error") || ('خطأ في التحقق من الخدمات: ' + servicesError.message));
      }

      const { data: userExtraProducts, error: extraProductsError } = await supabase.from("users_with_extra_products").select("*").eq("user_id", user.id).maybeSingle();

      if (extraProductsError) {
        console.error('Error checking user extra products for quota:', extraProductsError);
      }
      
      const currentServiceCount = userServices?.length || 0;
      
      // If no subscription exists or user already has services equal to or more than allowed
      if (!subscription || currentServiceCount >= (subscription.services_allowed + (userExtraProducts?.extra_products_count || 0))) {
        const message = subscription ? t("no_more_services_available") : t("no_active_subscription");
        throw new Error(message);
      }
      
      const { data: existingProfile, error: profileCheckError } = await supabase
        .from('profiles')
        .select('id, is_service_provider')
        .eq('id', user.id)
        .maybeSingle();
      
      if (profileCheckError) {
        console.error('Error checking profile:', profileCheckError);
        throw new Error(t("profile_check_error") || ('خطأ في التحقق من الملف الشخصي: ' + profileCheckError.message));
      }

      if (!existingProfile) {
        // Profile doesn't exist, create it as a service provider
        console.log('Creating profile for user:', user.id);
        const { error: profileCreateError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
            is_service_provider: true
          });
        
        if (profileCreateError) {
          console.error('Error creating profile:', profileCreateError);
          throw new Error(t("profile_create_error") || ('فشل في إنشاء الملف الشخصي: ' + profileCreateError.message));
        }
      } else if (!existingProfile.is_service_provider) {
        // Profile exists but is not marked as service provider, update it
        console.log('Updating profile to mark as service provider:', user.id);
        const { error: profileUpdateError } = await supabase
          .from('profiles')
          .update({ is_service_provider: true })
          .eq('id', user.id);
        
        if (profileUpdateError) {
          console.error('Error updating profile:', profileUpdateError);
          throw new Error(t("profile_update_error") || ('فشل في تحديث الملف الشخصي: ' + profileUpdateError.message));
        }
      }

      const { data, error } = await supabase
        .from('services')
        .insert({
          ...serviceData,
          user_id: user.id,
          status: 'pending-approval'
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating service:', error);
        throw new Error(t("service_create_error") || ('فشل في إنشاء الخدمة: ' + error.message));
      }
      
      // Update services_used count to reflect actual service count
      console.log('Updating services_used count...');
      const { error: updateError } = await supabase
        .from(billingTables.subscriptions)
        .update({ 
          services_used: currentServiceCount + 1,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('status', 'active');

      if (updateError) {
        console.error('Error updating services_used:', updateError);
        // Don't throw error here as service was created successfully
        console.warn('Service created but quota count update failed');
      }
      
      console.log('Service created successfully:', data);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      queryClient.invalidateQueries({ queryKey: ['user-services'] });
      queryClient.invalidateQueries({ queryKey: ['public-services'] });
      queryClient.invalidateQueries({ queryKey: ['user-subscription'] });
      queryClient.invalidateQueries({ queryKey: ['home-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-data'] });
      queryClient.invalidateQueries({ queryKey: ['service-images'] });
      toast.success(t("service_created") || 'تم نشر الخدمة بنجاح!');
    },
    onError: (error: Error) => {
      console.error('Error creating service:', error);
      toast.error(error.message || 'حدث خطأ في نشر الخدمة');
    }
  });

  const updateService = useMutation({
    mutationFn: async (serviceData: Service & { id: string }) => {
      if (!user) {
        console.error('No user found when trying to update service');
        throw new Error(t("unauthorized") || 'يجب تسجيل الدخول أولاً');
      }
      
      console.log('Updating service:', serviceData.id);
      console.log('Service data:', serviceData);
      
      const { data, error } = await supabase
        .from('services')
        .update({
          title: serviceData.title,
          category: serviceData.category,
          description: serviceData.description,
          price_range: serviceData.price_range,
          location: serviceData.location,
          phone: serviceData.phone,
          email: serviceData.email,
          experience: serviceData.experience,
          updated_at: new Date().toISOString(),
          status: 'pending-approval',
          with_appointments: serviceData.with_appointments,
          links: serviceData.links
        })
        .eq('id', serviceData.id)
        .eq('user_id', user.id) // Ensure user can only update their own services
        .select()
        .single();

      if (error) {
        console.error('Error updating service:', error);
        throw new Error(t("service_update_error") || ('فشل في تحديث الخدمة: ' + error.message));
      }
      
      console.log('Service updated successfully:', data);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      queryClient.invalidateQueries({ queryKey: ['user-services'] });
      queryClient.invalidateQueries({ queryKey: ['public-services'] });
      queryClient.invalidateQueries({ queryKey: ['admin-data'] });
      toast.success(t("service_update_successful") || 'تم تحديث الخدمة بنجاح!', { 
        description: t("service_pending_approval") || 'انتظر الموافقة من الإدارة.', 
      });
    },
    onError: (error: Error) => {
      console.error('Error updating service:', error);
      toast.error(error.message || 'حدث خطأ في تحديث الخدمة');
    }
  });

  const getUserServices = useQuery({
    queryKey: ['user-services', user?.id],
    queryFn: async () => {

      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching user services:', error);
        throw error;
      }
      
      return data || [];
    },
    enabled: !!user?.id
  });

  const {
    mutate: setProviderAvailability,
    isPending,
    isError
  } = useMutation({
    mutationKey: ["set-availability"],
    mutationFn: setAvailability,
    onSuccess: ({ success, errors }) => {
      if (errors.length > 0) {
        toast.error(t("error_setting_availability"));
        return;
      }

      toast.success(t("availability_set"));
    },
    onError: (error) => {
      console.log(error);
    }
  });

  const {
    mutate: saveService,
    isPending: isSavingService,
    isError: isSavingServiceError,
    isSuccess: isSavingServiceSuccess
  } = useMutation({
    mutationKey: ["save-service"],
    mutationFn: handleSaveService,
    onSuccess: ({ success, error, serviceId }) => {
      if (error) {
        toast.error(t(error))
        return;
      }

      queryClient.invalidateQueries({ queryKey: ['saved-services', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['is-service-saved', serviceId, user?.id] });
    }
  })

  const {
    data: popularServices,
    isLoading: isPopularServicesLoading,
    isError: isPopularServicesError
  } = useSuspenseQuery({
    queryKey: ['popular-services'],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select(
          `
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
          `,
      ).eq("status", "published").order("views", { ascending: false }).limit(10)

      if (error) {
        console.error('Error fetching popular services:', error);
        throw error;
      }

      return data as PublicService[];
    }
  })

  return {
    createService,
    updateService,
    getUserServices,
    saveImages,
    isCreating: createService.isPending,
    isUpdating: updateService.isPending,
    setProviderAvailability,
    isError,
    saveService,
    isSavingService,
    isSavingServiceError,
    isSavingServiceSuccess,
    popularServices,
    isPopularServicesLoading,
    isPopularServicesError
  };
};

export const useCategoryServices = (category: string, serviceId: string) => {
  const { data: services } = useSuspenseQuery({
    queryKey: ['category-services', category],
    queryFn: async () => {
      const { data, error } = await supabase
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
      .eq('category', category)
      .neq('id', serviceId)
      .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  return services as PublicService[];
}

export const useServiceImages = (serviceId: string) => {
  const { data: images } = useSuspenseQuery({
    queryKey: ['service-media', serviceId],
    queryFn: async () => {
      if (!serviceId) {
        console.log('No service id found when trying to fetch service images');

        return []
      }

      const { data: images, error } = await supabase
      .from('service_media')
      .select('*')
      .eq('service_id', serviceId);

      if (error) {
        console.error('Error fetching service images:', error);
        throw error;
      }

      return images as ServiceImageProps[];
    },
  })

  return images;
}