// [STANDMATCH] Règle : Endpoints missions — public (PUBLISHED), privé (owner), admin
// Raison : Les statuts sensibles (MATCHING, CONFIRMED...) ne sont visibles qu'aux parties concernées

import {
  Controller,
  Get,
  Post,
  Patch,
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
import { MissionsService } from './missions.service';
import { CreateMissionDto } from './dto/create-mission.dto';
import { UpdateMissionDto } from './dto/update-mission.dto';
import { CreatePosteDto } from './dto/create-poste.dto';
import { UpdatePosteDto } from './dto/update-poste.dto';
import { SearchMissionsDto } from './dto/search-missions.dto';
import { ChangeStatutMissionDto } from './dto/change-statut-mission.dto';
import { ResponseMissionDto, ResponsePosteDto } from './dto/response-mission.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, StatutMission } from '../../common/enums';

@ApiTags('Missions')
@Controller('missions')
export class MissionsController {
  constructor(private readonly missionsService: MissionsService) {}

  // ─── POST /missions — Créer une mission ───────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Créer une mission (statut DRAFT, postes inline optionnels)' })
  @ApiResponse({ status: 201, type: ResponseMissionDto })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateMissionDto,
  ): Promise<ResponseMissionDto> {
    return this.missionsService.create(userId, dto);
  }

  // ─── GET /missions — Recherche publique (PUBLISHED) ───────────
  // IMPORTANT : doit être AVANT /:id pour éviter que 'mes' ou 'admin' soient capturés

  @Public()
  @Get()
  @ApiOperation({ summary: 'Recherche de missions publiées (tous les filtres combinables)' })
  @ApiQuery({ name: 'ville', required: false })
  @ApiQuery({ name: 'dateDebutMin', required: false })
  @ApiQuery({ name: 'dateDebutMax', required: false })
  @ApiQuery({ name: 'certificationRequise', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Liste paginée de missions PUBLISHED' })
  async search(@Query() filters: SearchMissionsDto) {
    return this.missionsService.search(filters);
  }

  // ─── GET /missions/mes — Mes missions (entreprise connectée) ──
  // IMPORTANT : route statique — doit être déclarée AVANT GET /:id

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Get('mes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mes missions (tous statuts, paginées)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Liste paginée de mes missions' })
  async findMesMissions(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.missionsService.findMesMissions(userId, Number(page), Number(limit));
  }

  // ─── GET /missions/admin/toutes — Liste admin ─────────────────
  // IMPORTANT : route statique — doit être déclarée AVANT GET /:id

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/toutes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Liste toutes les missions avec filtre statut' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'statut', required: false, enum: StatutMission })
  async findAllAdmin(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('statut') statut?: StatutMission,
  ) {
    return this.missionsService.findAllAdmin(Number(page), Number(limit), statut);
  }

  // ─── GET /missions/:id — Profil public d'une mission ──────────

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Détail public d\'une mission (PUBLISHED uniquement)' })
  @ApiResponse({ status: 200, type: ResponseMissionDto })
  @ApiResponse({ status: 404, description: 'Mission introuvable ou non publiée' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseMissionDto> {
    return this.missionsService.findOnePublic(id);
  }

  // ─── PATCH /missions/:id — Mise à jour (DRAFT uniquement) ─────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Patch(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mettre à jour une mission (DRAFT uniquement)' })
  @ApiResponse({ status: 200, type: ResponseMissionDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateMissionDto,
  ): Promise<ResponseMissionDto> {
    return this.missionsService.update(id, userId, dto);
  }

  // ─── PATCH /missions/:id/publier — Publication ────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Patch(':id/publier')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Publier une mission (DRAFT → PUBLISHED, requiert ≥ 1 poste OPEN)' })
  @ApiResponse({ status: 200, type: ResponseMissionDto })
  async publier(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ): Promise<ResponseMissionDto> {
    return this.missionsService.publier(id, userId);
  }

  // ─── PATCH /missions/:id/annuler — Annulation ─────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Patch(':id/annuler')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Annuler une mission (DRAFT | PUBLISHED | MATCHING → CANCELLED)' })
  @ApiResponse({ status: 200, type: ResponseMissionDto })
  async annuler(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ): Promise<ResponseMissionDto> {
    return this.missionsService.annuler(id, userId);
  }

  // ─── POST /missions/:id/postes — Ajouter un poste ────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Post(':id/postes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Ajouter un poste à une mission (DRAFT ou PUBLISHED)' })
  @ApiResponse({ status: 201, type: ResponsePosteDto })
  async addPoste(
    @Param('id', ParseUUIDPipe) missionId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePosteDto,
  ): Promise<ResponsePosteDto> {
    return this.missionsService.addPoste(missionId, userId, dto);
  }

  // ─── PATCH /missions/:id/postes/:posteId — Modifier un poste ─

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Patch(':id/postes/:posteId')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Modifier un poste d\'une mission' })
  @ApiResponse({ status: 200, type: ResponsePosteDto })
  async updatePoste(
    @Param('id', ParseUUIDPipe) missionId: string,
    @Param('posteId', ParseUUIDPipe) posteId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePosteDto,
  ): Promise<ResponsePosteDto> {
    return this.missionsService.updatePoste(missionId, posteId, userId, dto);
  }

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINTS ADMIN
  // ═══════════════════════════════════════════════════════════════

  // [STANDMATCH] Règle : Transitions de statut admin — MATCHING, CONFIRMED, IN_PROGRESS, COMPLETED, DISPUTED
  // Raison : Ces transitions sont des actes métier forts — jamais automatiques, toujours manuels
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/statut')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Changer le statut d\'une mission' })
  @ApiResponse({ status: 200, type: ResponseMissionDto })
  async changerStatut(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeStatutMissionDto,
  ): Promise<ResponseMissionDto> {
    return this.missionsService.changerStatut(id, dto.statut);
  }
}
