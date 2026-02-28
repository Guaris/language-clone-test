import client from './client';
import type { TeacherProfile, Availability, Language, PaginatedResponse } from '@/types';

interface TeacherFilters {
  language?: string;
  max_price?: string;
  is_professional?: boolean;
  page?: number;
}

export const teachersApi = {
  list: (filters?: TeacherFilters) =>
    client.get<PaginatedResponse<TeacherProfile>>('/teachers/', { params: filters }).then((r) => r.data),

  get: (id: number) =>
    client.get<TeacherProfile>(`/teachers/${id}/`).then((r) => r.data),

  getAvailability: (teacherId: number) =>
    client.get<Availability[]>(`/teachers/${teacherId}/availability/`).then((r) => r.data),

  createProfile: (data: Partial<TeacherProfile>) =>
    client.post<TeacherProfile>('/teachers/profile/', data).then((r) => r.data),

  updateProfile: (data: Partial<TeacherProfile>) =>
    client.patch<TeacherProfile>('/teachers/profile/me/', data).then((r) => r.data),

  getMyProfile: () =>
    client.get<TeacherProfile>('/teachers/profile/me/').then((r) => r.data),

  createAvailability: (data: Omit<Availability, 'id' | 'day_name'>) =>
    client.post<Availability>('/teachers/availability/', data).then((r) => r.data),

  updateAvailability: (id: number, data: Partial<Availability>) =>
    client.patch<Availability>(`/teachers/availability/${id}/`, data).then((r) => r.data),

  deleteAvailability: (id: number) =>
    client.delete(`/teachers/availability/${id}/`),

  listLanguages: () =>
    client.get<Language[]>('/teachers/languages/').then((r) => r.data),
};
