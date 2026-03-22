// [STANDMATCH] Règle : Gestion des disponibilités — upsert idempotent
// Raison : La contrainte UNIQUE (monteurId, date) garantit l'absence de doublons

import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { Disponibilite } from './disponibilite.entity';
import {
  UpsertDisponibilitesDto,
  UpsertRangeDto,
  DeleteRangeDto,
} from './dto/upsert-disponibilite.dto';
import {
  ResponseDisponibiliteDto,
  ResponseDisponibiliteMoisDto,
} from './dto/response-disponibilite.dto';
import { MonteursService } from '../monteurs/monteurs.service';

@Injectable()
export class DisponibilitesService {
  constructor(
    @InjectRepository(Disponibilite)
    private readonly dispoRepository: Repository<Disponibilite>,
    private readonly monteursService: MonteursService,
  ) {}

  // ─── Upsert en masse (tableau de dates) ───────────────────────

  async upsertBulk(
    userId: string,
    dto: UpsertDisponibilitesDto,
  ): Promise<ResponseDisponibiliteDto[]> {
    const monteurId = await this.getMonteurId(userId);

    // Validation : pas de dates dans le passé (sauf pour les admins — non applicable ici)
    const today = this.todayStr();
    const pastDates = dto.disponibilites.filter((d) => d.date < today);
    if (pastDates.length > 0) {
      throw new BadRequestException(
        `Dates passées non autorisées : ${pastDates.map((d) => d.date).join(', ')}`,
      );
    }

    // [STANDMATCH] Règle : Upsert via INSERT ... ON CONFLICT DO UPDATE
    // Raison : La contrainte unique (monteurId, date) rend l'upsert atomique
    const results: Disponibilite[] = [];

    for (const entry of dto.disponibilites) {
      const saved = await this.dispoRepository
        .createQueryBuilder()
        .insert()
        .into(Disponibilite)
        .values({
          monteurId,
          date: entry.date,
          disponible: entry.disponible,
        })
        .orUpdate(['disponible', 'updatedAt'], ['monteurId', 'date'])
        .returning('*')
        .execute();

      // Recharge l'entité proprement après upsert
      const dispo = await this.dispoRepository.findOne({
        where: { monteurId, date: entry.date },
      });
      if (dispo) results.push(dispo);
    }

    return results.map((d) => this.toDto(d));
  }

  // ─── Upsert sur une plage de dates ───────────────────────────

  async upsertRange(
    userId: string,
    dto: UpsertRangeDto,
  ): Promise<{ count: number }> {
    const monteurId = await this.getMonteurId(userId);
    this.validateRange(dto.dateDebut, dto.dateFin);

    const dates = this.generateDateRange(dto.dateDebut, dto.dateFin);
    const today = this.todayStr();
    const futuresDates = dates.filter((d) => d >= today);

    if (futuresDates.length === 0) {
      throw new BadRequestException('La plage de dates ne contient aucune date future');
    }

    for (const date of futuresDates) {
      await this.dispoRepository
        .createQueryBuilder()
        .insert()
        .into(Disponibilite)
        .values({ monteurId, date, disponible: dto.disponible })
        .orUpdate(['disponible', 'updatedAt'], ['monteurId', 'date'])
        .execute();
    }

    return { count: futuresDates.length };
  }

  // ─── Mes disponibilités (monteur connecté) ────────────────────

  async findMiennes(
    userId: string,
    mois?: string, // Format: 'YYYY-MM'
  ): Promise<ResponseDisponibiliteDto[]> {
    const monteurId = await this.getMonteurId(userId);
    return this.findByMonteurId(monteurId, mois);
  }

  async findMiennesParMois(
    userId: string,
    mois: string,
  ): Promise<ResponseDisponibiliteMoisDto> {
    const monteurId = await this.getMonteurId(userId);
    return this.buildMoisDto(monteurId, mois);
  }

  // ─── Disponibilités publiques d'un monteur ────────────────────

  async findByMonteur(
    monteurId: string,
    mois?: string,
  ): Promise<ResponseDisponibiliteDto[]> {
    return this.findByMonteurId(monteurId, mois);
  }

  async findByMonteurParMois(
    monteurId: string,
    mois: string,
  ): Promise<ResponseDisponibiliteMoisDto> {
    return this.buildMoisDto(monteurId, mois);
  }

