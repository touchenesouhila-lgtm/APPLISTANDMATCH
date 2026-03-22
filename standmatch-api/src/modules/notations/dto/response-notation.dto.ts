// [STANDMATCH] Règle : DTO réponse notation — même vue publique pour monteur et entreprise
// Raison : Les notations sont publiques — seul l'admin peut les supprimer

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TypeNotation } from '../../../common/enums';

export class ResponseNotationDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  missionId: string;

  @ApiProperty()
  noteurId: string;

  @ApiProperty()
  noteId: string;

  @ApiProperty({ enum: TypeNotation })
  type: TypeNotation;

  @ApiProperty({ minimum: 1, maximum: 5 })
  note: number;

  @ApiPropertyOptional()
  commentaire: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
