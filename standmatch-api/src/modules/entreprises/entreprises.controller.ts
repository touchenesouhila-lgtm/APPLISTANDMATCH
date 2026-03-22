// [STANDMATCH] Règle : Endpoints entreprises — 3 niveaux d'accès
// Raison : Données sensibles (siret, telephone) visibles uniquement par l'entreprise propriétaire et admin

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
import { EntreprisesService } from './entreprises.service';
import { CreateEntrepriseDto } from './dto/create-entreprise.dto';
import { UpdateEntrepriseDto } from './dto/update-entreprise.dto';
import {
  ResponseEntreprisePublicDto,
  ResponseEntreprisePriveeDto,
  ResponseEntrepriseAdminDto,
} from './dto/response-entreprise.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';

@ApiTags('Entreprises')
@Controller('entreprises')
export class EntreprisesController {
  constructor(private readonly entreprisesService: EntreprisesService) {}

  // ─── POST /entreprises — Création du profil entreprise ───────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Créer son profil entreprise (role ENTREPRISE requis)' })
  @ApiResponse({ status: 201, type: ResponseEntreprisePriveeDto })
  @ApiResponse({ status: 409, description: 'Profil déjà existant ou SIRET déjà utilisé' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateEntrepriseDto,
  ): Promise<ResponseEntreprisePriveeDto> {
    return this.entreprisesService.create(userId, dto);
  }

  // ─── GET /entreprises/me — Mon profil complet ─────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Get('me')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mon profil entreprise complet (données privées incluses)' })
  @ApiResponse({ status: 200, type: ResponseEntreprisePriveeDto })
  async findMien(@CurrentUser('id') userId: string): Promise<ResponseEntreprisePriveeDto> {
    return this.entreprisesService.findMien(userId);
  }

  // ─── PATCH /entreprises/me — Mise à jour de mon profil ───────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Patch('me')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mettre à jour mon profil entreprise' })
  @ApiResponse({ status: 200, type: ResponseEntreprisePriveeDto })
  async updateMien(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateEntrepriseDto,
  ): Promise<ResponseEntreprisePriveeDto> {
    return this.entreprisesService.updateMien(userId, dto);
  }

  // ─── GET /entreprises/:id — Profil public par ID ──────────────

  // [STANDMATCH] Règle : Profil public — jamais telephone, siret, coordonnées
  // Raison : Anti-désintermédiation — données sensibles protégées avant mission confirmée
  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Profil public d\'une entreprise' })
  @ApiResponse({ status: 200, type: ResponseEntreprisePublicDto })
  @ApiResponse({ status: 404, description: 'Entreprise introuvable ou inactive' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseEntreprisePublicDto> {
    return this.entreprisesService.findOnePublic(id);
  }

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINTS ADMIN
  // ═══════════════════════════════════════════════════════════════

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/toutes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Liste toutes les entreprises' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAllAdmin(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.entreprisesService.findAllAdmin(Number(page), Number(limit));
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/verifier-siret')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Marquer le SIRET d\'une entreprise comme vérifié' })
  @ApiResponse({ status: 200, type: ResponseEntrepriseAdminDto })
  async verifierSiret(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseEntrepriseAdminDto> {
    return this.entreprisesService.verifierSiret(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/desactiver')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Désactiver un compte entreprise' })
  @ApiResponse({ status: 200, type: ResponseEntrepriseAdminDto })
  async desactiver(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseEntrepriseAdminDto> {
    return this.entreprisesService.desactiver(id);
  }
}
