// [STANDMATCH] Règle : Filtres de recherche avancée — tous combinables
// Raison : Différenciateur clé de la plateforme — QueryBuilder uniquement (jamais findBy)

import {
  IsOptional,
  IsString,
  IsNumber,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsArray,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TypeCertification } from '../../../common/enums';

export class SearchMonteursDto {
  // ─── Localisation ─────────────────────────────────────────────

  @ApiPropertyOptional({ example: 'Paris', description: 'Recherche LIKE insensible à la casse' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  ville?: string;

  @ApiPropertyOptional({ example: 50, description: 'Rayon en km (requiert latitude + longitude)' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(500)
  @Type(() => Number)
  rayon?: number;

  @ApiPropertyOptional({ example: 48.8566 })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  @Type(() => Number)
  latitude?: number;

  @ApiPropertyOptional({ example: 2.3522 })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  @Type(() => Number)
  longitude?: number;

  // ─── Certifications ───────────────────────────────────────────

  // [STANDMATCH] Règle : Filtre multi-certifications
  // Raison : Le monteur doit avoir TOUTES les certifications demandées (AND logic)
  // Syntaxe URL : ?certifications=CACES_R489,HABILITATION_ELECTRIQUE
  @ApiPropertyOptional({
    description: 'Types de certifications requis (séparés par virgule) — AND logic',
    example: 'CACES_R489,HABILITATION_ELECTRIQUE',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TypeCertification, { each: true })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.split(',').map((v: string) => v.trim()) : value,
  )
  certifications?: TypeCertification[];

  @ApiPropertyOptional({
    example: 'B1',
    description: 'Sous-type de certification (ex: B1, H0, BR pour habilitations électriques)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  sousType?: string;

  // ─── Disponibilité ────────────────────────────────────────────

  @ApiPropertyOptional({ example: '2025-06-10', description: 'Disponible à partir de cette date' })
  @IsOptional()
  @IsDateString()
  disponibleDu?: string;

  @ApiPropertyOptional({ example: '2025-06-20', description: 'Disponible jusqu\'à cette date' })
  @IsOptional()
  @IsDateString()
  disponibleAu?: string;

  @ApiPropertyOptional({ example: '2025-06-15', description: 'Disponible ce jour précis' })
  @IsOptional()
  @IsDateString()
  disponibleLe?: string;

  @ApiPropertyOptional({ example: true, description: 'Disponible maintenant (flag disponible=true sur le profil)' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  disponibleMaintenant?: boolean;

  // ─── Tarif & Expérience ──────────────────────────────────────

  @ApiPropertyOptional({ example: 350, description: 'Tarif journalier maximum (€)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  tarifMax?: number;

  @ApiPropertyOptional({ example: 3, description: 'Années d\'expérience minimum' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  @Type(() => Number)
  experienceMin?: number;

  // ─── Note & Historique ────────────────────────────────────────

  @ApiPropertyOptional({ example: 4.0, description: 'Note moyenne minimum (1-5)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(5)
  @Type(() => Number)
  noteMin?: number;

  @ApiPropertyOptional({ example: 5, description: 'Nombre de missions réalisées minimum' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  nombreMissionsMin?: number;

  // ─── Pagination ───────────────────────────────────────────────

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  // [STANDMATCH] Règle : Limit max 50 — mobile-first, optimisation réseau
  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(50)
  @Type(() => Number)
  limit?: number = 20;
}
