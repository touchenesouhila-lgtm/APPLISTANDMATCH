import apiClient from './client';
import type { Mission, Poste, PaginatedResult, StatutMission } from '../types';

export interface CreatePosteDto {
  intitule: string;
  certificationRequise?: string;
  nombrePersonnes?: number;
  tarifJournalierMax?: number;
  ville: string;
  dateDebut: string;
  dateFin: string;
}

export interface CreateMissionDto {
  titre: string;
  description?: string;
  ville: string;
  dateDebut: string;
  dateFin: string;
  budgetTotal?: number;
  postes: CreatePosteDto[];
}

export const missionsApi = {
  // Entreprise
  create: (dto: CreateMissionDto) =>
    apiClient.post<Mission>('/missions', dto).then((r) => r.data),

  getMes: (page = 1) =>
    apiClient.get<PaginatedResult<Mission>>('/missions/mes', { params: { page } }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Mission>(`/missions/${id}`).then((r) => r.data),

  update: (id: string, data: Partial<CreateMissionDto>) =>
    apiClient.patch<Mission>(`/missions/${id}`, data).then((r) => r.data),

  publier: (id: string) =>
    apiClient.patch<Mission>(`/missions/${id}/publier`).then((r) => r.data),

  annuler: (id: string) =>
    apiClient.patch<Mission>(`/missions/${id}/annuler`).then((r) => r.data),

  addPoste: (missionId: string, dto: CreatePosteDto) =>
    apiClient.post<Poste>(`/missions/${missionId}/postes`, dto).then((r) => r.data),

  // Monteur — recherche publique
  search: (params: { ville?: string; certifications?: string; page?: number }) =>
    apiClient.get<PaginatedResult<Mission>>('/missions', { params }).then((r) => r.data),

  // Admin
  getAll: (params: { statut?: StatutMission; page?: number }) =>
    apiClient.get<PaginatedResult<Mission>>('/missions/admin/toutes', { params }).then((r) => r.data),

  changerStatut: (id: string, statut: StatutMission) =>
    apiClient.patch<Mission>(`/missions/admin/${id}/statut`, { statut }).then((r) => r.data),
};
