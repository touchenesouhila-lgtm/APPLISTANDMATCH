// [STANDMATCH] Règle : Filtres de recherche missions — combinables
// Raison : Les entreprises cherchent des monteurs, les monteurs naviguent les missions publiées

import {
  IsOptional,
  IsString,
  IsDateString,
  IsEnum,
  IsNumber,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TypeCertification } from '../../../common/enums';

export class SearchMissionsDto {
  @ApiPropertyOptional({ example: 'Paris', description: 'Ville de la mission (LIKE insensible à la casse)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  ville?: string;

  @ApiPropertyOptional({ example: '2025-06-01', description: 'Missions débutant à partir de cette date' })
  @IsOptional()
  @IsDateString()
  dateDebutMin?: string;

  @ApiPropertyOptional({ example: '2025-12-31', description: 'Missions débutant avant cette date' })
  @IsOptional()
  @IsDateString()
  dateDebutMax?: string;

  // [STANDMATCH] Règle : Filtre par certification requise sur les postes
  // Raison : Un monteur CACES cherche des missions avec des postes compatibles
  @ApiPropertyOptional({
    enum: TypeCertification,
    description: 'Filtre les missions ayant au moins un poste OPEN avec cette certification',
  })
  @IsOptional()
  @IsEnum(TypeCertification)
  certificationRequise?: TypeCertification;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(50)
  @Type(() => Number)
  limit?: number = 20;
}
