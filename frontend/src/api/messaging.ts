import client from './client';
import type { Conversation, Message, PaginatedResponse, TextLessonPlan, TextLessonSubscription } from '@/types';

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

  listTeacherPlans: (teacherId: number) =>
    client.get<TextLessonPlan[]>(`/messaging/teachers/${teacherId}/plans/`).then((r) => r.data),

  listMySubscriptions: () =>
    client.get<TextLessonSubscription[]>('/messaging/subscriptions/').then((r) => r.data),

  purchaseSubscription: (planId: number) =>
    client.post<TextLessonSubscription>('/messaging/subscriptions/create/', { plan_id: planId }).then((r) => r.data),

  listMyPlans: () =>
    client.get<TextLessonPlan[]>('/messaging/plans/').then((r) => r.data),

  createPlan: (data: { name: string; duration_days: number; price: number }) =>
    client.post<TextLessonPlan>('/messaging/plans/', data).then((r) => r.data),

  updatePlan: (id: number, data: Partial<TextLessonPlan>) =>
    client.patch<TextLessonPlan>(`/messaging/plans/${id}/`, data).then((r) => r.data),
};
