import { ApiProperty } from '@nestjs/swagger';

export class ResponseDisponibiliteDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  monteurId: string;

  @ApiProperty({ example: '2025-06-15' })
  date: string;

  @ApiProperty()
  disponible: boolean;

  @ApiProperty()
  updatedAt: Date;
}

/** Résumé mensuel pour l'affichage calendrier */
export class ResponseDisponibiliteMoisDto {
  @ApiProperty({ example: '2025-06' })
  mois: string;

  @ApiProperty({ description: 'Dates disponibles (YYYY-MM-DD)', type: [String] })
  disponibles: string[];

  @ApiProperty({ description: 'Dates non disponibles (YYYY-MM-DD)', type: [String] })
  indisponibles: string[];
}
