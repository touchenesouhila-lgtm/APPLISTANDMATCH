import apiClient from './client';
import type { DashboardStats } from '../types';

export const adminApi = {
  getDashboard: () =>
    apiClient.get<DashboardStats>('/admin/dashboard').then((r) => r.data),
};
