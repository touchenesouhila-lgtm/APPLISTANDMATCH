// [STANDMATCH] Règle : Endpoints paiements — déclenchement admin, consultation monteur
// Raison : Le monteur ne déclenche jamais son propre versement — c'est toujours l'admin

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
import { PaiementsService } from './paiements.service';
import { CreatePaiementDto } from './dto/create-paiement.dto';
import { SetStripeAccountDto } from './dto/set-stripe-account.dto';
import {
  ResponsePaiementDto,
  ResponsePaiementAdminDto,
} from './dto/response-paiement.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, StatutPaiement } from '../../common/enums';

@ApiTags('Paiements')
@Controller('paiements')
export class PaiementsController {
  constructor(private readonly paiementsService: PaiementsService) {}

  // ─── GET /paiements/mes — Mes versements (monteur) ────────────
  // IMPORTANT : route statique AVANT /:id

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Get('mes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mes versements reçus (montantNet, statut, dates)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Liste paginée de mes versements' })
  async findMesPaiements(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.paiementsService.findMesPaiements(userId, Number(page), Number(limit));
  }

  // ─── GET /paiements/admin/toutes — Liste admin ────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/toutes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Tous les paiements avec filtre statut' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'statut', required: false, enum: StatutPaiement })
  async findAllAdmin(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('statut') statut?: StatutPaiement,
  ) {
    return this.paiementsService.findAllAdmin(Number(page), Number(limit), statut);
  }

  // ─── POST /paiements — Créer un paiement PENDING (ADMIN) ──────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: '[ADMIN] Créer un versement PENDING (nécessite une facture PAID sur la mission)',
    description: 'La commission est calculée automatiquement depuis STRIPE_COMMISSION_RATE.',
  })
  @ApiResponse({ status: 201, type: ResponsePaiementAdminDto })
  async creerPaiement(
    @Body() dto: CreatePaiementDto,
  ): Promise<ResponsePaiementAdminDto> {
    return this.paiementsService.creerPaiement(dto);
  }

  // ─── PATCH /paiements/admin/monteur/:id/compte-stripe ─────────

  // [STANDMATCH] Règle : Association Stripe Connect = acte admin
  // Raison : Le monteur ne renseigne pas lui-même son compte Stripe Connect dans le MVP
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/monteur/:monteurId/compte-stripe')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Associer un compte Stripe Connect à un monteur (acct_xxxxx)' })
  @ApiResponse({ status: 200, schema: { properties: { monteurId: { type: 'string' }, stripeAccountId: { type: 'string' } } } })
  async setStripeAccount(
    @Param('monteurId', ParseUUIDPipe) monteurId: string,
    @Body() dto: SetStripeAccountDto,
  ) {
    return this.paiementsService.setStripeAccount(monteurId, dto.stripeAccountId);
  }

  // ─── PATCH /paiements/admin/:id/declencher — Virement Stripe ─

  // [STANDMATCH] Règle : Déclenchement = appel Stripe Connect transfer — irréversible
  // Raison : Action critique — PROCESSING → PAID ou FAILED selon la réponse Stripe
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/declencher')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: '[ADMIN] Déclencher le virement Stripe Connect vers le monteur (PENDING → PAID ou FAILED)',
    description: 'Le monteur doit avoir un compte Stripe Connect configuré (acct_xxxxx).',
  })
  @ApiResponse({ status: 200, type: ResponsePaiementAdminDto })
  async declencherVersement(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponsePaiementAdminDto> {
    return this.paiementsService.declencherVersement(id);
  }

  // ─── PATCH /paiements/admin/:id/echec — Marquer échoué ───────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/echec')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Marquer un paiement comme échoué (pour retraitement)' })
  @ApiResponse({ status: 200, type: ResponsePaiementAdminDto })
  async marquerEchoue(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponsePaiementAdminDto> {
    return this.paiementsService.marquerEchoue(id);
  }
}
