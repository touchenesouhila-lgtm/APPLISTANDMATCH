// [STANDMATCH] Règle : DTO création mission — postes inline optionnels
// Raison : Permet de créer mission + postes en un seul appel API (UX fluide)

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsDateString,
  IsArray,
  ValidateNested,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreatePosteDto } from './create-poste.dto';

export class CreateMissionDto {
  @ApiProperty({ example: 'Montage stand Maison&Objet 2025' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titre: string;

  @ApiPropertyOptional({ example: 'Montage et démontage de stands exposition sur 3 jours.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Paris' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  ville: string;

  @ApiProperty({ example: '2025-06-10' })
  @IsDateString()
  dateDebut: string;

  @ApiProperty({ example: '2025-06-13' })
  @IsDateString()
  dateFin: string;

  @ApiPropertyOptional({ example: 8500, description: 'Budget total estimé (€, optionnel)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  budgetTotal?: number;

  // [STANDMATCH] Règle : Postes inline optionnels à la création
  // Raison : Permet un workflow en 1 appel — postes ajoutables aussi séparément via POST /postes
  @ApiPropertyOptional({
    type: [CreatePosteDto],
    description: 'Postes à créer avec la mission (optionnel — ajoutables séparément)',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePosteDto)
  postes?: CreatePosteDto[];
}
