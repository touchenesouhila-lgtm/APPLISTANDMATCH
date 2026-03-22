// [STANDMATCH] Règle : DTO de création certification
// Raison : Le document est uploadé séparément via multipart/form-data

import {
  IsEnum,
  IsOptional,
  IsString,
  IsDateString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TypeCertification } from '../../../common/enums';

export class CreateCertificationDto {
  @ApiProperty({
    enum: TypeCertification,
    example: TypeCertification.CACES_R489,
  })
  @IsEnum(TypeCertification)
  type: TypeCertification;

  @ApiPropertyOptional({
    example: 'B1',
    description: 'Sous-type de certification (ex: B1, H0, BR, BC pour habilitations électriques)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  sousType?: string;

  @ApiPropertyOptional({ example: 'CACES-2024-001234' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  numero?: string;

  @ApiPropertyOptional({ example: '2022-06-15', description: 'Format ISO 8601 (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dateObtention?: string;

  @ApiPropertyOptional({ example: '2027-06-15', description: 'Format ISO 8601 (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dateExpiration?: string;
}
