import apiClient from './client';
import type { Candidature, PaginatedResult } from '../types';

export const candidaturesApi = {
  // Monteur
  postuler: (posteId: string, messageCandidature?: string) =>
    apiClient.post<Candidature>('/candidatures', { posteId, messageCandidature }).then((r) => r.data),

  getMes: (page = 1) =>
    apiClient.get<PaginatedResult<Candidature>>('/candidatures/mes', { params: { page } }).then((r) => r.data),

  retirer: (id: string) =>
    apiClient.patch<Candidature>(`/candidatures/${id}/retirer`).then((r) => r.data),

  // Entreprise — candidatures sur ses postes
  getParPoste: (posteId: string) =>
    apiClient.get<PaginatedResult<Candidature>>(`/candidatures/poste/${posteId}`).then((r) => r.data),

  // Admin
  accepter: (id: string) =>
    apiClient.patch<Candidature>(`/candidatures/admin/${id}/accepter`).then((r) => r.data),

  rejeter: (id: string) =>
    apiClient.patch<Candidature>(`/candidatures/admin/${id}/rejeter`).then((r) => r.data),
};
