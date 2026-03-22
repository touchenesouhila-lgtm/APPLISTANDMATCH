import apiClient from './client';
import type { Message, Conversation } from '../types';

export const messagerieApi = {
  sendMessage: (destinataireId: string, contenu: string, missionId?: string) =>
    apiClient.post<Message>('/messagerie', { destinataireId, contenu, missionId }).then((r) => r.data),

  getConversation: (partnerId: string, page = 1) =>
    apiClient.get<Message[]>(`/messagerie/conversation/${partnerId}`, { params: { page } }).then((r) => r.data),

  getConversations: () =>
    apiClient.get<Conversation[]>('/messagerie/conversations').then((r) => r.data),

  getNonLus: () =>
    apiClient.get<{ count: number }>('/messagerie/non-lus').then((r) => r.data),
};
