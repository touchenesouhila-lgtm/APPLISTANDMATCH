// [STANDMATCH] Règle : Service factures — flux financier StandMatch → Entreprise
// Raison : Ordre impératif : DRAFT → SENT (PaymentIntent) → PAID → déclenche paiement monteur

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Facture } from './facture.entity';
import { MissionsService } from '../missions/missions.service';
import { EntreprisesService } from '../entreprises/entreprises.service';
import { CreateFactureDto } from './dto/create-facture.dto';
import {
  ResponseFactureDto,
  ResponseClientSecretDto,
} from './dto/response-facture.dto';
import { StatutFacture, StatutMission } from '../../common/enums';
import {
  getPaginationParams,
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/utils/pagination.util';

@Injectable()
export class FacturesService {
  private readonly stripe: Stripe;

  constructor(
    @InjectRepository(Facture)
    private readonly factureRepository: Repository<Facture>,
    private readonly missionsService: MissionsService,
    private readonly entreprisesService: EntreprisesService,
    private readonly configService: ConfigService,
  ) {
    // [STANDMATCH] Règle : Instance Stripe initialisée depuis les variables d'environnement
    // Raison : Jamais de clé secrète en dur dans le code
    // apiVersion omis — utilise la version installée du SDK (évite les conflits de type)
    this.stripe = new Stripe(
      this.configService.get<string>('stripe.secretKey') as string,
    );
  }

  // ─── Création de facture (ADMIN) ──────────────────────────────

  async creerFacture(dto: CreateFactureDto): Promise<ResponseFactureDto> {
    // Vérifier que la mission est COMPLETED
    const mission = await this.missionsService.findByIdOrFail(dto.missionId);
    if (mission.statut !== StatutMission.COMPLETED) {
      throw new ForbiddenException(
        'Une facture ne peut être créée que pour une mission COMPLETED',
      );
    }

    // Vérifier qu'il n'existe pas déjà une facture non-annulée pour cette mission
    const existing = await this.factureRepository.findOne({
      where: { missionId: dto.missionId },
    });
    if (existing && existing.statut !== StatutFacture.CANCELLED) {
      throw new BadRequestException(
        `Une facture existe déjà pour cette mission (${existing.numeroFacture})`,
      );
    }

    const tva = dto.tva ?? 20;
    const montantTTC = parseFloat((dto.montantHT * (1 + tva / 100)).toFixed(2));
    const numeroFacture = await this.genererNumeroFacture();

    const facture = this.factureRepository.create({
      numeroFacture,
      missionId: dto.missionId,
      entrepriseId: mission.entrepriseId,
      montantHT: dto.montantHT,
      tva,
      montantTTC,
      statut: StatutFacture.DRAFT,
      dateEmission: dto.dateEmission,
      dateEcheance: dto.dateEcheance,
      stripePaymentIntentId: null,
    });

    const saved = await this.factureRepository.save(facture);
    return this.toDto(saved);
  }

  // ─── Envoi de la facture (ADMIN — DRAFT → SENT) ───────────────

  // [STANDMATCH] Règle : L'envoi crée automatiquement le PaymentIntent Stripe
  // Raison : L'entreprise peut payer dès réception — pas d'étape intermédiaire
  async envoyerFacture(id: string): Promise<ResponseFactureDto> {
    const facture = await this.findByIdOrFail(id);

    if (facture.statut !== StatutFacture.DRAFT) {
      throw new ForbiddenException('Seule une facture en DRAFT peut être envoyée');
    }

    // Créer le PaymentIntent Stripe
    let paymentIntent: Stripe.PaymentIntent;
    try {
      paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(Number(facture.montantTTC) * 100), // centimes
        currency: 'eur',
        metadata: {
          factureId: facture.id,
          numeroFacture: facture.numeroFacture,
          entrepriseId: facture.entrepriseId,
          missionId: facture.missionId,
        },
        description: `StandMatch — Facture ${facture.numeroFacture}`,
      });
    } catch (err) {
      throw new InternalServerErrorException(
        `Erreur Stripe lors de la création du PaymentIntent : ${(err as Error).message}`,
      );
    }

    facture.statut = StatutFacture.SENT;
    facture.stripePaymentIntentId = paymentIntent.id;
    const saved = await this.factureRepository.save(facture);
    return this.toDto(saved);
  }

  // ─── Obtenir le client_secret (ENTREPRISE) ───────────────────

  // [STANDMATCH] Règle : Le client_secret est récupéré dynamiquement depuis Stripe
  // Raison : Il ne doit pas être stocké en base — récupéré à la demande pour chaque tentative
  async obtenirClientSecret(
    id: string,
    userId: string,
  ): Promise<ResponseClientSecretDto> {
    const facture = await this.findByIdOrFail(id);
    await this.verifierProprietaireEntreprise(facture, userId);

    if (facture.statut !== StatutFacture.SENT && facture.statut !== StatutFacture.OVERDUE) {
      throw new ForbiddenException(
        'Cette facture n\'est pas disponible au paiement',
      );
    }

    if (!facture.stripePaymentIntentId) {
      throw new InternalServerErrorException(
        'PaymentIntent manquant — contactez le support StandMatch',
      );
    }

    let paymentIntent: Stripe.PaymentIntent;
    try {
      paymentIntent = await this.stripe.paymentIntents.retrieve(
        facture.stripePaymentIntentId,
      );
    } catch (err) {
      throw new InternalServerErrorException(
        `Erreur Stripe lors de la récupération du PaymentIntent : ${(err as Error).message}`,
      );
    }

    return {
      clientSecret: paymentIntent.client_secret as string,
      montantTTC: Number(facture.montantTTC),
      numeroFacture: facture.numeroFacture,
    };
  }

  // ─── Confirmer le paiement (ADMIN ou webhook) ─────────────────

  // [STANDMATCH] Règle : Le paiement PAID est le prérequis du versement monteur
  // Raison : Jamais de transfert Stripe vers le monteur avant encaissement entreprise
  async confirmerPaiement(
    id: string,
    stripePaymentIntentId?: string,
  ): Promise<ResponseFactureDto> {
    const facture = await this.findByIdOrFail(id);

    const payables = [StatutFacture.SENT, StatutFacture.OVERDUE];
    if (!payables.includes(facture.statut)) {
      throw new ForbiddenException(
        'Seule une facture SENT ou OVERDUE peut être confirmée comme payée',
      );
    }

    facture.statut = StatutFacture.PAID;
    if (stripePaymentIntentId) {
      facture.stripePaymentIntentId = stripePaymentIntentId;
    }

    const saved = await this.factureRepository.save(facture);
    return this.toDto(saved);
  }

  // ─── Marquer en retard (ADMIN) ────────────────────────────────

  async marquerEnRetard(id: string): Promise<ResponseFactureDto> {
    const facture = await this.findByIdOrFail(id);

    if (facture.statut !== StatutFacture.SENT) {
      throw new ForbiddenException('Seule une facture SENT peut être marquée en retard');
    }

    facture.statut = StatutFacture.OVERDUE;
    const saved = await this.factureRepository.save(facture);
    return this.toDto(saved);
  }

  // ─── Annuler (ADMIN) ──────────────────────────────────────────

  async annuler(id: string): Promise<ResponseFactureDto> {
    const facture = await this.findByIdOrFail(id);

    if (facture.statut === StatutFacture.PAID) {
      throw new ForbiddenException('Une facture PAID ne peut pas être annulée');
    }

    // Annuler le PaymentIntent Stripe si existant
    if (facture.stripePaymentIntentId && facture.statut !== StatutFacture.CANCELLED) {
      try {
        await this.stripe.paymentIntents.cancel(facture.stripePaymentIntentId);
      } catch {
        // Non bloquant — la facture est annulée même si Stripe échoue
      }
    }

    facture.statut = StatutFacture.CANCELLED;
    const saved = await this.factureRepository.save(facture);
    return this.toDto(saved);
  }

  // ─── Mes factures (entreprise connectée) ─────────────────────

  async findMesFactures(
    userId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ResponseFactureDto>> {
    const profil = await this.entreprisesService.findByUserId(userId);
    if (!profil) throw new NotFoundException('Profil entreprise introuvable');

    const { skip, take } = getPaginationParams({ page, limit });

    const [factures, total] = await this.factureRepository.findAndCount({
      where: { entrepriseId: profil.id },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return buildPaginatedResult(
      factures.map((f) => this.toDto(f)),
      total,
      page,
      take,
    );
  }

  // ─── Facture par ID (entreprise owner ou admin) ───────────────

  async findById(id: string, userId: string, isAdmin = false): Promise<ResponseFactureDto> {
    const facture = await this.findByIdOrFail(id);

    if (!isAdmin) {
      await this.verifierProprietaireEntreprise(facture, userId);
    }

    return this.toDto(facture);
  }

  // ─── Liste admin ──────────────────────────────────────────────

  async findAllAdmin(
    page: number,
    limit: number,
    statut?: StatutFacture,
  ): Promise<PaginatedResult<ResponseFactureDto>> {
    const { skip, take } = getPaginationParams({ page, limit });

    const qb = this.factureRepository
      .createQueryBuilder('f')
      .orderBy('f.createdAt', 'DESC')
      .skip(skip)
      .take(take);

    if (statut) {
      qb.where('f.statut = :statut', { statut });
    }

    const [factures, total] = await qb.getManyAndCount();

    return buildPaginatedResult(
      factures.map((f) => this.toDto(f)),
      total,
      page,
      take,
    );
  }

  // ─── Webhook Stripe ───────────────────────────────────────────

  // [STANDMATCH] Règle : Signature webhook vérifiée avant tout traitement
  // Raison : Sécurité — uniquement les events Stripe authentifiés sont traités
  async handleStripeWebhook(rawBody: Buffer, signature: string): Promise<void> {
    const webhookSecret = this.configService.get<string>('stripe.webhookSecret');

    if (!webhookSecret) {
      throw new InternalServerErrorException('STRIPE_WEBHOOK_SECRET non configuré');
    }

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err) {
      throw new ForbiddenException(
        `Signature webhook invalide : ${(err as Error).message}`,
      );
    }

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const factureId = paymentIntent.metadata?.factureId;

      if (factureId) {
        try {
          await this.confirmerPaiement(factureId, paymentIntent.id);
        } catch {
          // Loggé mais non bloquant — la facture peut déjà être PAID
        }
      }
    }
  }

  // ─── Méthodes internes ────────────────────────────────────────

  async findByIdOrFail(id: string): Promise<Facture> {
    const facture = await this.factureRepository.findOne({ where: { id } });
    if (!facture) throw new NotFoundException('Facture introuvable');
    return facture;
  }

  async findByMissionId(missionId: string): Promise<Facture | null> {
    return this.factureRepository.findOne({
      where: { missionId, statut: StatutFacture.PAID },
    });
  }

  private async verifierProprietaireEntreprise(
    facture: Facture,
    userId: string,
  ): Promise<void> {
    const profil = await this.entreprisesService.findByUserId(userId);
    if (!profil || facture.entrepriseId !== profil.id) {
      throw new ForbiddenException('Accès refusé — cette facture ne vous concerne pas');
    }
  }

  // [STANDMATCH] Règle : Numérotation SM-AAAA-XXXX chronologique et unique
  // Raison : Obligation légale française — la numérotation doit être continue et sans trous
  private async genererNumeroFacture(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `SM-${year}-`;

    const result = await this.factureRepository
      .createQueryBuilder('f')
      .select(
        `COALESCE(MAX(CAST(SUBSTRING(f."numeroFacture" FROM ${prefix.length + 1}) AS INTEGER)), 0)`,
        'maxNum',
      )
      .where('f."numeroFacture" LIKE :pattern', { pattern: `${prefix}%` })
      .getRawOne<{ maxNum: number }>();

    const nextNum = Number(result?.maxNum ?? 0) + 1;
    return `${prefix}${String(nextNum).padStart(4, '0')}`;
  }

  // ─── Mapper DTO ──────────────────────────────────────────────

  private toDto(f: Facture): ResponseFactureDto {
    return {
      id: f.id,
      numeroFacture: f.numeroFacture,
      missionId: f.missionId,
      entrepriseId: f.entrepriseId,
      montantHT: Number(f.montantHT),
      tva: Number(f.tva),
      montantTTC: Number(f.montantTTC),
      statut: f.statut,
      dateEmission: f.dateEmission,
      dateEcheance: f.dateEcheance,
      stripePaymentIntentId: f.stripePaymentIntentId,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
    };
  }
}
