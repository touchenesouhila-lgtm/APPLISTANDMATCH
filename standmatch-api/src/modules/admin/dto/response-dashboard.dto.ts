// [STANDMATCH] Règle : DTO dashboard admin — vue consolidée de l'état de la plateforme
// Raison : L'admin a besoin d'un seul appel pour piloter toutes les opérations prioritaires

import { ApiProperty } from '@nestjs/swagger';

export class DashboardMonteursDto {
  @ApiProperty({ description: 'Profils en attente de validation admin' })
  pending: number;

  @ApiProperty()
  approuves: number;

  @ApiProperty()
  rejetes: number;

  @ApiProperty()
  suspendus: number;

  @ApiProperty({ description: 'Certifications soumises non encore vérifiées' })
  certificationsPending: number;
}

export class DashboardMissionsDto {
  @ApiProperty()
  draft: number;

  @ApiProperty()
  publiees: number;

  @ApiProperty()
  matching: number;

  @ApiProperty()
  confirmees: number;

  @ApiProperty()
  enCours: number;

  @ApiProperty()
  terminees: number;

  @ApiProperty()
  annulees: number;

  @ApiProperty()
  litiges: number;
}

export class DashboardFinancesDto {
  // ─── Factures ────────────────────────────────────────────────
  @ApiProperty()
  facturesDraft: number;

  @ApiProperty()
  facturesEnvoyees: number;

  @ApiProperty()
  facturesPayees: number;

  @ApiProperty({ description: 'Factures dont la date d\'échéance est dépassée' })
  facturesEnRetard: number;

  @ApiProperty({ description: 'Somme TTC des factures payées (encaissements StandMatch)' })
  montantEncaisseTotalTTC: number;

  @ApiProperty({ description: 'Somme TTC des factures SENT + OVERDUE non encore encaissées' })
  montantEnAttenteEncaissementTTC: number;

  // ─── Paiements monteurs ───────────────────────────────────────
  @ApiProperty({ description: 'Versements en attente de déclenchement Stripe' })
  paiementsPending: number;

  @ApiProperty()
  paiementsEffectues: number;

  @ApiProperty()
  paiementsEchoues: number;

  @ApiProperty({ description: 'Somme des commissions StandMatch sur les paiements PAID' })
  commissionsTotales: number;

  @ApiProperty({ description: 'Somme des montants nets versés aux monteurs (PAID)' })
  montantVerseAuxMonteurs: number;
}

export class ResponseDashboardDto {
  @ApiProperty()
  monteurs: DashboardMonteursDto;

  @ApiProperty()
  missions: DashboardMissionsDto;

  @ApiProperty()
  finances: DashboardFinancesDto;

  @ApiProperty({ description: 'Timestamp de génération du dashboard' })
  generatedAt: Date;
}
