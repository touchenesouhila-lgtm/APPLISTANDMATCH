import apiClient from './client';
import type { Facture, Paiement, PaginatedResult } from '../types';

export const facturesApi = {
  // Admin
  creer: (missionId: string, data: { montantHT: number; dateEcheance: string }) =>
    apiClient.post<Facture>('/factures', { missionId, ...data }).then((r) => r.data),

  getAll: (page = 1) =>
    apiClient.get<PaginatedResult<Facture>>('/factures/admin/toutes', { params: { page } }).then((r) => r.data),

  envoyer: (id: string) =>
    apiClient.patch<Facture>(`/factures/admin/${id}/envoyer`).then((r) => r.data),

  // Paiements monteurs
  getPaiements: (page = 1) =>
    apiClient.get<PaginatedResult<Paiement>>('/paiements/admin/tous', { params: { page } }).then((r) => r.data),

  creerPaiement: (missionId: string, monteurId: string, montantBrut: number) =>
    apiClient.post<Paiement>('/paiements', { missionId, monteurId, montantBrut }).then((r) => r.data),

  declencherVersement: (paiementId: string) =>
    apiClient.patch<Paiement>(`/paiements/admin/${paiementId}/declencher`).then((r) => r.data),

  // Entreprise
  getMesFactures: (page = 1) =>
    apiClient.get<PaginatedResult<Facture>>('/factures/mes', { params: { page } }).then((r) => r.data),
};
