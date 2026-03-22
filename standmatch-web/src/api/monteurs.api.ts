import apiClient from './client';
import type { ProfilMonteurPublic, ProfilMonteurMe, Certification, PaginatedResult, SearchMonteursParams } from '../types';

export const monteursApi = {
  // Mon profil (MONTEUR connecté)
  getMe: () =>
    apiClient.get<ProfilMonteurMe>('/monteurs/me').then((r) => r.data),

  updateMe: (data: Partial<ProfilMonteurMe>) =>
    apiClient.patch<ProfilMonteurMe>('/monteurs/me', data).then((r) => r.data),

  // Profil public
  getById: (id: string) =>
    apiClient.get<ProfilMonteurPublic>(`/monteurs/${id}`).then((r) => r.data),

  // Recherche avancée
  search: (params: SearchMonteursParams) =>
    apiClient.get<PaginatedResult<ProfilMonteurPublic>>('/monteurs', { params }).then((r) => r.data),

  // Certifications
  getCertifications: () =>
    apiClient.get<Certification[]>('/certifications/mes').then((r) => r.data),

  uploadCertification: (formData: FormData) =>
    apiClient.post<Certification>('/certifications', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  // Admin
  getPending: (page = 1) =>
    apiClient.get<PaginatedResult<ProfilMonteurPublic>>('/monteurs/admin/pending', { params: { page } }).then((r) => r.data),

  approuver: (id: string) =>
    apiClient.patch(`/monteurs/admin/${id}/approuver`).then((r) => r.data),

  rejeter: (id: string, raison?: string) =>
    apiClient.patch(`/monteurs/admin/${id}/rejeter`, { raison }).then((r) => r.data),

  suspendre: (id: string) =>
    apiClient.patch(`/monteurs/admin/${id}/suspendre`).then((r) => r.data),

  verifyCertification: (certId: string) =>
    apiClient.patch(`/certifications/admin/${certId}/verifier`).then((r) => r.data),
};
