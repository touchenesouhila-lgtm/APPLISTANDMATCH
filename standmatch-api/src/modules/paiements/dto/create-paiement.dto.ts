// [STANDMATCH] Règle : DTO paiement — admin crée le versement après encaissement entreprise
// Raison : Le déclenchement est manuel — les fondateurs contrôlent chaque versement

import { IsUUID, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePaiementDto {
  @ApiProperty({ description: 'UUID de la mission (doit avoir une facture PAID)', example: 'uuid-mission' })
  @IsUUID()
  missionId: string;

  @ApiProperty({ description: 'UUID du profil monteur (ProfilMonteur.id)', example: 'uuid-profil-monteur' })
  @IsUUID()
  monteurId: string;

  @ApiProperty({
    description: 'Montant brut convenu avec le monteur en euros (commission déduite automatiquement)',
    example: 1400,
  })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  montantBrut: number;
}
