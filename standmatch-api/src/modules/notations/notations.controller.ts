// [STANDMATCH] Règle : Endpoints notations — noter = MONTEUR ou ENTREPRISE, lire = public, supprimer = ADMIN
// Raison : Les notations sont publiques (confiance) mais seul l'admin peut les modérer

import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { NotationsService } from './notations.service';
import { CreateNotationDto } from './dto/create-notation.dto';
import { ResponseNotationDto } from './dto/response-notation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { UserRole } from '../../common/enums';

@ApiTags('Notations')
@Controller('notations')
export class NotationsController {
  constructor(private readonly notationsService: NotationsService) {}

  // ─── POST /notations — Créer une notation ──────────────────────

  // [STANDMATCH] Règle : Notation accessible MONTEUR + ENTREPRISE
  // Raison : La notation est bidirectionnelle — chaque partie évalue l'autre après COMPLETED
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR, UserRole.ENTREPRISE)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Créer une notation après mission COMPLETED',
    description:
      'ENTREPRISE → MONTEUR ou MONTEUR → ENTREPRISE. ' +
      'Requiert une candidature ACCEPTED sur la mission.',
  })
  @ApiResponse({ status: 201, type: ResponseNotationDto })
  async noter(
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Body() dto: CreateNotationDto,
  ): Promise<ResponseNotationDto> {
    return this.notationsService.noter(userId, userRole, dto);
  }

  // ─── GET /notations/monteur/:monteurId — Notations d'un monteur ─

  @Public()
  @Get('monteur/:monteurId')
  @ApiOperation({ summary: 'Liste des notations reçues par un monteur (public)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Liste paginée des notations du monteur' })
  async findByMonteur(
    @Param('monteurId', ParseUUIDPipe) monteurId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.notationsService.findByMonteur(monteurId, Number(page), Number(limit));
  }

  // ─── GET /notations/entreprise/:entrepriseId — Notations d'une entreprise ─

  @Public()
  @Get('entreprise/:entrepriseId')
  @ApiOperation({ summary: 'Liste des notations reçues par une entreprise (public)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Liste paginée des notations de l\'entreprise' })
  async findByEntreprise(
    @Param('entrepriseId', ParseUUIDPipe) entrepriseId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.notationsService.findByEntreprise(entrepriseId, Number(page), Number(limit));
  }

  // ─── DELETE /notations/admin/:id — Suppression admin ─────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Delete('admin/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Supprimer une notation abusive (recalcule la note moyenne)' })
  @ApiResponse({ status: 204, description: 'Notation supprimée, note moyenne recalculée' })
  async supprimerAdmin(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.notationsService.supprimerAdmin(id);
  }
}
