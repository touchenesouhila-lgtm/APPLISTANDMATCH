// [STANDMATCH] Règle : Endpoints disponibilités — lecture publique, écriture monteur-only
// Raison : Les disponibilités sont affichées sur le profil public pour faciliter le matching

import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { DisponibilitesService } from './disponibilites.service';
import {
  UpsertDisponibilitesDto,
  UpsertRangeDto,
  DeleteRangeDto,
} from './dto/upsert-disponibilite.dto';
import {
  ResponseDisponibiliteDto,
  ResponseDisponibiliteMoisDto,
} from './dto/response-disponibilite.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';

@ApiTags('Disponibilités')
@Controller('disponibilites')
export class DisponibilitesController {
  constructor(private readonly disponibilitesService: DisponibilitesService) {}

  // ─── PUT /disponibilites/me — Upsert en masse ─────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Put('me')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Définir ses disponibilités (upsert en masse — max 90 entrées)',
    description: 'Crée ou met à jour chaque date. Idempotent grâce à la contrainte unique (monteurId, date).',
  })
  @ApiResponse({ status: 200, type: [ResponseDisponibiliteDto] })
  async upsertBulk(
    @CurrentUser('id') userId: string,
    @Body() dto: UpsertDisponibilitesDto,
  ): Promise<ResponseDisponibiliteDto[]> {
    return this.disponibilitesService.upsertBulk(userId, dto);
  }

  // ─── PUT /disponibilites/me/range — Upsert sur une plage ──────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Put('me/range')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Définir sa disponibilité sur une plage de dates (max 90 jours)',
    description: 'Toutes les dates de la plage prennent la même valeur disponible.',
  })
  @ApiResponse({ status: 200, schema: { example: { count: 30 } } })
  async upsertRange(
    @CurrentUser('id') userId: string,
    @Body() dto: UpsertRangeDto,
  ): Promise<{ count: number }> {
    return this.disponibilitesService.upsertRange(userId, dto);
  }

  // ─── GET /disponibilites/me — Mes disponibilités ──────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Get('me')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mes disponibilités (filtre optionnel par mois YYYY-MM)' })
  @ApiQuery({ name: 'mois', required: false, example: '2025-06' })
  @ApiResponse({ status: 200, type: [ResponseDisponibiliteDto] })
  async findMiennes(
    @CurrentUser('id') userId: string,
    @Query('mois') mois?: string,
  ): Promise<ResponseDisponibiliteDto[]> {
    return this.disponibilitesService.findMiennes(userId, mois);
  }

  // ─── GET /disponibilites/me/mois/:mois — Vue calendrier ───────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Get('me/mois/:mois')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Vue calendrier mensuel de mes disponibilités' })
  @ApiParam({ name: 'mois', example: '2025-06' })
  @ApiResponse({ status: 200, type: ResponseDisponibiliteMoisDto })
  async findMiennesParMois(
    @CurrentUser('id') userId: string,
    @Param('mois') mois: string,
  ): Promise<ResponseDisponibiliteMoisDto> {
    return this.disponibilitesService.findMiennesParMois(userId, mois);
  }

  // ─── DELETE /disponibilites/me/:date — Supprimer une date ─────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Delete('me/:date')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Supprimer la disponibilité d\'une date précise' })
  @ApiParam({ name: 'date', example: '2025-06-15' })
  async removeDate(
    @CurrentUser('id') userId: string,
    @Param('date') date: string,
  ): Promise<void> {
    return this.disponibilitesService.removeDate(userId, date);
  }

  // ─── DELETE /disponibilites/me/range — Supprimer une plage ───

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Delete('me/range')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Supprimer les disponibilités sur une plage de dates' })
  @ApiResponse({ status: 200, schema: { example: { count: 15 } } })
  async removeRange(
    @CurrentUser('id') userId: string,
    @Body() dto: DeleteRangeDto,
  ): Promise<{ count: number }> {
    return this.disponibilitesService.removeRange(userId, dto);
  }

  // ─── Endpoints publics — lecture des disponibilités d'un monteur ─

  @Public()
  @Get('monteur/:monteurId')
  @ApiOperation({ summary: 'Disponibilités publiques d\'un monteur (filtre par mois)' })
  @ApiParam({ name: 'monteurId', description: 'UUID du profil monteur' })
  @ApiQuery({ name: 'mois', required: false, example: '2025-06' })
  @ApiResponse({ status: 200, type: [ResponseDisponibiliteDto] })
  async findByMonteur(
    @Param('monteurId') monteurId: string,
    @Query('mois') mois?: string,
  ): Promise<ResponseDisponibiliteDto[]> {
    return this.disponibilitesService.findByMonteur(monteurId, mois);
  }

  @Public()
  @Get('monteur/:monteurId/mois/:mois')
  @ApiOperation({ summary: 'Vue calendrier mensuel d\'un monteur (publique)' })
  @ApiParam({ name: 'monteurId', description: 'UUID du profil monteur' })
  @ApiParam({ name: 'mois', example: '2025-06' })
  @ApiResponse({ status: 200, type: ResponseDisponibiliteMoisDto })
  async findByMonteurParMois(
    @Param('monteurId') monteurId: string,
    @Param('mois') mois: string,
  ): Promise<ResponseDisponibiliteMoisDto> {
    return this.disponibilitesService.findByMonteurParMois(monteurId, mois);
  }
}
