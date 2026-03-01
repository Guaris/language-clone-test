import client from './client';
import type { Conversation, Message, PaginatedResponse } from '@/types';

export const messagingApi = {
  listConversations: () =>
    client.get<Conversation[]>('/messaging/conversations/').then((r) => r.data),

  getOrCreate: (data: { other_user_id: number; lesson_id?: number }) =>
    client.post<Conversation>('/messaging/conversations/', data).then((r) => r.data),

  listMessages: (conversationId: number) =>
    client
      .get<PaginatedResponse<Message>>(`/messaging/conversations/${conversationId}/messages/`)
      .then((r) => r.data),

  sendMessage: (conversationId: number, body: string) =>
    client
      .post<Message>(`/messaging/conversations/${conversationId}/messages/`, { body })
      .then((r) => r.data),

  markRead: (conversationId: number) =>
    client.post(`/messaging/conversations/${conversationId}/read/`).then((r) => r.data),

  unreadCount: () =>
    client.get<{ unread_count: number }>('/messaging/unread-count/').then((r) => r.data),
};
