// [STANDMATCH] Règle : Service paiements — flux financier StandMatch → Monteur via Stripe Connect
// Raison : Ordre impératif : Facture PAID → Paiement PENDING → PROCESSING → PAID (jamais l'inverse)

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
import { Paiement } from './paiement.entity';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';
import { FacturesService } from '../factures/factures.service';
import { MonteursService } from '../monteurs/monteurs.service';
import { CreatePaiementDto } from './dto/create-paiement.dto';
import {
  ResponsePaiementDto,
  ResponsePaiementAdminDto,
} from './dto/response-paiement.dto';
import { StatutPaiement, StatutFacture } from '../../common/enums';
import {
  getPaginationParams,
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/utils/pagination.util';

@Injectable()
export class PaiementsService {
  private readonly stripe: Stripe;

  constructor(
    @InjectRepository(Paiement)
    private readonly paiementRepository: Repository<Paiement>,
    // [STANDMATCH] Règle : ProfilMonteur injecté directement pour lire/écrire stripeAccountId
    // Raison : Donnée financière — accès direct sans passer par le service monteur public
    @InjectRepository(ProfilMonteur)
    private readonly monteurRepository: Repository<ProfilMonteur>,
    private readonly facturesService: FacturesService,
    private readonly monteursService: MonteursService,
    private readonly configService: ConfigService,
  ) {
    this.stripe = new Stripe(
      this.configService.get<string>('stripe.secretKey') as string,
    );
  }

  // ─── Créer un paiement (ADMIN) ────────────────────────────────

  async creerPaiement(dto: CreatePaiementDto): Promise<ResponsePaiementAdminDto> {
    // [STANDMATCH] Règle : Facture PAID obligatoire avant tout versement monteur
    // Raison : StandMatch ne peut payer que l'argent déjà encaissé
    const facture = await this.facturesService.findByMissionId(dto.missionId);
    if (!facture || facture.statut !== StatutFacture.PAID) {
      throw new ForbiddenException(
        'Impossible de créer un paiement — la facture de cette mission n\'est pas encore payée (statut PAID requis)',
      );
    }

    // Vérifier que le monteur existe
    const monteur = await this.monteurRepository.findOne({
      where: { id: dto.monteurId },
    });
    if (!monteur) throw new NotFoundException('Profil monteur introuvable');

    // Vérifier qu'il n'existe pas déjà un paiement non-annulé pour cette mission/monteur
    const existing = await this.paiementRepository.findOne({
      where: { missionId: dto.missionId, monteurId: dto.monteurId },
    });
    if (existing && existing.statut !== StatutPaiement.FAILED) {
      throw new BadRequestException(
        'Un paiement existe déjà pour ce monteur sur cette mission',
      );
    }

    // Calcul automatique de la commission
    const commissionRate =
      this.configService.get<number>('stripe.commissionRate') ?? 0.12;
    const commission = parseFloat((dto.montantBrut * commissionRate).toFixed(2));
    const montantNet = parseFloat((dto.montantBrut - commission).toFixed(2));

    const paiement = this.paiementRepository.create({
      missionId: dto.missionId,
      monteurId: dto.monteurId,
      montantBrut: dto.montantBrut,
      commission,
      montantNet,
      statut: StatutPaiement.PENDING,
      stripeTransferId: null,
      datePaiement: null,
    });

    const saved = await this.paiementRepository.save(paiement);
    return this.toAdminDto(saved);
  }

  // ─── Déclencher le versement Stripe Connect (ADMIN) ──────────

  // [STANDMATCH] Règle : Transfert Stripe = acte financier irréversible
  // Raison : Vérifications strictes avant tout appel stripe.transfers.create()
  async declencherVersement(id: string): Promise<ResponsePaiementAdminDto> {
    const paiement = await this.findByIdOrFail(id);

    if (paiement.statut !== StatutPaiement.PENDING) {
      throw new ForbiddenException(
        'Seul un paiement PENDING peut être déclenché',
      );
    }

    // Vérifier que le monteur a un compte Stripe Connect configuré
    const monteur = await this.monteurRepository.findOne({
      where: { id: paiement.monteurId },
    });
    if (!monteur?.stripeAccountId) {
      throw new BadRequestException(
        'Le monteur n\'a pas de compte Stripe Connect configuré — utilisez PATCH /paiements/admin/monteur/:id/compte-stripe',
      );
    }

    // Passer en PROCESSING avant l'appel Stripe
    paiement.statut = StatutPaiement.PROCESSING;
    await this.paiementRepository.save(paiement);

    // Tentative de transfert Stripe Connect
    try {
      const transfer = await this.stripe.transfers.create({
        amount: Math.round(Number(paiement.montantNet) * 100), // centimes
        currency: 'eur',
        destination: monteur.stripeAccountId,
        metadata: {
          paiementId: paiement.id,
          missionId: paiement.missionId,
          monteurId: paiement.monteurId,
        },
        description: `StandMatch — Versement mission ${paiement.missionId}`,
      });

      paiement.statut = StatutPaiement.PAID;
      paiement.stripeTransferId = transfer.id;
      paiement.datePaiement = new Date();
    } catch (err) {
      // [STANDMATCH] Règle : Échec Stripe → FAILED (jamais silencieux)
      // Raison : Le fondateur doit être averti pour retraiter manuellement
      paiement.statut = StatutPaiement.FAILED;
      await this.paiementRepository.save(paiement);
      throw new InternalServerErrorException(
        `Échec du virement Stripe Connect : ${(err as Error).message}`,
      );
    }

    const saved = await this.paiementRepository.save(paiement);
    return this.toAdminDto(saved);
  }

  // ─── Configurer le compte Stripe Connect d'un monteur (ADMIN) ─

  async setStripeAccount(
    monteurId: string,
    stripeAccountId: string,
  ): Promise<{ monteurId: string; stripeAccountId: string }> {
    const monteur = await this.monteurRepository.findOne({ where: { id: monteurId } });
    if (!monteur) throw new NotFoundException('Profil monteur introuvable');

    monteur.stripeAccountId = stripeAccountId;
    await this.monteurRepository.save(monteur);

    return { monteurId, stripeAccountId };
  }

  // ─── Marquer comme échoué (ADMIN — relance manuelle) ─────────

  async marquerEchoue(id: string): Promise<ResponsePaiementAdminDto> {
    const paiement = await this.findByIdOrFail(id);

    if (paiement.statut === StatutPaiement.PAID) {
      throw new ForbiddenException('Un paiement PAID ne peut pas être marqué comme échoué');
    }

    paiement.statut = StatutPaiement.FAILED;
    const saved = await this.paiementRepository.save(paiement);
    return this.toAdminDto(saved);
  }

  // ─── Mes paiements (monteur connecté) ────────────────────────

  async findMesPaiements(
    userId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ResponsePaiementDto>> {
    const profil = await this.monteursService.findByUserId(userId);
    if (!profil) throw new NotFoundException('Profil monteur introuvable');

    const { skip, take } = getPaginationParams({ page, limit });

    const [paiements, total] = await this.paiementRepository.findAndCount({
      where: { monteurId: profil.id },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return buildPaginatedResult(
      paiements.map((p) => this.toDto(p)),
      total,
      page,
      take,
    );
  }

  // ─── Liste admin ──────────────────────────────────────────────

  async findAllAdmin(
    page: number,
    limit: number,
    statut?: StatutPaiement,
  ): Promise<PaginatedResult<ResponsePaiementAdminDto>> {
    const { skip, take } = getPaginationParams({ page, limit });

    const qb = this.paiementRepository
      .createQueryBuilder('p')
      .orderBy('p.createdAt', 'DESC')
      .skip(skip)
      .take(take);

    if (statut) {
      qb.where('p.statut = :statut', { statut });
    }

    const [paiements, total] = await qb.getManyAndCount();

    return buildPaginatedResult(
      paiements.map((p) => this.toAdminDto(p)),
      total,
      page,
      take,
    );
  }

  // ─── Méthodes internes ────────────────────────────────────────

  async findByIdOrFail(id: string): Promise<Paiement> {
    const p = await this.paiementRepository.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Paiement introuvable');
    return p;
  }

  // ─── Mappers DTO ─────────────────────────────────────────────

  private toDto(p: Paiement): ResponsePaiementDto {
    // [STANDMATCH] Règle : stripeTransferId exclu de la vue monteur
    // Raison : Donnée de réconciliation interne — pas pertinente pour le monteur
    return {
      id: p.id,
      missionId: p.missionId,
      monteurId: p.monteurId,
      montantBrut: Number(p.montantBrut),
      commission: Number(p.commission),
      montantNet: Number(p.montantNet),
      statut: p.statut,
      datePaiement: p.datePaiement,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }

  private toAdminDto(p: Paiement): ResponsePaiementAdminDto {
    return {
      ...this.toDto(p),
      stripeTransferId: p.stripeTransferId,
    };
  }
}
