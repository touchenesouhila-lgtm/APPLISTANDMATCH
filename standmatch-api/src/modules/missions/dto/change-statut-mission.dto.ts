// [STANDMATCH] Règle : Changement de statut mission par l'admin uniquement
// Raison : Les transitions de statut critiques (MATCHING → CONFIRMED → IN_PROGRESS) sont manuelles

import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { StatutMission } from '../../../common/enums';

export class ChangeStatutMissionDto {
  @ApiProperty({ enum: StatutMission })
  @IsEnum(StatutMission)
  statut: StatutMission;
}
