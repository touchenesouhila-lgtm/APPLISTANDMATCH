// [STANDMATCH] Règle : DTO notation — validation stricte note 1-5 et cohérence type/rôle
// Raison : Une mauvaise note ou un mauvais type corrompt les moyennes monteur/entreprise

import {
  IsUUID,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TypeNotation } from '../../../common/enums';

export class CreateNotationDto {
  @ApiProperty({ description: 'ID de la mission terminée (statut COMPLETED requis)' })
  @IsUUID()
  missionId: string;

  // [STANDMATCH] Règle : noteId = userId de la personne notée
  // Raison : L'appelant désigne explicitement qui il note (monteur ou entreprise)
  @ApiProperty({ description: 'userId de la personne notée (monteur ou entreprise selon le type)' })
  @IsUUID()
  noteId: string;

  @ApiProperty({ enum: TypeNotation, description: 'ENTREPRISE_NOTE_MONTEUR ou MONTEUR_NOTE_ENTREPRISE' })
  @IsEnum(TypeNotation)
  type: TypeNotation;

  @ApiProperty({ minimum: 1, maximum: 5, description: 'Note de 1 (très mauvais) à 5 (excellent)' })
  @IsInt()
  @Min(1)
  @Max(5)
  note: number;

  @ApiPropertyOptional({ maxLength: 1000, description: 'Commentaire libre (optionnel)' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  commentaire?: string;
}
