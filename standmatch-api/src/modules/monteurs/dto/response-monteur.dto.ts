// [STANDMATCH] Règle : Confidentialité des données monteur
// Raison : ResponseDto contrôle exactement ce qui sort — 3 niveaux de visibilité

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatutMonteur } from '../../../common/enums';

/**
 * Données PUBLIQUES — visibles par tous avant mission
 * Jamais : nom complet, telephone, email, statut PENDING/REJECTED
 */
export class ResponseMonteurPublicDto {
  @ApiProperty()
  id: string;

  // [STANDMATCH] Règle : Prénom uniquement en public — nom masqué
  // Raison : Le nom complet n'est révélé qu'après mission CONFIRMED + facture PAID
  @ApiProperty()
  prenom: string;

  @ApiPropertyOptional()
  ville: string | null;

  @ApiPropertyOptional()
  codePostal: string | null;

  @ApiPropertyOptional()
  bio: string | null;

  @ApiPropertyOptional()
  tarifJournalier: number | null;

  @ApiProperty()
  anneesExperience: number;

  @ApiProperty()
  disponible: boolean;

  @ApiProperty()
  noteMoyenne: number;

  @ApiProperty()
  nombreMissions: number;

  // Certifications vérifiées seulement (ajoutées par CertificationsModule)
  certifications?: any[];

  @ApiProperty()
  createdAt: Date;
}

/**
 * Données PRIVÉES — visibles par le monteur lui-même et l'admin
 * Inclut : nom complet, telephone, statut de validation
 */
export class ResponseMonteurPriveDto extends ResponseMonteurPublicDto {
  @ApiProperty()
  nom: string;

  @ApiPropertyOptional()
  telephone: string | null;

  @ApiProperty({ enum: StatutMonteur })
  statut: StatutMonteur;

  @ApiPropertyOptional()
  latitude: number | null;

  @ApiPropertyOptional()
  longitude: number | null;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  updatedAt: Date;
}

/**
 * Vue ADMIN — toutes les données + userId pour back-office
 */
export class ResponseMonteurAdminDto extends ResponseMonteurPriveDto {
  // L'admin voit tout, y compris email (via la relation user chargée si besoin)
  userEmail?: string;
}
