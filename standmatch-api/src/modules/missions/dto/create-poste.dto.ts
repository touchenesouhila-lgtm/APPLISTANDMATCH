// [STANDMATCH] Règle : DTO création poste — réutilisé en standalone et en inline dans CreateMissionDto
// Raison : Même validation que l'ajout unitaire ou l'ajout groupé à la création de la mission

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsNumber,
  IsInt,
  IsDateString,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TypeCertification } from '../../../common/enums';

export class CreatePosteDto {
  @ApiProperty({ example: 'Chef de chantier', description: 'Intitulé du poste' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  intitule: string;

  @ApiPropertyOptional({ enum: TypeCertification, example: TypeCertification.CACES_R489 })
  @IsOptional()
  @IsEnum(TypeCertification)
  certificationRequise?: TypeCertification;

  @ApiPropertyOptional({ example: 'B1', description: 'Sous-type de certification (ex: B1, H0, BR)' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  sousTypeRequis?: string;

  @ApiPropertyOptional({ example: 2, description: 'Nombre de personnes requises (défaut : 1)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  nombrePersonnes?: number;

  @ApiPropertyOptional({ example: 350, description: 'Tarif journalier maximum accepté (€)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  tarifJournalierMax?: number;

  @ApiPropertyOptional({ example: 'Lyon', description: 'Ville du poste (si différente de la mission)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  ville?: string;

  @ApiPropertyOptional({ example: '2025-06-10' })
  @IsOptional()
  @IsDateString()
  dateDebut?: string;

  @ApiPropertyOptional({ example: '2025-06-15' })
  @IsOptional()
  @IsDateString()
  dateFin?: string;
}
