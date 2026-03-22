// [STANDMATCH] Règle : DTO candidature — le monteur choisit le poste et ajoute un message optionnel
// Raison : La candidature est simple et volontaire — le matching reste côté admin

import { IsUUID, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCandidatureDto {
  @ApiProperty({ description: 'UUID du poste ciblé', example: 'uuid-du-poste' })
  @IsUUID()
  posteId: string;

  @ApiPropertyOptional({
    description: 'Message de candidature (motivation, disponibilités spécifiques...)',
    example: 'Disponible dès le 10 juin, expérience sur ce type de stand.',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  messageCandidature?: string;
}
