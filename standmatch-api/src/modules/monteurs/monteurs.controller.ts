// [STANDMATCH] Règle : Endpoints monteurs avec moteur de recherche avancé
// Raison : GET /monteurs = recherche multi-filtres — QueryBuilder uniquement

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
import { MonteursService } from './monteurs.service';
import { CreateMonteurDto } from './dto/create-monteur.dto';
import { UpdateMonteurDto } from './dto/update-monteur.dto';
import { SearchMonteursDto } from './dto/search-monteurs.dto';
import {
  ResponseMonteurPublicDto,
  ResponseMonteurPriveDto,
  ResponseMonteurAdminDto,
} from './dto/response-monteur.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, StatutMonteur } from '../../common/enums';

@ApiTags('Monteurs')
@Controller('monteurs')
export class MonteursController {
  constructor(private readonly monteursService: MonteursService) {}

  // ─── POST /monteurs — Création du profil monteur ──────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Créer son profil monteur (role MONTEUR requis)' })
  @ApiResponse({ status: 201, type: ResponseMonteurPriveDto })
  @ApiResponse({ status: 409, description: 'Profil déjà existant' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateMonteurDto,
  ): Promise<ResponseMonteurPriveDto> {
    return this.monteursService.create(userId, dto);
  }

  // ─── GET /monteurs — MOTEUR DE RECHERCHE AVANCÉ ───────────────

  // [STANDMATCH] Règle : Tous les filtres sont combinables
  // Raison : Différenciateur clé de la plateforme — voir CLAUDE.md pour la liste complète
  @Public()
  @Get()
  @ApiOperation({
    summary: 'Recherche avancée de monteurs (tous les filtres combinables)',
    description: `
Filtres disponibles (tous optionnels) :
- **ville** : Recherche LIKE insensible à la casse
- **rayon** + **latitude** + **longitude** : Périmètre géographique (Haversine)
- **certifications** : Types requis séparés par virgule (AND logic) — ex: \`CACES_R489,HABILITATION_ELECTRIQUE\`
- **sousType** : Précision du type de certification (ex: B1, H0)
- **disponibleDu** + **disponibleAu** : Disponible sur toute la plage
- **disponibleLe** : Disponible ce jour précis
- **disponibleMaintenant** : Flag disponible=true sur le profil
- **tarifMax** : Tarif journalier ≤ valeur (€)
- **experienceMin** : Années d'expérience ≥ valeur
- **noteMin** : Note moyenne ≥ valeur (ex: 4.0)
- **nombreMissionsMin** : Missions réalisées ≥ valeur
- **page** / **limit** : Pagination (max 50 par page)
    `,
  })
  @ApiQuery({ name: 'ville', required: false })
  @ApiQuery({ name: 'rayon', required: false, type: Number })
  @ApiQuery({ name: 'latitude', required: false, type: Number })
  @ApiQuery({ name: 'longitude', required: false, type: Number })
  @ApiQuery({ name: 'certifications', required: false, example: 'CACES_R489,HABILITATION_ELECTRIQUE' })
  @ApiQuery({ name: 'sousType', required: false })
  @ApiQuery({ name: 'disponibleDu', required: false })
  @ApiQuery({ name: 'disponibleAu', required: false })
  @ApiQuery({ name: 'disponibleLe', required: false })
  @ApiQuery({ name: 'disponibleMaintenant', required: false, type: Boolean })
  @ApiQuery({ name: 'tarifMax', required: false, type: Number })
  @ApiQuery({ name: 'experienceMin', required: false, type: Number })
  @ApiQuery({ name: 'noteMin', required: false, type: Number })
  @ApiQuery({ name: 'nombreMissionsMin', required: false, type: Number })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Liste paginée de monteurs APPROVED' })
  async search(@Query() filters: SearchMonteursDto) {
    return this.monteursService.search(filters);
  }

  // ─── GET /monteurs/me — Mon profil complet ────────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Get('me')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mon profil monteur complet (données privées incluses)' })
  @ApiResponse({ status: 200, type: ResponseMonteurPriveDto })
  async findMien(@CurrentUser('id') userId: string): Promise<ResponseMonteurPriveDto> {
    return this.monteursService.findMien(userId);
  }

  // ─── PATCH /monteurs/me — Mise à jour de mon profil ──────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Patch('me')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mettre à jour mon profil monteur' })
  @ApiResponse({ status: 200, type: ResponseMonteurPriveDto })
  async updateMien(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateMonteurDto,
  ): Promise<ResponseMonteurPriveDto> {
    return this.monteursService.updateMien(userId, dto);
  }

  // ─── GET /monteurs/:id — Profil public avec certifications ───

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Profil public d\'un monteur (certifications vérifiées incluses)' })
  @ApiResponse({ status: 200, type: ResponseMonteurPublicDto })
  @ApiResponse({ status: 404, description: 'Monteur introuvable ou non approuvé' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseMonteurPublicDto> {
    return this.monteursService.findOnePublic(id);
  }

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINTS ADMIN
  // ═══════════════════════════════════════════════════════════════

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/tous')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Liste tous les profils monteurs avec filtre statut' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'statut', required: false, enum: StatutMonteur })
  async findAllAdmin(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('statut') statut?: StatutMonteur,
  ) {
    return this.monteursService.findAllAdmin(Number(page), Number(limit), statut);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/approuver')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Approuver un profil monteur' })
  @ApiResponse({ status: 200, type: ResponseMonteurAdminDto })
  async approuver(@Param('id', ParseUUIDPipe) id: string): Promise<ResponseMonteurAdminDto> {
    return this.monteursService.approuver(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/rejeter')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Rejeter un profil monteur' })
  @ApiResponse({ status: 200, type: ResponseMonteurAdminDto })
  async rejeter(@Param('id', ParseUUIDPipe) id: string): Promise<ResponseMonteurAdminDto> {
    return this.monteursService.rejeter(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/suspendre')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Suspendre un profil monteur' })
  @ApiResponse({ status: 200, type: ResponseMonteurAdminDto })
  async suspendre(@Param('id', ParseUUIDPipe) id: string): Promise<ResponseMonteurAdminDto> {
    return this.monteursService.suspendre(id);
  }
}