  // ─── Suppression d'une date précise ──────────────────────────

  async removeDate(userId: string, date: string): Promise<void> {
    const monteurId = await this.getMonteurId(userId);
    const dispo = await this.dispoRepository.findOne({
      where: { monteurId, date },
    });
    if (!dispo) {
      throw new NotFoundException(`Aucune disponibilité pour le ${date}`);
    }
    await this.dispoRepository.remove(dispo);
  }

  // ─── Suppression d'une plage ──────────────────────────────────

  async removeRange(
    userId: string,
    dto: DeleteRangeDto,
  ): Promise<{ count: number }> {
    const monteurId = await this.getMonteurId(userId);
    this.validateRange(dto.dateDebut, dto.dateFin);

    const result = await this.dispoRepository
      .createQueryBuilder()
      .delete()
      .from(Disponibilite)
      .where(
        'monteurId = :monteurId AND date >= :dateDebut AND date <= :dateFin',
        { monteurId, dateDebut: dto.dateDebut, dateFin: dto.dateFin },
      )
      .execute();

    return { count: result.affected ?? 0 };
  }

  // ─── Méthode interne — utilisée par le moteur de recherche ────

  /**
   * Vérifie si un monteur est disponible sur toute une plage de dates
   * Utilisé par le filtre disponibleDu/disponibleAu (étape 7)
   */
  async estDisponibleSurPlage(
    monteurId: string,
    dateDebut: string,
    dateFin: string,
  ): Promise<boolean> {
    // Un monteur est considéré disponible si aucune indisponibilité explicite
    // n'est déclarée sur la plage
    const indisponibilites = await this.dispoRepository
      .createQueryBuilder('d')
      .where(
        'd.monteurId = :monteurId AND d.date >= :dateDebut AND d.date <= :dateFin AND d.disponible = false',
        { monteurId, dateDebut, dateFin },
      )
      .getCount();

    return indisponibilites === 0;
  }

  // ─── Helpers privés ──────────────────────────────────────────

  private async getMonteurId(userId: string): Promise<string> {
    const profil = await this.monteursService.findByUserId(userId);
    if (!profil) {
      throw new BadRequestException('Créez d\'abord votre profil monteur');
    }
    return profil.id;
  }

  private async findByMonteurId(
    monteurId: string,
    mois?: string,
  ): Promise<ResponseDisponibiliteDto[]> {
    const qb = this.dispoRepository
      .createQueryBuilder('d')
      .where('d.monteurId = :monteurId', { monteurId })
      .orderBy('d.date', 'ASC');

    if (mois) {
      // Filtre sur le mois (format YYYY-MM)
      qb.andWhere('d.date LIKE :pattern', { pattern: `${mois}-%` });
    }

    const dispos = await qb.getMany();
    return dispos.map((d) => this.toDto(d));
  }

  private async buildMoisDto(
    monteurId: string,
    mois: string,
  ): Promise<ResponseDisponibiliteMoisDto> {
    const dispos = await this.findByMonteurId(monteurId, mois);

    return {
      mois,
      disponibles: dispos.filter((d) => d.disponible).map((d) => d.date),
      indisponibles: dispos.filter((d) => !d.disponible).map((d) => d.date),
    };
  }

  private generateDateRange(dateDebut: string, dateFin: string): string[] {
    const dates: string[] = [];
    const current = new Date(dateDebut);
    const end = new Date(dateFin);

    // [STANDMATCH] Règle : Maximum 90 jours par plage
    const maxDays = 90;
    let count = 0;

    while (current <= end && count < maxDays) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
      count++;
    }

    return dates;
  }

  private validateRange(dateDebut: string, dateFin: string): void {
    if (dateDebut > dateFin) {
      throw new BadRequestException('dateDebut doit être antérieure à dateFin');
    }

    const debut = new Date(dateDebut);
    const fin = new Date(dateFin);
    const diffDays = Math.ceil((fin.getTime() - debut.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays > 90) {
      throw new BadRequestException('La plage ne peut pas dépasser 90 jours');
    }
  }

  private todayStr(): string {
    return new Date().toISOString().split('T')[0];
  }

  private toDto(d: Disponibilite): ResponseDisponibiliteDto {
    return {
      id: d.id,
      monteurId: d.monteurId,
      date: d.date,
      disponible: d.disponible,
      updatedAt: d.updatedAt,
    };
  }
}
