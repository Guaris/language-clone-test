import client from './client';
import type { Lesson, LessonSummary, PaginatedResponse } from '@/types';

export const lessonsApi = {
  list: (params?: { status?: string }) =>
    client.get<PaginatedResponse<LessonSummary>>('/lessons/', { params }).then((r) => r.data),

  get: (id: number) =>
    client.get<Lesson>(`/lessons/${id}/`).then((r) => r.data),

  book: (data: {
    teacher_id: number;
    language_id: number;
    scheduled_at: string;
    duration_minutes: number;
    lesson_type: string;
    notes?: string;
  }) => client.post<Lesson>('/lessons/', data).then((r) => r.data),

  confirm: (id: number) =>
    client.post<Lesson>(`/lessons/${id}/confirm/`).then((r) => r.data),

  cancel: (id: number) =>
    client.post<Lesson>(`/lessons/${id}/cancel/`).then((r) => r.data),

  dispute: (id: number) =>
    client.post<Lesson>(`/lessons/${id}/dispute/`).then((r) => r.data),
};
