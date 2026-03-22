// [STANDMATCH] Règle : Enums centralisés
// Raison : Partagés entre entités, DTOs et guards sans duplication

export enum UserRole {
  MONTEUR = 'MONTEUR',
  ENTREPRISE = 'ENTREPRISE',
  ADMIN = 'ADMIN',
}

export enum StatutMonteur {
  PENDING = 'PENDING',     // En attente de validation admin
  APPROVED = 'APPROVED',   // Profil validé — visible publiquement
  REJECTED = 'REJECTED',   // Profil rejeté
  SUSPENDED = 'SUSPENDED', // Profil suspendu temporairement
}

export enum TypeCertification {
  CACES_R489 = 'CACES_R489',
  CACES_R482 = 'CACES_R482',
  HABILITATION_ELECTRIQUE = 'HABILITATION_ELECTRIQUE',
  TRAVAIL_HAUTEUR = 'TRAVAIL_HAUTEUR',
  AUTRE = 'AUTRE',
}

export enum StatutMission {
  DRAFT = 'DRAFT',           // Brouillon
  PUBLISHED = 'PUBLISHED',   // Publiée — visible
  MATCHING = 'MATCHING',     // En cours de matching admin
  CONFIRMED = 'CONFIRMED',   // Tous postes pourvus, confirmée
  IN_PROGRESS = 'IN_PROGRESS', // Mission en cours
  COMPLETED = 'COMPLETED',   // Mission terminée
  CANCELLED = 'CANCELLED',   // Annulée
  DISPUTED = 'DISPUTED',     // Litige en cours
}

export enum StatutPoste {
  OPEN = 'OPEN',         // Ouvert aux candidatures
  FILLED = 'FILLED',     // Poste pourvu
  CANCELLED = 'CANCELLED', // Annulé
}

export enum StatutCandidature {
  PENDING = 'PENDING',     // En attente de réponse admin/entreprise
  ACCEPTED = 'ACCEPTED',   // Candidature acceptée
  REJECTED = 'REJECTED',   // Candidature rejetée
  WITHDRAWN = 'WITHDRAWN', // Retirée par le monteur
}

export enum StatutFacture {
  DRAFT = 'DRAFT',       // Brouillon
  SENT = 'SENT',         // Envoyée à l'entreprise
  PAID = 'PAID',         // Payée
  OVERDUE = 'OVERDUE',   // En retard de paiement
  CANCELLED = 'CANCELLED', // Annulée
}

export enum StatutPaiement {
  PENDING = 'PENDING',       // En attente de déclenchement
  PROCESSING = 'PROCESSING', // En cours de traitement Stripe
  PAID = 'PAID',             // Versé au monteur
  FAILED = 'FAILED',         // Échec du virement
}

export enum TypeNotation {
  ENTREPRISE_NOTE_MONTEUR = 'ENTREPRISE_NOTE_MONTEUR',
  MONTEUR_NOTE_ENTREPRISE = 'MONTEUR_NOTE_ENTREPRISE',
}

// [STANDMATCH] Règle : TypeNotification — tous les événements temps réel de la plateforme
// Raison : Centralisé ici pour être partagé entre NotificationsService et les modules émetteurs
export enum TypeNotification {
  // ─── Événements ADMIN ─────────────────────────────────────────
  MONTEUR_SOUMIS = 'MONTEUR_SOUMIS',           // Nouveau profil monteur soumis
  LITIGE_OUVERT = 'LITIGE_OUVERT',             // Litige ouvert sur une mission
  FACTURE_EN_RETARD = 'FACTURE_EN_RETARD',     // Facture dont l'échéance est dépassée

  // ─── Événements MONTEUR ───────────────────────────────────────
  PROFIL_APPROUVE = 'PROFIL_APPROUVE',         // Profil validé par l'admin
  PROFIL_REJETE = 'PROFIL_REJETE',             // Profil rejeté par l'admin
  MISSION_PROPOSEE = 'MISSION_PROPOSEE',       // Mission proposée au monteur
  CANDIDATURE_ACCEPTEE = 'CANDIDATURE_ACCEPTEE', // Candidature acceptée
  CANDIDATURE_REJETEE = 'CANDIDATURE_REJETEE', // Candidature rejetée
  PAIEMENT_RECU = 'PAIEMENT_RECU',             // Versement effectué (statut PAID)

  // ─── Événements ENTREPRISE ────────────────────────────────────
  CANDIDATURE_RECUE = 'CANDIDATURE_RECUE',     // Nouvelle candidature sur un poste
  MISSION_CONFIRMEE = 'MISSION_CONFIRMEE',     // Tous les postes pourvus
  FACTURE_EMISE = 'FACTURE_EMISE',             // Facture émise par StandMatch

  // ─── Événement commun ─────────────────────────────────────────
  NOUVEAU_MESSAGE = 'NOUVEAU_MESSAGE',         // Nouveau message dans la messagerie
}
