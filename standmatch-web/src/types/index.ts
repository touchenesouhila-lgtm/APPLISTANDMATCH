// Types TypeScript alignés sur les DTOs du backend StandMatch

// ─── Enums ────────────────────────────────────────────────────

export type UserRole = 'MONTEUR' | 'ENTREPRISE' | 'ADMIN';

export type StatutMonteur = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export type TypeCertification =
  | 'CACES_R489'
  | 'CACES_R482'
  | 'HABILITATION_ELECTRIQUE'
  | 'TRAVAIL_HAUTEUR'
  | 'AUTRE';

export type StatutMission =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'MATCHING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTED';

export type StatutPoste = 'OPEN' | 'FILLED' | 'CANCELLED';

export type StatutCandidature = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';

export type StatutFacture = 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';

export type StatutPaiement = 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED';

export type TypeNotation = 'ENTREPRISE_NOTE_MONTEUR' | 'MONTEUR_NOTE_ENTREPRISE';

export type TypeNotification =
  | 'MONTEUR_SOUMIS'
  | 'LITIGE_OUVERT'
  | 'FACTURE_EN_RETARD'
  | 'PROFIL_APPROUVE'
  | 'PROFIL_REJETE'
  | 'MISSION_PROPOSEE'
  | 'CANDIDATURE_ACCEPTEE'
  | 'CANDIDATURE_REJETEE'
  | 'PAIEMENT_RECU'
  | 'CANDIDATURE_RECUE'
  | 'MISSION_CONFIRMEE'
  | 'FACTURE_EMISE'
  | 'NOUVEAU_MESSAGE';

// ─── Auth ─────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

// ─── Profil Monteur ────────────────────────────────────────────

export interface ProfilMonteurPublic {
  id: string;
  prenom: string;
  ville: string | null;
  bio: string | null;
  tarifJournalier: number | null;
  anneesExperience: number;
  disponible: boolean;
  noteMoyenne: number;
  nombreMissions: number;
  statut: StatutMonteur;
  certifications: Certification[];
  createdAt: string;
  updatedAt: string;
}

export interface ProfilMonteurMe extends ProfilMonteurPublic {
  nom: string;
  telephone: string | null;
  codePostal: string | null;
  latitude: number | null;
  longitude: number | null;
  userId: string;
}

// ─── Profil Entreprise ─────────────────────────────────────────

export interface ProfilEntreprise {
  id: string;
  nomEntreprise: string;
  siret: string | null;
  secteur: string | null;
  ville: string | null;
  noteMoyenne: number;
  nombreMissions: number;
  siretVerifie: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProfilEntrepriseMe extends ProfilEntreprise {
  userId: string;
  telephone: string | null;
  adresseFacturation: string | null;
  nomContact: string | null;
}

// ─── Certification ─────────────────────────────────────────────

export interface Certification {
  id: string;
  monteurId: string;
  type: TypeCertification;
  sousType: string | null;
  numero: string | null;
  dateObtention: string | null;
  dateExpiration: string | null;
  documentUrl: string | null;
  verified: boolean;
  createdAt: string;
}

// ─── Mission & Poste ───────────────────────────────────────────

export interface Poste {
  id: string;
  missionId: string;
  intitule: string;
  certificationRequise: TypeCertification | null;
  sousTypeRequis: string | null;
  nombrePersonnes: number;
  tarifJournalierMax: number | null;
  ville: string;
  dateDebut: string;
  dateFin: string;
  statut: StatutPoste;
  mission?: Mission;
}

export interface Mission {
  id: string;
  entrepriseId: string;
  titre: string;
  description: string | null;
  ville: string;
  dateDebut: string;
  dateFin: string;
  statut: StatutMission;
  budgetTotal: number | null;
  postes: Poste[];
  createdAt: string;
  updatedAt: string;
}

// ─── Candidature ───────────────────────────────────────────────

export interface Candidature {
  id: string;
  posteId: string;
  monteurId: string;
  statut: StatutCandidature;
  messageCandidature: string | null;
  poste?: Poste;
  monteur?: ProfilMonteurPublic;
  createdAt: string;
  updatedAt: string;
}

// ─── Message ───────────────────────────────────────────────────

export interface Message {
  id: string;
  expediteurId: string;
  destinataireId: string;
  missionId: string | null;
  contenu: string;
  lu: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Conversation {
  partnerId: string;
  partnerEmail: string;
  lastMessage: Message;
  nonLus: number;
}

// ─── Facture ───────────────────────────────────────────────────

export interface Facture {
  id: string;
  numeroFacture: string;
  missionId: string;
  entrepriseId: string;
  montantHT: number;
  tva: number;
  montantTTC: number;
  statut: StatutFacture;
  dateEmission: string;
  dateEcheance: string;
  stripePaymentIntentId: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Paiement ──────────────────────────────────────────────────

export interface Paiement {
  id: string;
  missionId: string;
  monteurId: string;
  montantBrut: number;
  commission: number;
  montantNet: number;
  statut: StatutPaiement;
  stripeTransferId: string | null;
  datePaiement: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Notation ──────────────────────────────────────────────────

export interface Notation {
  id: string;
  missionId: string;
  noteurId: string;
  noteId: string;
  type: TypeNotation;
  note: number;
  commentaire: string | null;
  createdAt: string;
}

// ─── Admin Dashboard ───────────────────────────────────────────

export interface DashboardStats {
  monteurs: {
    pending: number;
    approuves: number;
    rejetes: number;
    suspendus: number;
    certificationsPending: number;
  };
  missions: {
    draft: number;
    publiees: number;
    matching: number;
    confirmees: number;
    enCours: number;
    terminees: number;
    annulees: number;
    litiges: number;
  };
  finances: {
    facturesDraft: number;
    facturesEnvoyees: number;
    facturesPayees: number;
    facturesEnRetard: number;
    montantEncaisseTotalTTC: number;
    montantEnAttenteEncaissementTTC: number;
    paiementsPending: number;
    paiementsEffectues: number;
    paiementsEchoues: number;
    commissionsTotales: number;
    montantVerseAuxMonteurs: number;
  };
  generatedAt: string;
}

// ─── Pagination ────────────────────────────────────────────────

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── Notification WebSocket ────────────────────────────────────

export interface NotificationPayload {
  type: TypeNotification;
  data: Record<string, unknown> | null;
  timestamp: string;
}

// ─── Recherche monteurs ────────────────────────────────────────

export interface SearchMonteursParams {
  ville?: string;
  rayon?: number;
  latitude?: number;
  longitude?: number;
  certifications?: string;
  tarifMax?: number;
  experienceMin?: number;
  noteMin?: number;
  disponibleLe?: string;
  page?: number;
  limit?: number;
}
