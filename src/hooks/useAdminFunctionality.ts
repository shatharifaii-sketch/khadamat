import { supabase } from "@/integrations/supabase/client";
import { billingFunction, billingTables } from "@/lib/billing";
import { EdgeFunctionError, invokeEdge } from "@/lib/edgeFunctions";
import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQueries,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { User } from "@/components/Admin/ui/UserForm";
import { Json, Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { ServiceLink } from "@/components/PostService/ServiceLinks";
import { useEmail } from "./useEmail";
import { useTranslation } from "react-i18next";
import { useMemo } from "react";
import { errorMessages } from "@/types/analytics";
import { validateAdminUserForm } from "@/utils/formValidation";
import { toSearchTerm } from "@/utils/utils";


export interface Service {
  id: string;
  title: string;
  category: string;
  description: string;
  status: string;
  price_range: string;
  location: string;
  phone: string;
  email: string;
  experience?: string;
  views: number;
  created_at: string;
  updated_at: string;
  user_id: string;
  is_online?: boolean;
  links: [] | ServiceLink[] | Json;
  whatsapp_number?:
    | {
        countryCode: string;
        number: string;
      }
    | string;
  publisher: {
    full_name: string;
  };
  service_media: {
    id: string;
    name: string;
    url: string;
    thumbnail?: string;
    thumbnail_url?: string;
    type?: "image" | "video";
  }[];
  with_appointments: boolean;
}




export const PAGE_SIZE = 10;

async function deleteServiceMedia(
  serviceId: string,
  mediaData?: {
    url: string;
    type: string;
    thumbnail_url?: string;
  }[],
) {
  const { error } = await supabase
    .from("service_media")
    .delete()
    .eq("service_id", serviceId);

  if (error) return { success: false, error };

  const imagesToDelete =
    mediaData
      ?.filter((media) => media.type === "image")
      .map((media) => media.url) ?? [];
  const videosToDelete =
    mediaData
      ?.filter((media) => media.type === "video")
      .map((video) => video.url) ?? [];
  const thumbnailsToDelete =
    mediaData
      ?.filter((media) => media.thumbnail_url)
      ?.map((media) => media.thumbnail_url) ?? [];

  if (imagesToDelete.length > 0) {
    const { error: storageError } = await supabase.storage
      .from("service-images")
      .remove(imagesToDelete ?? []);

    if (storageError) return { success: false, error: storageError };
  }

  if (videosToDelete.length > 0) {
    const { error: videoStorageError } = await supabase.storage
      .from("service-videos")
      .remove(videosToDelete ?? []);

    if (videoStorageError) return { success: false, error: videoStorageError };
  }

  if (thumbnailsToDelete.length > 0) {
    const { error: thumbnailStorageError } = await supabase.storage
      .from("service-thumbnails")
      .remove(thumbnailsToDelete ?? []);

    if (thumbnailStorageError)
      return { success: false, error: thumbnailStorageError };
  }

  return { success: true };
}

export const useIsAdmin = () => {
  const { user } = useAuth();

  const { data, error, isLoading } = useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase.rpc("is_admin", { uid: user?.id });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  if (error) throw error;

  return {
    isAdmin: data ?? false,
    isLoading,
  };
};

export const useAdminData = () => {
  const { isAdmin, isLoading } = useIsAdmin();

  const [profilesQuery, servicesQuery, pendingServicesQuery, couponsQuery] =
    useSuspenseQueries({
      queries: [
        //Users query
        {
          queryKey: ["profiles"],
          queryFn: async () => {
            const query = supabase.from("profiles_with_email");

            if (!isAdmin && !isLoading) return null;

            const {
              data,
              count: usersCount,
              error: numQueryError,
            } = await query.select("id, created_at", { count: "exact" });

            if (numQueryError) throw numQueryError;

            return {
              data,
              usersCount,
            };
          },
        },

        // Published services
        {
          queryKey: ["services"],
          queryFn: async () => {
            const query = supabase
              .from("services")
              .select("id, user_id", { count: "exact" });

            if (!isAdmin && !isLoading) return null;

            const {
              data,
              count: servicesCount,
              error: numQueryError,
            } = await query;

            if (numQueryError) throw numQueryError;

            const { count: pubServicesCount, error: pubNumQueryError } =
              await query.eq("status", "published");

            if (pubNumQueryError) throw pubNumQueryError;

            return {
              data,
              servicesCount,
              pubServicesCount,
            };
          },
        },

        //Pending services query
        {
          queryKey: ["pending-services"],
          queryFn: async () => {
            const query = supabase.from("services");

            if (!isAdmin && !isLoading) return null;

            const { count: pendServicesCount, error: numQueryError } =
              await query
                .select("id", { count: "exact", head: true })
                .eq("status", "pending-approval");

            if (numQueryError) throw numQueryError;

            return pendServicesCount;
          },
        },

        //Coupons query
        {
          queryKey: ["coupons"],
          queryFn: async () => {
            const query = supabase.from("coupons");

            if (!isAdmin && !isLoading) return null;

            const { count: couponsCount, error: numQueryError } =
              await query.select("id", { count: "exact", head: true });

            if (numQueryError) throw numQueryError;

            return couponsCount;
          },
        },
      ],
    });

  const uniqueServiceProviders = servicesQuery.data.data
    .map((service) => service.user_id)
    .filter((value, index, self) => self.indexOf(value) === index).length;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todaySignups = profilesQuery.data.data.filter(
    (user) => new Date(user.created_at) >= todayStart,
  ).length;

  const stats = {
    totalUsers: profilesQuery.data.usersCount,
    serviceProviders: uniqueServiceProviders,
    totalServices: servicesQuery.data.servicesCount,
    publishedServices: servicesQuery.data.pubServicesCount,
    todaySignups: todaySignups,
    couponsCount: couponsQuery.data,
    pendingServicesCount: pendingServicesQuery.data,
  };

  return {
    stats,
  };
};

/**
 * Admin tables use page/offset pagination: `.range()` + an exact count in the
 * same request. The old keyset version ordered by created_at but paged on
 * *_index, which only works while both happen to agree, and it can't sort by
 * name or jump to page N. Admin lists are small, so offsets are cheap here.
 */
export type AdminSort =
  | "date-desc"
  | "date-asc"
  | "name-asc"
  | "name-desc"
  | "views-desc"
  | "code-asc";

type AdminListParams = {
  page: number;
  sort?: AdminSort;
  search?: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applySort<Q extends { order: (...args: any[]) => Q }>(
  query: Q,
  sort: AdminSort | undefined,
  nameColumn: string,
): Q {
  let q = query;
  switch (sort) {
    case "date-asc":
      q = q.order("created_at", { ascending: true });
      break;
    case "name-asc":
      q = q.order(nameColumn, { ascending: true, nullsFirst: false });
      break;
    case "name-desc":
      q = q.order(nameColumn, { ascending: false, nullsFirst: false });
      break;
    case "views-desc":
      q = q.order("views", { ascending: false });
      break;
    case "code-asc":
      q = q.order("code", { ascending: true });
      break;
    case "date-desc":
    default:
      q = q.order("created_at", { ascending: false });
  }
  // Tie-breaker so rows with equal values never swap between pages
  return q.order("id", { ascending: true });
}

const pageRange = (page: number) => {
  const from = (Math.max(1, page) - 1) * PAGE_SIZE;
  return [from, from + PAGE_SIZE - 1] as const;
};

export const useUsers = ({ page, sort, search }: AdminListParams) => {
  const term = toSearchTerm(search ?? "");

  const { data: usersData } = useSuspenseQuery({
    queryKey: ["admin-users-data", page, sort, term],
    queryFn: async () => {
      let listQuery = supabase
        .from("profiles_with_email")
        .select("*", { count: "exact" });

      if (term) {
        listQuery = listQuery.or(
          `full_name.ilike.*${term}*,email.ilike.*${term}*,phone.ilike.*${term}*`,
        );
      }

      listQuery = applySort(listQuery, sort, "full_name");
      const [from, to] = pageRange(page);
      const { data, error, count } = await listQuery.range(from, to);

      if (error) throw error;
      return { rows: data ?? [], total: count ?? 0 };
    },
  });

  const {
    data: { roles },
  } = useSuspenseQuery({
    queryKey: ["user-roles"],
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const {
        data: { data, error },
      } = await supabase.functions.invoke("get-roles");

      if (error) throw error;

      return data;
    },
  });

  const adminSet = useMemo(
    () =>
      new Set(roles.filter((r) => r.role === "admin").map((r) => r.user_id)),
    [roles],
  );

  const usersList = useMemo(
    () =>
      usersData.rows.map((profile) => ({
        ...profile,
        is_admin: adminSet.has(profile.id),
      })),
    [usersData.rows, adminSet],
  );

  return { usersList, totalCount: usersData.total };
};

const SERVICE_SELECT = `
  *,
  publisher:fk_services_user_id (
    full_name
  ),
  service_media (
    id,
    name,
    url,
    thumbnail_url,
    type
  )
`;

const useAdminServiceList = (
  status: "published" | "pending-approval",
  { page, sort, search }: AdminListParams,
) => {
  const term = toSearchTerm(search ?? "");

  const { data } = useSuspenseQuery({
    queryKey: [
      status === "published"
        ? "admin-services-data"
        : "admin-pending-services-data",
      page,
      sort,
      term,
    ],
    queryFn: async () => {
      let listQuery = supabase
        .from("services")
        .select(SERVICE_SELECT, { count: "exact" })
        .eq("status", status);

      if (term) listQuery = listQuery.ilike("title", `%${term}%`);

      listQuery = applySort(listQuery, sort, "title");
      const [from, to] = pageRange(page);
      const { data, error, count } = await listQuery.range(from, to);

      if (error) throw error;
      return { rows: data ?? [], total: count ?? 0 };
    },
  });

  return data;
};

export const useServices = (params: AdminListParams) => {
  const { rows, total } = useAdminServiceList("published", params);
  return { servicesList: rows, totalCount: total };
};

export const usePendingServices = (params: AdminListParams) => {
  const { rows, total } = useAdminServiceList("pending-approval", params);
  return { pendingServicesList: rows, totalCount: total };
};

export const useCoupons = ({ page, sort, search }: AdminListParams) => {
  const term = toSearchTerm(search ?? "");

  const { data } = useSuspenseQuery({
    queryKey: ["admin-coupons-data", page, sort, term],
    queryFn: async () => {
      let listQuery = supabase.from("coupons").select("*", { count: "exact" });

      if (term) listQuery = listQuery.ilike("code", `%${term}%`);

      listQuery = applySort(listQuery, sort, "code");
      const [from, to] = pageRange(page);
      const { data, error, count } = await listQuery.range(from, to);

      if (error) throw error;
      return { rows: data ?? [], total: count ?? 0 };
    },
  });

  return { couponsList: data.rows, totalCount: data.total };
};

export const useAdminFunctionality = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation("responses");
  const { sendPasswordUpdateEmail } = useEmail();

  const { isAdmin: admin, isLoading: adminLoading} = useIsAdmin();

  const createUser = useMutation({
    mutationFn: async (formData: Partial<User>) => {
      // Implement user creation logic here
      if (!admin && !adminLoading) {
        throw new Error("Only admins can create users");
      }

      const res = validateAdminUserForm(formData);

      if (!res.isValid) {
        toast.error(t(res.message));
        throw new Error(res.message);
      }


      // Admin rights are checked on the server from the login session.
      const { data, error: errorCode } = await invokeEdge<{ user: { id: string } }>(
        "admin-create-user",
        {
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
          full_name: formData.full_name,
          admin: formData.is_admin,
          verify_email: formData.verify_email,
          verify_phone: formData.verify_phone,
        },
      );

      if (errorCode) {
        console.error("Error creating user:", errorCode);
        toast.error(t(errorMessages[errorCode] ?? errorCode, { defaultValue: t("user_creation_error") }));
        throw new EdgeFunctionError(errorCode);
      }

      const user = data?.user;
      if (!user) throw new EdgeFunctionError("user_creation_error");

      if (
        formData.verify_email &&
        formData.email &&
        formData.email.length > 0
      ) {
        await sendPasswordUpdateEmail.mutateAsync({ email: formData.email! });
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          phone: formData.phone,
          location: formData.location,
          bio: formData.bio ?? "",
          experience_years: formData.experience_years ?? 0,
          is_service_provider: formData.is_service_provider ?? false,
          profile_image_url: "",
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      return;
    },
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-users-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
        ...(variables.is_admin !== undefined
          ? [
              queryClient.invalidateQueries({
                queryKey: ["user-roles"],
              }),
            ]
          : []),
      ]);
    },
  });

  const deleteUser = useMutation({
    mutationFn: async (id: string) => {
      if (!admin) {
        throw new Error("Only admins can delete users");
      }

      const { error: errorCode } = await invokeEdge("admin-delete-user", { id });

      if (errorCode) {
        toast.error(t(errorMessages[errorCode] ?? errorCode, { defaultValue: t("error_deleting_user") }));
        throw new EdgeFunctionError(errorCode);
      }

      return;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-users-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
      ]);
    },
  });

  const updateUser = useMutation({
    mutationFn: async (formData: Partial<User>) => {
      if (!admin) {
        throw new Error("Only admins can update users");
      }

      const res = formData.password
        ? validateAdminUserForm(formData)
        : {
            isValid: true,
            message: "",
          };


      if (!res.isValid) {
        toast.error(t(res.message));
        throw new Error(res.message);
      }

      if (
        formData.email ||
        formData.password ||
        formData.phone ||
        formData.is_admin !== undefined
      ) {
        const { error: errorCode } = await invokeEdge("admin-update-user", {
          id: formData.id,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
          admin: formData.is_admin,
          full_name: formData.full_name,
          verify_email: formData.verify_email,
          verify_phone: formData.verify_phone,
        });

        if (errorCode) {
          toast.error(t(errorMessages[errorCode] ?? errorCode, { defaultValue: t("error_updating_user") }));
          throw new EdgeFunctionError(errorCode);
        }

        if (formData.email && formData.password && formData.verify_email) {
          await sendPasswordUpdateEmail.mutateAsync({ email: formData.email });
        }
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          phone: formData.phone,
          location: formData.location,
          bio: formData.bio,
          is_service_provider: formData.is_service_provider,
          experience_years: formData.experience_years,
        })
        .eq("id", formData.id)
        .select("id")
        .maybeSingle();

      if (error) throw error;

      return;
    },
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-users-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
        ...(variables.is_admin !== undefined
          ? [
              queryClient.invalidateQueries({
                queryKey: ["user-roles"],
              }),
            ]
          : []),
      ]);
    },
    onError: () => {},
  });

  const deleteService = useMutation({
    mutationFn: async ({
      id,
      provider_id,
    }: {
      id: string;
      provider_id: string;
    }) => {
      if (!admin) {
        throw new Error("Only admins can delete users");
      }

      const { data: serviceMediaData, error: serviceMediaError } =
        await supabase
          .from("service_media")
          .select("url, type, thumbnail_url")
          .eq("service_id", id);

      if (serviceMediaError) throw serviceMediaError;

      const mediaData =
        serviceMediaData?.map((media) => {
          return {
            url: media.url,
            type: media.type,
            thumbnail_url: media.thumbnail_url,
          };
        }) ?? [];

      const { success, error: deleteMediaError } = await deleteServiceMedia(
        id,
        mediaData,
      );

      if (!deleteMediaError && !success) {
        throw new Error("error_deleting_service_media");
      }

      if (deleteMediaError) {
        console.error("Error deleting service media:", deleteMediaError);
        throw deleteMediaError;
      }

      const { error } = await supabase.from("services").delete().eq("id", id);

      if (error) throw error;

      const { data: servicesUsedData, error: servicesUsedError } =
        await supabase
          .rpc("get_services_used", { user_id: provider_id })
          .single();

      if (servicesUsedError) throw servicesUsedError;

      const curresntUsed = servicesUsedData ?? 0;

      const { error: subError } = await supabase
        .from(billingTables.subscriptions)
        .update({
          services_used: Math.max(curresntUsed - 1, 0),
        })
        .eq("user_id", provider_id);

      if (subError) throw subError;

      return;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-services-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-services-count"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
      ]);
    },
  });

  const createService = useMutation({
    mutationFn: async (formData: Partial<Service>) => {
      if (!admin) {
        throw new Error("Only admins can delete users");
      }

      const { data, error: serviceError } = await supabase
        .from("services")
        .insert({
          title: formData.title,
          category: formData.category,
          description: formData.description,
          price_range: formData.price_range,
          location: formData.location,
          phone: formData.phone,
          email: formData.email,
          experience: formData.experience,
          status: formData.status,
          user_id: formData.user_id,
          is_online: formData.is_online,
          links: formData.links as [],
          whatsapp_number: String(formData.whatsapp_number),
        })
        .select("*")
        .single();

      if (serviceError) throw serviceError;

      if (formData.service_media) {
        for (const image of formData.service_media) {
          const { error: imageError } = await supabase
            .from("service_media")
            .insert({
              service_id: data?.id,
              url: image.url,
              name: image.name,
              thumbnail_url: image.thumbnail_url,
              type: image.type,
            });

          if (imageError) throw imageError;
        }
      }

      return;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-services-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-services-count"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
      ]);
    },
  });

  const updateService = useMutation({
    mutationFn: async (formData: Partial<Service>) => {
      if (!admin) {
        throw new Error("Only admins can delete users");
      }

      const { data, error } = await supabase
        .from("services")
        .update({
          title: formData.title,
          category: formData.category,
          description: formData.description,
          price_range: formData.price_range,
          location: formData.location,
          phone: formData.phone,
          email: formData.email,
          experience: formData.experience,
          status: formData.status,
          is_online: formData.is_online,
          links: formData.links as [],
          whatsapp_number: String(formData.whatsapp_number),
        })
        .eq("id", formData.id)
        .select("*")
        .single();

      if (formData.service_media) {
        for (const image of formData.service_media) {
          const { error: imageError } = await supabase
            .from("service_media")
            .insert({
              service_id: data?.id,
              url: image.url,
              name: image.name,
              thumbnail_url: image.thumbnail_url,
            });

          if (imageError) throw imageError;
        }
      }

      if (error) throw error;

      return;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-services-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-services-count"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
      ]);
    },
  });

  const acceptServicePost = useMutation({
    mutationKey: ["accept-service-post"],
    mutationFn: async (serviceId: string) => {
      if (!admin) {
        throw new Error("Only admins can delete users");
      }
      const { error } = await supabase
        .from("services")
        .update({ status: "published" })
        .eq("id", serviceId);

      if (error) {
        console.error("Error accepting service post:", error);
        return { success: false, error: error.message };
      }

      return { success: true };
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-pending-services-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-pending-services-count"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
      ]);
      toast.success(t("service_approved"));
    },
    onError: (error: Error) => {
      console.error("Error updating service:", error);
      toast.error(error.message || t("service_update_error"));
    },
  });

  const createCoupon = useMutation({
    mutationKey: ["create-coupon"],
    mutationFn: async (formData: Partial<Tables<"coupons">>) => {
      if (!admin) {
        throw new Error("Only admins can delete users");
      }
      const { data: couponData, error: couponError } = await invokeEdge<{
        coupon: { id: string };
        promotionCode: { id: string };
      }>(billingFunction("create-coupons-with-stripe"), { formData });

      if (couponError || !couponData) {
        console.error("Error creating coupon:", couponError);
        throw new EdgeFunctionError(couponError ?? "server_error");
      }

      const { data, error } = await supabase
        .from("coupons")
        .insert({
          code: formData.code.trim().toUpperCase() || "",
          type: formData.type || "fixed",
          discount_amount: formData.discount_amount || 0,
          discount_percentage: formData.discount_percentage || null,
          usage_limit: formData.usage_limit || null,
          used_count: 0,
          description: formData.description || "",
          expires_at: formData.expires_at || null,
          stripe_coupon_id: couponData.coupon.id,
          stripe_promo_id: couponData.promotionCode.id,
        })
        .select()
        .single();

      if (error) {
        console.error("Error creating coupon:", error);
        throw error;
      }

      return data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-coupons-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
      ]);
    },
    onError: (error) => {
      console.error("Mutation error:", error);
    },
  });

  const deleteCoupon = useMutation({
    mutationFn: async (couponId: string) => {
      if (!admin) {
        throw new Error("Only admins can delete users");
      }
      const { error } = await supabase
        .from("coupons")
        .delete()
        .eq("id", couponId);

      if (error) {
        console.error("Error deleting coupon:", error);
        throw error;
      }

      return { success: true };
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-coupons-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-data"],
        }),
      ]);
    },
    onError: (error) => {
      console.error("Mutation error:", error);
    },
  });

  const {
    data: serviceProviders,
    isLoading: loadingServiceProviders,
    isError: errorLoadingServiceProviders,
  } = useQuery({
    queryKey: ["service-providers"],
    queryFn: async () => {
      if (!admin) {
        throw new Error("Only admins can delete users");
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, profile_image_url")
        .eq("is_service_provider", true);

      if (error) {
        console.error("Error loading service providers");
        toast.error("error_service_providers");
        return [];
      }

      return data;
    },
  });

  return {
    deleteUser,
    updateUser,
    deleteService,
    updateService,
    createService,
    createUser,
    createUserSuccess: createUser.isSuccess,
    updateServiceSuccess: updateService.isSuccess,
    createServiceSuccess: createService.isSuccess,
    deleteUserSuccess: deleteUser.isSuccess,
    updateUserSuccess: updateUser.isSuccess,
    deleteServiceSuccess: deleteService.isSuccess,
    deleteCoupon,
    createCoupon,
    createCouponSuccess: createCoupon.isSuccess,
    acceptServicePost,
    serviceProviders,
    loadingServiceProviders,
    errorLoadingServiceProviders,
  };
};
