import client from './client';
import type { Review, PaginatedResponse } from '@/types';

export const reviewsApi = {
  list: (teacherId?: number) =>
    client.get<PaginatedResponse<Review>>('/reviews/', { params: teacherId ? { teacher: teacherId } : {} }).then((r) => r.data),

  create: (data: { lesson_id: number; rating: number; content: string }) =>
    client.post<Review>('/reviews/', data).then((r) => r.data),
};
