// [STANDMATCH] Règle : Réponse certification — 2 niveaux de visibilité
// Raison : Le documentUrl (lien privé S3/Supabase) n'est visible qu'en version privée/admin

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TypeCertification } from '../../../common/enums';

/**
 * Vue PUBLIQUE — certifications vérifiées uniquement, sans documentUrl
 * Affichée sur le profil public du monteur
 */
export class ResponseCertificationPublicDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: TypeCertification })
  type: TypeCertification;

  @ApiPropertyOptional()
  sousType: string | null;

  @ApiPropertyOptional()
  numero: string | null;

  @ApiPropertyOptional()
  dateObtention: Date | null;

  @ApiPropertyOptional()
  dateExpiration: Date | null;

  // [STANDMATCH] Règle : verified:true — seules les certifications vérifiées sont publiques
  @ApiProperty()
  verified: boolean;

  @ApiProperty()
  createdAt: Date;
}

/**
 * Vue PRIVÉE — pour le monteur lui-même (inclut documentUrl et statut complet)
 */
export class ResponseCertificationPriveDto extends ResponseCertificationPublicDto {
  @ApiPropertyOptional({ description: 'URL du document de certification' })
  documentUrl: string | null;

  @ApiPropertyOptional({ description: 'Note de rejet admin si applicable' })
  noteRejet: string | null;

  @ApiProperty()
  monteurId: string;

  @ApiProperty()
  updatedAt: Date;
}

/**
 * Vue ADMIN — toutes les données + lien document pour contrôle
 */
export class ResponseCertificationAdminDto extends ResponseCertificationPriveDto {
  // L'admin voit tout — pas de données supplémentaires vs privé
  // mais peut accéder au documentUrl pour vérifier physiquement
}
