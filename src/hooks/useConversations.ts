import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

export interface BaseConversation {
    id: string;
    service_id: string;
    client_id: string;
    provider_id: string;
    status: 'active' | 'archived' | 'closed' | string;
    last_message_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface Conversation {
    id: string;
    service_id: string;
    client_id: string;
    provider_id: string;
    status: 'active' | 'archived' | 'closed';
    last_message_at: string | null;
    created_at: string;
    updated_at: string;
    provider: {
        id: string;
        full_name: string;
        profile_image_url: string;
    };
    client: {
        id: string;
        full_name: string;
        profile_image_url: string;
    };
    service: {
        id: string;
        title: string;
        description: string;
        price_range: string;
        location: string;
        phone: string;
        email: string;
        created_at: string;
        updated_at: string;
    };
}

export interface EnrichedConversation {
    id: string;
    service_id: string;
    client_id: string;
    provider_id: string;
    status: 'active' | 'archived' | 'closed';
    last_message_at: string | null;
    created_at: string;
    updated_at: string;
    provider: {
        id: string;
        full_name: string;
        profile_image_url: string;
    };
    client: {
        id: string;
        full_name: string;
        profile_image_url: string;
    };
    service: {
        id: string;
        title: string;
        description: string;
        price_range: string;
        location: string;
        phone: string;
        email: string;
        created_at: string;
        updated_at: string;
    };
    last_message: string;
    unread_messages_count: number;
    last_message_sender_id: string | null;
    last_message_sender_name: string | null;
}


const getConvoMessagesData = async (conversationId: string, userId: string) => {
    const { data: messages, error } = await supabase.from('messages').select(
        `
                    *,
                    sender:messages_sender_id_fkey1 (
                        id,
                        full_name
                    )
                `
    ).eq('conversation_id', conversationId);

    if (error) {
        console.error(error);
        throw error;
    }

    const lastMessage = messages[messages.length - 1];
    const unreadMessagesCount = messages.filter(m => !m.read_at && m.sender_id !== userId).length;

    return { lastMessage, unreadMessagesCount };
}

/**
 * Starting (or reopening) a conversation only needs a mutation. Kept separate
 * from useConversations so contact buttons on service cards don't load the
 * whole conversation list with a suspense query (which made the find-service
 * grid suspend when results changed).
 */
export const useStartConversation = () => {
    const { user } = useAuth();
    const { t } = useTranslation("responses");

    const startConversation = useMutation({
        mutationKey: ['start-conversation'],
        mutationFn: async ({ serviceId, providerId, providerName }: { serviceId: string; providerId: string; providerName: string }) => {
            if (!user) throw new Error('User not authenticated');

            const query = supabase
                .from('conversations')
                .select('id')
                .eq('client_id', user.id)
                .eq('provider_id', providerId);

            if (serviceId) {
                query.eq('service_id', serviceId);
            } else {
                query.is('service_id', null);
            }

            const { data: existingConvo, error: existingConvoError } =
                await query.maybeSingle();

            if (existingConvoError && existingConvoError.code !== 'PGRST116') {
                toast.error(t("conversation_start_error"));
                console.error(existingConvoError);

                throw existingConvoError;
            }

            if (existingConvo) {
                return {
                    id: existingConvo.id
                }
            }

            const { data, error } = await supabase.from('conversations')
                .insert([{
                    service_id: serviceId || null,
                    client_id: user?.id,
                    provider_id: providerId,
                }])
                .select('id')
                .single();

            if (error) {
                console.error(error);

                if (error?.code === "23505") {
                    let query = supabase
                        .from("conversations")
                        .select("id")
                        .eq("client_id", user.id)
                        .eq("provider_id", providerId);

                    if (serviceId) {
                        query = query.eq("service_id", serviceId);
                    } else {
                        query = query.is("service_id", null);
                    }

                    const { data: existing } = await query.single();

                    return existing;
                }

                throw error;
            }

            toast.success(t("conversation_started", { providerName }));

            return {
                id: data.id
            }
        }
    });

    return {
        startConversation,
        startConversationSuccess: startConversation.isSuccess
    }
}

export const useConversations = () => {
    const { user } = useAuth();
    const { t } = useTranslation("responses")

    const getConversations = useSuspenseQuery({
        queryKey: ['get-conversations', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const { data: conversations, error } = await supabase.from('conversations')
                .select(`
                *,
                provider:conversations_provider_id_fkey (
                    id,
                    full_name,
                    profile_image_url
                ),
                client:conversations_client_id_fkey (
                    id,
                    full_name,
                    profile_image_url
                ),
                service:conversations_service_id_fkey (
                    id,
                    title,
                    description,
                    price_range,
                    location,
                    phone,
                    email,
                    created_at,
                    updated_at
                )
                `)
                .or(`client_id.eq.${user.id},provider_id.eq.${user.id}`)
                .order('last_message_at', { ascending: false })
                .returns<Conversation[]>();

            if (error) {
                console.error(error);
                throw error;
            }

            const enrichedConversations = await Promise.all(
                conversations.map(async (convo) => {
                    const { lastMessage, unreadMessagesCount } = await getConvoMessagesData(convo.id, user!.id);

                    if (!lastMessage) {
                        return null;
                    }

                    return {
                        ...convo,
                        last_message: lastMessage?.content,
                        unread_messages_count: unreadMessagesCount,
                        last_message_sender_id: lastMessage?.sender_id,
                        last_message_sender_name: lastMessage?.sender.full_name
                    }
                })
            )

            return enrichedConversations.filter(Boolean) as EnrichedConversation[];
        }
    })

    const { startConversation } = useStartConversation();

    return {
        conversations: getConversations.data,
        conversationsError: getConversations.error,
        startConversation,
        startConversationSuccess: startConversation.isSuccess
    }
}

export const useConversationData = ({ conversationId }: { conversationId: string | null }) => {
    const { setActiveConversation } = useChat();
    const { user } = useAuth();
    const getConversation = useSuspenseQuery({
        queryKey: ['get-conversation', conversationId],
        queryFn: async () => {
            const { data: conversation, error } = await supabase.from('conversations')
                .select(`
                *,
                provider:conversations_provider_id_fkey (
                    id,
                    full_name,
                    profile_image_url
                ),
                client:conversations_client_id_fkey (
                    id,
                    full_name,
                    profile_image_url
                ),
                service:conversations_service_id_fkey (
                    id,
                    title,
                    description,
                    price_range,
                    location,
                    phone,
                    email,
                    created_at,
                    updated_at
                )
                `)
                .eq('id', conversationId)
                .single()
                .returns<Conversation>();

            if (error) {
                console.error(error);
                throw error;
            }

            return conversation;
        }
    });

    useEffect(() => {
        if (!conversationId) return;

        if (getConversation.data) {
            setActiveConversation(getConversation.data);
        }

    }, [conversationId, getConversation.data, setActiveConversation]);

    return {
        conversation: getConversation.data,
    } as {
        conversation: Conversation;
    }
}