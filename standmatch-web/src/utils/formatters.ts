// Formatters utilitaires — dates, monnaie, statuts

export const formatDate = (date: string | null | undefined): string => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(date));
};

export const formatCurrency = (amount: number | null | undefined): string => {
  if (amount == null) return '—';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
};

export const formatStatutMission = (statut: string): string => {
  const labels: Record<string, string> = {
    DRAFT: 'Brouillon',
    PUBLISHED: 'Publiée',
    MATCHING: 'Matching',
    CONFIRMED: 'Confirmée',
    IN_PROGRESS: 'En cours',
    COMPLETED: 'Terminée',
    CANCELLED: 'Annulée',
    DISPUTED: 'Litige',
  };
  return labels[statut] ?? statut;
};

export const formatStatutMonteur = (statut: string): string => {
  const labels: Record<string, string> = {
    PENDING: 'En attente',
    APPROVED: 'Approuvé',
    REJECTED: 'Rejeté',
    SUSPENDED: 'Suspendu',
  };
  return labels[statut] ?? statut;
};

export const formatStatutCandidature = (statut: string): string => {
  const labels: Record<string, string> = {
    PENDING: 'En attente',
    ACCEPTED: 'Acceptée',
    REJECTED: 'Rejetée',
    WITHDRAWN: 'Retirée',
  };
  return labels[statut] ?? statut;
};

export const formatStatutFacture = (statut: string): string => {
  const labels: Record<string, string> = {
    DRAFT: 'Brouillon',
    SENT: 'Envoyée',
    PAID: 'Payée',
    OVERDUE: 'En retard',
    CANCELLED: 'Annulée',
  };
  return labels[statut] ?? statut;
};

export const formatCertification = (type: string): string => {
  const labels: Record<string, string> = {
    CACES_R489: 'CACES R489',
    CACES_R482: 'CACES R482',
    HABILITATION_ELECTRIQUE: 'Habilitation électrique',
    TRAVAIL_HAUTEUR: 'Travail en hauteur',
    AUTRE: 'Autre',
  };
  return labels[type] ?? type;
};

export const statutMissionColor = (statut: string): string => {
  const colors: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-700',
    PUBLISHED: 'bg-blue-100 text-blue-700',
    MATCHING: 'bg-purple-100 text-purple-700',
    CONFIRMED: 'bg-indigo-100 text-indigo-700',
    IN_PROGRESS: 'bg-yellow-100 text-yellow-700',
    COMPLETED: 'bg-green-100 text-green-700',
    CANCELLED: 'bg-red-100 text-red-700',
    DISPUTED: 'bg-orange-100 text-orange-700',
  };
  return colors[statut] ?? 'bg-gray-100 text-gray-700';
};

export const statutCandidatureColor = (statut: string): string => {
  const colors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    ACCEPTED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
    WITHDRAWN: 'bg-gray-100 text-gray-600',
  };
  return colors[statut] ?? 'bg-gray-100 text-gray-700';
};

export const statutFactureColor = (statut: string): string => {
  const colors: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-700',
    SENT: 'bg-blue-100 text-blue-700',
    PAID: 'bg-green-100 text-green-700',
    OVERDUE: 'bg-red-100 text-red-700',
    CANCELLED: 'bg-gray-100 text-gray-500',
  };
  return colors[statut] ?? 'bg-gray-100 text-gray-700';
};
