// [STANDMATCH] Règle : Endpoints factures — flux financier semi-manuel
// Raison : Création + envoi = ADMIN — paiement = ENTREPRISE via Stripe — confirmation = webhook ou admin

import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  Req,
  Headers,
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
import { FacturesService } from './factures.service';
import { CreateFactureDto } from './dto/create-facture.dto';
import {
  ResponseFactureDto,
  ResponseClientSecretDto,
} from './dto/response-facture.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, StatutFacture } from '../../common/enums';

@ApiTags('Factures')
@Controller('factures')
export class FacturesController {
  constructor(private readonly facturesService: FacturesService) {}

  // ─── POST /factures — Créer une facture (ADMIN) ───────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Créer une facture DRAFT pour une mission COMPLETED' })
  @ApiResponse({ status: 201, type: ResponseFactureDto })
  async creerFacture(@Body() dto: CreateFactureDto): Promise<ResponseFactureDto> {
    return this.facturesService.creerFacture(dto);
  }

  // ─── POST /factures/webhook/stripe — Webhook Stripe ──────────
  // IMPORTANT : @Public — pas de JWT. Signature Stripe vérifiée dans le service.
  // Route statique déclarée AVANT /:id

  @Public()
  @Post('webhook/stripe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Webhook Stripe — confirmation automatique du paiement (payment_intent.succeeded)',
    description: 'Endpoint appelé par Stripe. Signature vérifiée via STRIPE_WEBHOOK_SECRET.',
  })
  async stripeWebhook(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Req() req: any,
    @Headers('stripe-signature') signature: string,
  ): Promise<{ received: boolean }> {
    await this.facturesService.handleStripeWebhook(
      req.rawBody as Buffer,
      signature,
    );
    return { received: true };
  }

  // ─── GET /factures/mes — Mes factures (entreprise) ───────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Get('mes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mes factures (entreprise connectée)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findMesFactures(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.facturesService.findMesFactures(userId, Number(page), Number(limit));
  }

  // ─── GET /factures/admin/toutes — Liste admin ─────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/toutes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Toutes les factures avec filtre statut' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'statut', required: false, enum: StatutFacture })
  async findAllAdmin(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('statut') statut?: StatutFacture,
  ) {
    return this.facturesService.findAllAdmin(Number(page), Number(limit), statut);
  }

  // ─── GET /factures/:id — Détail d'une facture ─────────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE, UserRole.ADMIN)
  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Détail d\'une facture (entreprise propriétaire ou admin)' })
  @ApiResponse({ status: 200, type: ResponseFactureDto })
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: UserRole,
  ): Promise<ResponseFactureDto> {
    return this.facturesService.findById(id, userId, role === UserRole.ADMIN);
  }

  // ─── POST /factures/:id/paiement — Initier le paiement ───────

  // [STANDMATCH] Règle : Le client_secret Stripe est récupéré à la demande — jamais stocké
  // Raison : Sécurité Stripe — le client_secret est éphémère et lié au PaymentIntent
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTREPRISE)
  @Post(':id/paiement')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Obtenir le client_secret Stripe pour payer une facture',
    description: 'Retourne le client_secret à utiliser avec Stripe.js côté frontend.',
  })
  @ApiResponse({ status: 201, type: ResponseClientSecretDto })
  async obtenirClientSecret(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ): Promise<ResponseClientSecretDto> {
    return this.facturesService.obtenirClientSecret(id, userId);
  }

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINTS ADMIN — Transitions de statut
  // ═══════════════════════════════════════════════════════════════

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/envoyer')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Envoyer une facture (DRAFT → SENT + création PaymentIntent Stripe)' })
  @ApiResponse({ status: 200, type: ResponseFactureDto })
  async envoyerFacture(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseFactureDto> {
    return this.facturesService.envoyerFacture(id);
  }

  // [STANDMATCH] Règle : Confirmation manuelle admin — alternative au webhook
  // Raison : Permet de valider les paiements reçus hors Stripe (virement, chèque) ou en test
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/payer')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Confirmer manuellement le paiement d\'une facture (SENT/OVERDUE → PAID)' })
  @ApiResponse({ status: 200, type: ResponseFactureDto })
  async confirmerPaiement(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseFactureDto> {
    return this.facturesService.confirmerPaiement(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/retard')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Marquer une facture en retard (SENT → OVERDUE)' })
  @ApiResponse({ status: 200, type: ResponseFactureDto })
  async marquerEnRetard(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseFactureDto> {
    return this.facturesService.marquerEnRetard(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/annuler')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Annuler une facture (interdit si PAID)' })
  @ApiResponse({ status: 200, type: ResponseFactureDto })
  async annuler(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseFactureDto> {
    return this.facturesService.annuler(id);
  }
}
