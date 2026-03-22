// [STANDMATCH] Règle : Service monteurs — CRUD + moteur de recherche avancé
// Raison : Centralise toute la logique métier des profils monteurs

import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ProfilMonteur } from './profil-monteur.entity';
import { CreateMonteurDto } from './dto/create-monteur.dto';
import { UpdateMonteurDto } from './dto/update-monteur.dto';
import { SearchMonteursDto } from './dto/search-monteurs.dto';
import {
  ResponseMonteurPublicDto,
  ResponseMonteurPriveDto,
  ResponseMonteurAdminDto,
} from './dto/response-monteur.dto';
import { StatutMonteur } from '../../common/enums';
import {
  getPaginationParams,
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/utils/pagination.util';
import { haversineSQL } from '../../common/utils/haversine.util';

@Injectable()
export class MonteursService {
  constructor(
    @InjectRepository(ProfilMonteur)
    private readonly monteurRepository: Repository<ProfilMonteur>,
    // [STANDMATCH] Règle : DataSource pour les joins cross-module (certifications, disponibilites)
    // Raison : Évite les dépendances circulaires tout en permettant des requêtes complexes
    private readonly dataSource: DataSource,
  ) {}

  // ─── Création ────────────────────────────────────────────────

  async create(userId: string, dto: CreateMonteurDto): Promise<ResponseMonteurPriveDto> {
    const existing = await this.monteurRepository.findOne({ where: { userId } });
    if (existing) {
      throw new ConflictException('Un profil monteur existe déjà pour ce compte');
    }

    const profil = this.monteurRepository.create({
      userId,
      statut: StatutMonteur.PENDING,
      ...dto,
    });

    const saved = await this.monteurRepository.save(profil);
    return this.toPriveDto(saved);
  }

  // ─── Lecture — Mon profil (monteur connecté) ─────────────────

  async findMien(userId: string): Promise<ResponseMonteurPriveDto> {
    const profil = await this.monteurRepository.findOne({ where: { userId } });
    if (!profil) {
      throw new NotFoundException('Profil monteur introuvable — créez-le d\'abord');
    }
    return this.toPriveDto(profil);
  }

  // ─── Lecture — Profil public par ID (avec certifications) ─────

  async findOnePublic(id: string): Promise<ResponseMonteurPublicDto> {
    // [STANDMATCH] Règle : Chargement des certifications vérifiées avec le profil public
    const profil = await this.monteurRepository
      .createQueryBuilder('m')
      .leftJoinAndMapMany(
        'm.certifications',
        'certifications',
        'c',
        'c.monteurId = m.id AND c.verified = true',
      )
      .where('m.id = :id', { id })
      .getOne();

    if (!profil) throw new NotFoundException('Monteur introuvable');

    // [STANDMATCH] Règle : Profils non-APPROVED invisibles publiquement
    if (profil.statut !== StatutMonteur.APPROVED) {
      throw new NotFoundException('Monteur introuvable');
    }

    return this.toPublicDto(profil);
  }

  // ─── MOTEUR DE RECHERCHE AVANCÉ ───────────────────────────────

  // [STANDMATCH] Règle : QueryBuilder obligatoire pour les filtres multiples
  // Raison : findBy() ne supporte pas les joins, le Haversine, ni les sous-requêtes
  async search(
    filters: SearchMonteursDto,
  ): Promise<PaginatedResult<ResponseMonteurPublicDto>> {
    const { skip, take, page } = getPaginationParams({
      page: filters.page,
      limit: filters.limit,
    });

    const qb = this.dataSource
      .createQueryBuilder(ProfilMonteur, 'm')
      // [STANDMATCH] Règle : Uniquement les profils APPROVED dans tous les endpoints publics
      .where('m.statut = :statut', { statut: StatutMonteur.APPROVED });

    // ── Filtre ville (LIKE insensible à la casse) ────────────────
    if (filters.ville) {
      qb.andWhere('LOWER(m.ville) LIKE LOWER(:ville)', {
        ville: `%${filters.ville}%`,
      });
    }

    // ── Filtre rayon géographique (Haversine) ────────────────────
    // [STANDMATCH] Règle : Formule Haversine pour le rayon
    // Raison : Calcul de distance GPS côté SQL pour performance
    if (filters.rayon && filters.latitude !== undefined && filters.longitude !== undefined) {
      const haversineExpr = haversineSQL(
        'm.latitude',
        'm.longitude',
        filters.latitude,
        filters.longitude,
      );
      qb.andWhere(`m.latitude IS NOT NULL`)
        .andWhere(`m.longitude IS NOT NULL`)
        .andWhere(`(${haversineExpr}) <= :rayon`, { rayon: filters.rayon });
    }

    // ── Filtre certifications (AND logic — toutes requises) ───────
    // [STANDMATCH] Règle : Sous-requête EXISTS par certification
    // Raison : Le monteur doit avoir TOUTES les certifications demandées
    if (filters.certifications && filters.certifications.length > 0) {
      filters.certifications.forEach((type, index) => {
        const param: Record<string, unknown> = { [`certType${index}`]: type };

        if (filters.sousType) {
          qb.andWhere(
            `EXISTS (
              SELECT 1 FROM certifications c${index}
              WHERE c${index}."monteurId" = m.id
              AND c${index}.verified = true
              AND c${index}.type = :certType${index}
              AND c${index}."sousType" = :sousType
            )`,
            { ...param, sousType: filters.sousType },
          );
        } else {
          qb.andWhere(
            `EXISTS (
              SELECT 1 FROM certifications c${index}
              WHERE c${index}."monteurId" = m.id
              AND c${index}.verified = true
              AND c${index}.type = :certType${index}
            )`,
            param,
          );
        }
      });
    }

    // ── Filtre disponibilité sur une plage ───────────────────────
    // [STANDMATCH] Règle : Exclure les monteurs ayant une indisponibilité sur la plage
    // Raison : Un NOT EXISTS sur les indisponibilités est plus fiable qu'un EXISTS sur les dispos
    if (filters.disponibleDu && filters.disponibleAu) {
      qb.andWhere(
        `NOT EXISTS (
          SELECT 1 FROM disponibilites d
          WHERE d."monteurId" = m.id
          AND d.date >= :disponibleDu
          AND d.date <= :disponibleAu
          AND d.disponible = false
        )`,
        { disponibleDu: filters.disponibleDu, disponibleAu: filters.disponibleAu },
      );
    }

    // ── Filtre disponibilité sur un jour précis ──────────────────
    if (filters.disponibleLe) {
      qb.andWhere(
        `NOT EXISTS (
          SELECT 1 FROM disponibilites d
          WHERE d."monteurId" = m.id
          AND d.date = :disponibleLe
          AND d.disponible = false
        )`,
        { disponibleLe: filters.disponibleLe },
      );
    }

    // ── Filtre disponible maintenant (flag profil) ───────────────
    if (filters.disponibleMaintenant === true) {
      qb.andWhere('m.disponible = true');
    }

    // ── Filtre tarif maximum ─────────────────────────────────────
    if (filters.tarifMax !== undefined) {
      qb.andWhere(
        '(m.tarifJournalier IS NULL OR m.tarifJournalier <= :tarifMax)',
        { tarifMax: filters.tarifMax },
      );
    }

    // ── Filtre expérience minimum ────────────────────────────────
    if (filters.experienceMin !== undefined) {
      qb.andWhere('m.anneesExperience >= :experienceMin', {
        experienceMin: filters.experienceMin,
      });
    }

    // ── Filtre note minimum ──────────────────────────────────────
    if (filters.noteMin !== undefined) {
      qb.andWhere('m.noteMoyenne >= :noteMin', { noteMin: filters.noteMin });
    }

    // ── Filtre nombre de missions minimum ────────────────────────
    if (filters.nombreMissionsMin !== undefined) {
      qb.andWhere('m.nombreMissions >= :nombreMissionsMin', {
        nombreMissionsMin: filters.nombreMissionsMin,
      });
    }

    // ── Tri : par note desc, puis missions desc (pertinence) ─────
    // Si rayon actif, on trie d'abord par distance (déjà géré dans la clause WHERE)
    if (filters.rayon && filters.latitude !== undefined && filters.longitude !== undefined) {
      const haversineExpr = haversineSQL(
        'm.latitude',
        'm.longitude',
        filters.latitude,
        filters.longitude,
      );
      qb.addSelect(`(${haversineExpr})`, 'distance')
        .orderBy('distance', 'ASC')
        .addOrderBy('m.noteMoyenne', 'DESC');
    } else {
      qb.orderBy('m.noteMoyenne', 'DESC').addOrderBy('m.nombreMissions', 'DESC');
    }

    // ── Pagination ───────────────────────────────────────────────
    qb.skip(skip).take(take);

    const [profils, total] = await qb.getManyAndCount();

    return buildPaginatedResult(
      profils.map((p) => this.toPublicDto(p)),
      total,
      page,
      take,
    );
  }

  // ─── Mise à jour — Mon profil ─────────────────────────────────

  async updateMien(userId: string, dto: UpdateMonteurDto): Promise<ResponseMonteurPriveDto> {
    const profil = await this.monteurRepository.findOne({ where: { userId } });
    if (!profil) {
      throw new NotFoundException('Profil monteur introuvable');
    }

    const fields = Object.keys(dto);
    const significatifs = ['prenom', 'nom', 'telephone', 'tarifJournalier', 'anneesExperience'];
    const changeSignificatif = fields.some((f) => significatifs.includes(f));

    if (profil.statut === StatutMonteur.APPROVED && changeSignificatif) {
      profil.statut = StatutMonteur.PENDING;
    }

    Object.assign(profil, dto);
    const saved = await this.monteurRepository.save(profil);
    return this.toPriveDto(saved);
  }

  // ─── Actions admin ────────────────────────────────────────────

  async approuver(id: string): Promise<ResponseMonteurAdminDto> {
    const profil = await this.findByIdOrFail(id);
    profil.statut = StatutMonteur.APPROVED;
    const saved = await this.monteurRepository.save(profil);
    return this.toAdminDto(saved);
  }

  async rejeter(id: string): Promise<ResponseMonteurAdminDto> {
    const profil = await this.findByIdOrFail(id);
    profil.statut = StatutMonteur.REJECTED;
    const saved = await this.monteurRepository.save(profil);
    return this.toAdminDto(saved);
  }

  async suspendre(id: string): Promise<ResponseMonteurAdminDto> {
    const profil = await this.findByIdOrFail(id);
    profil.statut = StatutMonteur.SUSPENDED;
    const saved = await this.monteurRepository.save(profil);
    return this.toAdminDto(saved);
  }

  async findAllAdmin(
    page = 1,
    limit = 20,
    statut?: StatutMonteur,
  ): Promise<PaginatedResult<ResponseMonteurAdminDto>> {
    const { skip, take } = getPaginationParams({ page, limit });

    const qb = this.monteurRepository
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.user', 'u')
      .orderBy('m.createdAt', 'DESC')
      .skip(skip)
      .take(take);

    if (statut) {
      qb.where('m.statut = :statut', { statut });
    }

    const [profils, total] = await qb.getManyAndCount();

    return buildPaginatedResult(
      profils.map((p) => this.toAdminDto(p)),
      total,
      page,
      take,
    );
  }

  // ─── Méthodes internes ────────────────────────────────────────

  async findByUserId(userId: string): Promise<ProfilMonteur | null> {
    return this.monteurRepository.findOne({ where: { userId } });
  }

  async findByIdOrFail(id: string): Promise<ProfilMonteur> {
    const profil = await this.monteurRepository.findOne({ where: { id } });
    if (!profil) throw new NotFoundException('Monteur introuvable');
    return profil;
  }

  async incrementerMissions(monteurId: string): Promise<void> {
    await this.monteurRepository.increment({ id: monteurId }, 'nombreMissions', 1);
  }

  async mettreAJourNote(monteurId: string, nouvelleNote: number): Promise<void> {
    await this.monteurRepository.update(monteurId, { noteMoyenne: nouvelleNote });
  }

  // ─── Mappers DTO ─────────────────────────────────────────────

  private toPublicDto(p: ProfilMonteur & { certifications?: any[] }): ResponseMonteurPublicDto {
    // [STANDMATCH] Règle : Données publiques — jamais nom complet, telephone, statut
    return {
      id: p.id,
      prenom: p.prenom,
      ville: p.ville,
      codePostal: p.codePostal,
      bio: p.bio,
      tarifJournalier: p.tarifJournalier,
      anneesExperience: p.anneesExperience,
      disponible: p.disponible,
      noteMoyenne: Number(p.noteMoyenne),
      nombreMissions: p.nombreMissions,
      certifications: p.certifications ?? [],
      createdAt: p.createdAt,
    };
  }

  private toPriveDto(p: ProfilMonteur): ResponseMonteurPriveDto {
    return {
      ...this.toPublicDto(p),
      nom: p.nom,
      telephone: p.telephone,
      statut: p.statut,
      latitude: p.latitude ? Number(p.latitude) : null,
      longitude: p.longitude ? Number(p.longitude) : null,
      userId: p.userId,
      updatedAt: p.updatedAt,
    };
  }

  private toAdminDto(p: ProfilMonteur & { user?: any }): ResponseMonteurAdminDto {
    return {
      ...this.toPriveDto(p),
      userEmail: p.user?.email,
    };
  }
}
