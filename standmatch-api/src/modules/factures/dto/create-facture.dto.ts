// [STANDMATCH] Règle : DTO création facture — admin uniquement
// Raison : Seuls les fondateurs émettent les factures à destination des entreprises

import {
  IsUUID,
  IsNumber,
  IsDateString,
  IsOptional,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateFactureDto {
  @ApiProperty({ description: 'UUID de la mission (doit être COMPLETED)', example: 'uuid-mission' })
  @IsUUID()
  missionId: string;

  @ApiProperty({ description: 'Montant HT en euros', example: 8500 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  montantHT: number;

  @ApiPropertyOptional({
    description: 'Taux de TVA en % (défaut : 20)',
    example: 20,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  tva?: number;

  @ApiProperty({ example: '2025-06-20', description: 'Date d\'émission de la facture' })
  @IsDateString()
  dateEmission: string;

  @ApiProperty({ example: '2025-07-20', description: 'Date d\'échéance de paiement (30 jours nets)' })
  @IsDateString()
  dateEcheance: string;
}
