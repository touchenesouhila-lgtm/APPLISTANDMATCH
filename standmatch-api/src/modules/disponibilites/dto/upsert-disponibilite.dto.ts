// [STANDMATCH] Règle : Upsert de disponibilités — individuel ou en masse
// Raison : Le monteur peut définir sa disponibilité sur des dates précises ou une plage

import {
  IsDateString,
  IsBoolean,
  IsArray,
  ValidateNested,
  IsOptional,
  ArrayMinSize,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Un seul enregistrement date + disponible */
export class DisponibiliteEntryDto {
  @ApiProperty({ example: '2025-06-15', description: 'Format ISO 8601 (YYYY-MM-DD)' })
  @IsDateString()
  date: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  disponible: boolean;
}

/** Upsert en masse — tableau de dates (max 90 jours à la fois) */
export class UpsertDisponibilitesDto {
  @ApiProperty({
    type: [DisponibiliteEntryDto],
    description: 'Liste de disponibilités à créer ou mettre à jour (max 90 entrées)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(90) // Environ 3 mois maximum en une seule requête
  @ValidateNested({ each: true })
  @Type(() => DisponibiliteEntryDto)
  disponibilites: DisponibiliteEntryDto[];
}

/** Upsert sur une plage de dates (toutes les dates du range auront la même valeur) */
export class UpsertRangeDto {
  @ApiProperty({ example: '2025-06-01' })
  @IsDateString()
  dateDebut: string;

  @ApiProperty({ example: '2025-06-30' })
  @IsDateString()
  dateFin: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  disponible: boolean;
}

/** Suppression d'une plage de dates */
export class DeleteRangeDto {
  @ApiProperty({ example: '2025-06-01' })
  @IsDateString()
  dateDebut: string;

  @ApiProperty({ example: '2025-06-30' })
  @IsDateString()
  dateFin: string;
}
