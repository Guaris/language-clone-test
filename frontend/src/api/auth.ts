import client from './client';
import type { User, AuthTokens } from '@/types';

export const authApi = {
  register: (data: { email: string; password: string; first_name: string; last_name: string; role: string }) =>
    client.post<User>('/auth/register/', data).then((r) => r.data),

  login: (email: string, password: string) =>
    client.post<AuthTokens>('/auth/login/', { email, password }).then((r) => r.data),

  me: () => client.get<User>('/auth/me/').then((r) => r.data),

  updateMe: (data: Partial<User>) => client.patch<User>('/auth/me/', data).then((r) => r.data),
};
