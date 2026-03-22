// [STANDMATCH] Règle : Création du profil entreprise
// Raison : L'entreprise renseigne ses informations lors de l'inscription

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  Matches,
  Length,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateEntrepriseDto {
  @ApiProperty({ example: 'Déco Events SAS' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nomEntreprise: string;

  @ApiPropertyOptional({
    example: '12345678901234',
    description: 'SIRET — 14 chiffres (optionnel à l\'inscription, requis pour facturation)',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{14}$/, { message: 'Le SIRET doit contenir exactement 14 chiffres' })
  siret?: string;

  @ApiPropertyOptional({
    example: 'Standiste',
    description: 'Secteur : Standiste, Agence événementielle, Organisateur de salon, etc.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  secteur?: string;

  @ApiPropertyOptional({ example: 'Lyon' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  ville?: string;

  @ApiPropertyOptional({ example: '+33456789012' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  telephone?: string;

  @ApiPropertyOptional({ example: '12 rue de la Foire, 69000 Lyon' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  adresseFacturation?: string;

  @ApiPropertyOptional({ example: 'Marie Dupont' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  nomContact?: string;
}
