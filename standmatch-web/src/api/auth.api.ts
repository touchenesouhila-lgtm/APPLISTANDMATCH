import apiClient from './client';
import type { AuthTokens, UserRole } from '../types';

export interface RegisterDto {
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginDto {
  email: string;
  password: string;
}

export const authApi = {
  register: (dto: RegisterDto) =>
    apiClient.post<AuthTokens>('/auth/register', dto).then((r) => r.data),

  login: (dto: LoginDto) =>
    apiClient.post<AuthTokens>('/auth/login', dto).then((r) => r.data),
};
