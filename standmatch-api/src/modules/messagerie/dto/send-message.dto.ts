// [STANDMATCH] Règle : DTO envoi message — destinataire + contexte mission optionnel
// Raison : Les échanges sont contextualisés par mission pour faciliter la modération

import {
  IsUUID,
  IsOptional,
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendMessageDto {
  @ApiProperty({ description: 'UUID du destinataire', example: 'uuid-destinataire' })
  @IsUUID()
  destinataireId: string;

  @ApiPropertyOptional({
    description: 'UUID de la mission concernée (optionnel — pour contextualiser)',
    example: 'uuid-mission',
  })
  @IsOptional()
  @IsUUID()
  missionId?: string;

  @ApiProperty({
    description: 'Contenu du message (filtré automatiquement avant enregistrement)',
    example: 'Bonjour, je suis disponible pour le montage du 10 au 13 juin.',
    maxLength: 5000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  contenu: string;
}
