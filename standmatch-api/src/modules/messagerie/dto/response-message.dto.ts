// [STANDMATCH] Règle : Réponse message — contenuOriginal JAMAIS exposé en dehors de l'admin
// Raison : Règle de confidentialité absolue — le contenu non filtré est réservé à la modération

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Vue UTILISATEUR — contenu filtré uniquement, jamais contenuOriginal
 */
export class ResponseMessageDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  expediteurId: string;

  @ApiProperty()
  destinataireId: string;

  @ApiPropertyOptional()
  missionId: string | null;

  // [STANDMATCH] Règle : Uniquement le contenu filtré — jamais le contenu original
  @ApiProperty({ description: 'Contenu du message (filtré si des coordonnées ont été détectées)' })
  contenu: string;

  @ApiProperty()
  lu: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

/**
 * Vue ADMIN — inclut contenuOriginal pour la modération et les litiges
 */
export class ResponseMessageAdminDto extends ResponseMessageDto {
  // [STANDMATCH] Règle : contenuOriginal visible admin uniquement
  // Raison : Preuve des tentatives de désintermédiation — utilisé en cas de litige
  @ApiPropertyOptional({
    description: 'Contenu original avant filtrage (null si non modifié)',
  })
  contenuOriginal: string | null;

  @ApiProperty({ description: 'true si le filtre a modifié le contenu envoyé' })
  estFiltre: boolean;
}

/**
 * Résumé de conversation — dernier message avec chaque interlocuteur
 */
export class ResponseConversationDto {
  @ApiProperty({ description: 'ID de l\'interlocuteur' })
  otherUserId: string;

  @ApiProperty({ description: 'Dernier message échangé' })
  dernierMessage: ResponseMessageDto;

  @ApiProperty({ description: 'Nombre de messages non lus de cet interlocuteur' })
  nonLus: number;
}
