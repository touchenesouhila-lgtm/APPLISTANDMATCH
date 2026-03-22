// [STANDMATCH] Règle : Réponse candidature avec contexte enrichi selon le rôle
// Raison : Le monteur a besoin du contexte mission, l'entreprise du profil monteur

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatutCandidature, TypeCertification } from '../../../common/enums';

/**
 * Contexte du poste — inclus dans la vue monteur (ses candidatures)
 * et dans la vue admin
 */
export class PosteCandidatureContexteDto {
  @ApiProperty()
  intitule: string;

  @ApiPropertyOptional({ enum: TypeCertification })
  certificationRequise: TypeCertification | null;

  @ApiPropertyOptional()
  tarifJournalierMax: number | null;

  @ApiPropertyOptional()
  ville: string | null;

  @ApiPropertyOptional()
  dateDebut: string | null;

  @ApiPropertyOptional()
  dateFin: string | null;

  @ApiProperty()
  missionId: string;

  @ApiProperty()
  missionTitre: string;

  @ApiProperty()
  missionVille: string;

  @ApiProperty()
  missionDateDebut: string;

  @ApiProperty()
  missionDateFin: string;
}

/**
 * Contexte du monteur — inclus dans la vue entreprise (candidatures de son poste)
 * et dans la vue admin
 * [STANDMATCH] Règle : Données publiques uniquement — nom complet jamais exposé ici
 */
export class MonteurCandidatureContexteDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  prenom: string;

  @ApiPropertyOptional()
  ville: string | null;

  @ApiProperty()
  noteMoyenne: number;

  @ApiProperty()
  nombreMissions: number;
}

export class ResponseCandidatureDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  posteId: string;

  @ApiProperty()
  monteurId: string;

  @ApiProperty({ enum: StatutCandidature })
  statut: StatutCandidature;

  @ApiPropertyOptional()
  messageCandidature: string | null;

  // Enrichissement optionnel selon le contexte d'appel
  @ApiPropertyOptional({ type: PosteCandidatureContexteDto })
  poste?: PosteCandidatureContexteDto;

  @ApiPropertyOptional({ type: MonteurCandidatureContexteDto })
  monteur?: MonteurCandidatureContexteDto;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
