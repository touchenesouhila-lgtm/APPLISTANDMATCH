// [STANDMATCH] Règle : Réponse entreprise — 3 niveaux de visibilité
// Raison : telephone et siret jamais exposés avant mission CONFIRMED + Facture PAID

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Vue PUBLIQUE — visible par les monteurs pour connaître l'entreprise
 * Jamais : telephone, siret, adresseFacturation, nomContact
 */
export class ResponseEntreprisePublicDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  nomEntreprise: string;

  @ApiPropertyOptional()
  secteur: string | null;

  @ApiPropertyOptional()
  ville: string | null;

  @ApiProperty()
  noteMoyenne: number;

  @ApiProperty()
  nombreMissions: number;

  @ApiProperty()
  createdAt: Date;
}

/**
 * Vue PRIVÉE — pour l'entreprise elle-même
 * Inclut : telephone, siret, adresseFacturation, nomContact
 */
export class ResponseEntreprisePriveeDto extends ResponseEntreprisePublicDto {
  // [STANDMATCH] Règle : Données sensibles visibles uniquement par l'entreprise propriétaire
  @ApiPropertyOptional()
  siret: string | null;

  @ApiPropertyOptional()
  telephone: string | null;

  @ApiPropertyOptional()
  adresseFacturation: string | null;

  @ApiPropertyOptional()
  nomContact: string | null;

  @ApiProperty()
  siretVerifie: boolean;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  updatedAt: Date;
}

/**
 * Vue ADMIN — toutes les données + email du compte
 */
export class ResponseEntrepriseAdminDto extends ResponseEntreprisePriveeDto {
  userEmail?: string;
}
