// [STANDMATCH] Règle : Endpoints messagerie — aucune donnée sensible en sortie
// Raison : contenuOriginal réservé aux admins — jamais exposé aux utilisateurs standards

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
import { MessagerieService } from './messagerie.service';
import { SendMessageDto } from './dto/send-message.dto';
import {
  ResponseMessageDto,
  ResponseMessageAdminDto,
  ResponseConversationDto,
} from './dto/response-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';

@ApiTags('Messagerie')
@Controller('messagerie')
export class MessagerieController {
  constructor(private readonly messagerieService: MessagerieService) {}

  // ─── POST /messagerie — Envoyer un message ────────────────────

  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Envoyer un message (filtrage anti-désintermédiation automatique)',
    description: 'Les coordonnées (téléphone, email, liens WhatsApp/Telegram/Signal/LinkedIn) sont automatiquement masquées.',
  })
  @ApiResponse({ status: 201, type: ResponseMessageDto })
  async envoyer(
    @CurrentUser('id') expediteurId: string,
    @Body() dto: SendMessageDto,
  ): Promise<ResponseMessageDto> {
    return this.messagerieService.envoyer(expediteurId, dto);
  }

  // ─── GET /messagerie/conversations — Liste des conversations ──
  // IMPORTANT : route statique AVANT /:id

  @UseGuards(JwtAuthGuard)
  @Get('conversations')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Liste de mes conversations (dernier message + compteur non lus)' })
  @ApiResponse({ status: 200, type: [ResponseConversationDto] })
  async findConversations(
    @CurrentUser('id') userId: string,
  ): Promise<ResponseConversationDto[]> {
    return this.messagerieService.findConversations(userId);
  }

  // ─── GET /messagerie/non-lus — Compteur de messages non lus ──

  @UseGuards(JwtAuthGuard)
  @Get('non-lus')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Nombre de messages non lus (pour le badge mobile)' })
  @ApiResponse({ status: 200, schema: { properties: { count: { type: 'number' } } } })
  async countNonLus(@CurrentUser('id') userId: string): Promise<{ count: number }> {
    return this.messagerieService.countNonLus(userId);
  }

  // ─── GET /messagerie/admin/messages — Liste admin ─────────────
  // IMPORTANT : route statique AVANT les routes paramétrées

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/messages')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: '[ADMIN] Tous les messages avec contenuOriginal (modération)',
    description: 'Accès aux messages filtrés uniquement via ?onlyFiltres=true',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'onlyFiltres',
    required: false,
    type: Boolean,
    description: 'Si true, retourne uniquement les messages où le filtre a masqué du contenu',
  })
  @ApiResponse({ status: 200, type: [ResponseMessageAdminDto] })
  async findAllAdmin(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('onlyFiltres') onlyFiltres?: string,
  ) {
    return this.messagerieService.findAllAdmin(
      Number(page),
      Number(limit),
      onlyFiltres === 'true',
    );
  }

  // ─── GET /messagerie/conversations/:otherUserId ───────────────

  @UseGuards(JwtAuthGuard)
  @Get('conversations/:otherUserId')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Messages échangés avec un utilisateur spécifique (paginés, marqués lus)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'missionId', required: false, description: 'Filtrer par mission' })
  @ApiResponse({ status: 200, description: 'Liste paginée des messages de cette conversation' })
  async findConversationWith(
    @Param('otherUserId', ParseUUIDPipe) otherUserId: string,
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 50,
    @Query('missionId') missionId?: string,
  ) {
    return this.messagerieService.findConversationWith(
      userId,
      otherUserId,
      Number(page),
      Number(limit),
      missionId,
    );
  }

  // ─── PATCH /messagerie/:id/lu — Marquer comme lu ─────────────

  @UseGuards(JwtAuthGuard)
  @Patch(':id/lu')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Marquer un message comme lu (destinataire uniquement)' })
  @ApiResponse({ status: 200, type: ResponseMessageDto })
  async marquerLu(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ): Promise<ResponseMessageDto> {
    return this.messagerieService.marquerLu(id, userId);
  }
}
