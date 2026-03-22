// [STANDMATCH] Règle : Endpoints candidatures — monteur postule, admin valide, entreprise consulte
// Raison : Modèle semi-manuel — l'entreprise ne peut jamais accepter/rejeter directement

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
import { CandidaturesService } from './candidatures.service';
import { CreateCandidatureDto } from './dto/create-candidature.dto';
import { ResponseCandidatureDto } from './dto/response-candidature.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, StatutCandidature } from '../../common/enums';

@ApiTags('Candidatures')
@Controller('candidatures')
export class CandidaturesController {
  constructor(private readonly candidaturesService: CandidaturesService) {}

  // ─── POST /candidatures — Postuler à un poste ─────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Postuler à un poste (MONTEUR APPROVED requis)',
    description: 'Le poste doit être OPEN et la mission PUBLISHED. Une seule candidature par poste.',
  })
  @ApiResponse({ status: 201, type: ResponseCandidatureDto })
  @ApiResponse({ status: 403, description: 'Profil non approuvé ou poste non disponible' })
  @ApiResponse({ status: 409, description: 'Candidature déjà existante pour ce poste' })
  async postuler(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCandidatureDto,
  ): Promise<ResponseCandidatureDto> {
    return this.candidaturesService.postuler(userId, dto);
  }

  // ─── GET /candidatures/mes — Mes candidatures (monteur) ───────
  // IMPORTANT : route statique déclarée AVANT /:id

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Get('mes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mes candidatures avec contexte poste + mission' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Liste paginée de mes candidatures' })
  async findMesCandidatures(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.candidaturesService.findMesCandidatures(userId, Number(page), Number(limit));
  }

  // ─── GET /candidatures/admin/toutes — Liste admin ─────────────
  // IMPORTANT : route statique déclarée AVANT /:id

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/toutes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Liste toutes les candidatures avec filtre statut' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'statut', required: false, enum: StatutCandidature })
  async findAllAdmin(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('statut') statut?: StatutCandidature,
  ) {
    return this.candidaturesService.findAllAdmin(Number(page), Number(limit), statut);
  }

  // ─── GET /candidatures/poste/:posteId — Candidatures d'un poste ─

  // [STANDMATCH] Règle : L'entreprise consulte les candidats pour son poste
  // Raison : Elle voit les profils mais c'est l'admin qui valide — jamais l'entreprise
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Get('poste/:posteId')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Candidatures reçues pour un poste (entreprise propriétaire)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Liste paginée des candidatures pour ce poste' })
  async findCandidaturesByPoste(
    @Param('posteId', ParseUUIDPipe) posteId: string,
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.candidaturesService.findCandidaturesByPoste(
      posteId,
      userId,
      Number(page),
      Number(limit),
    );
  }

  // ─── PATCH /candidatures/:id/retirer — Retrait (monteur) ──────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Patch(':id/retirer')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Retirer sa candidature (PENDING → WITHDRAWN)' })
  @ApiResponse({ status: 200, type: ResponseCandidatureDto })
  async retirer(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ): Promise<ResponseCandidatureDto> {
    return this.candidaturesService.retirer(id, userId);
  }

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINTS ADMIN — Matching
  // ═══════════════════════════════════════════════════════════════

  // [STANDMATCH] Règle : Seul l'admin accepte/rejette — jamais l'entreprise
  // Raison : Modèle semi-manuel — les fondateurs garantissent la qualité du matching

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/accepter')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: '[ADMIN] Accepter une candidature (PENDING → ACCEPTED)',
    description: 'Si le quota du poste est atteint, le poste passe automatiquement à FILLED.',
  })
  @ApiResponse({ status: 200, type: ResponseCandidatureDto })
  async accepter(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseCandidatureDto> {
    return this.candidaturesService.accepter(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/rejeter')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Rejeter une candidature (PENDING → REJECTED)' })
  @ApiResponse({ status: 200, type: ResponseCandidatureDto })
  async rejeter(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseCandidatureDto> {
    return this.candidaturesService.rejeter(id);
  }
}
