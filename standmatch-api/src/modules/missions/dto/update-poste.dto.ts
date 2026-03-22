// [STANDMATCH] Règle : Mise à jour partielle d'un poste
// Raison : PartialType génère tous les champs optionnels automatiquement

import { PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreatePosteDto } from './create-poste.dto';
import { StatutPoste } from '../../../common/enums';

export class UpdatePosteDto extends PartialType(CreatePosteDto) {
  // [STANDMATCH] Règle : L'entreprise peut fermer/réouvrir un poste manuellement
  // Raison : Permet de gérer les ajustements avant confirmation admin
  @ApiPropertyOptional({ enum: StatutPoste })
  @IsOptional()
  @IsEnum(StatutPoste)
  statut?: StatutPoste;
}
