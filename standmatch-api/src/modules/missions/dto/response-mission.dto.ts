// [STANDMATCH] Règle : Réponse mission avec postes imbriqués
// Raison : Un poste sans sa mission n'a pas de sens — on retourne toujours les deux ensemble

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TypeCertification, StatutPoste, StatutMission } from '../../../common/enums';

export class ResponsePosteDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  missionId: string;

  @ApiProperty()
  intitule: string;

  @ApiPropertyOptional({ enum: TypeCertification })
  certificationRequise: TypeCertification | null;

  @ApiPropertyOptional()
  sousTypeRequis: string | null;

  @ApiProperty()
  nombrePersonnes: number;

  @ApiPropertyOptional()
  tarifJournalierMax: number | null;

  @ApiPropertyOptional()
  ville: string | null;

  @ApiPropertyOptional()
  dateDebut: string | null;

  @ApiPropertyOptional()
  dateFin: string | null;

  @ApiProperty({ enum: StatutPoste })
  statut: StatutPoste;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class ResponseMissionDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  entrepriseId: string;

  @ApiProperty()
  titre: string;

  @ApiPropertyOptional()
  description: string | null;

  @ApiProperty()
  ville: string;

  @ApiProperty()
  dateDebut: string;

  @ApiProperty()
  dateFin: string;

  @ApiProperty({ enum: StatutMission })
  statut: StatutMission;

  @ApiPropertyOptional()
  budgetTotal: number | null;

  @ApiProperty({ type: [ResponsePosteDto] })
  postes: ResponsePosteDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
