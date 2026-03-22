// [STANDMATCH] Règle : Service missions — CRUD + gestion des postes + transitions de statut
// Raison : Centralise la logique métier des missions et de leurs postes

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Mission } from './mission.entity';
import { Poste } from './poste.entity';
import { EntreprisesService } from '../entreprises/entreprises.service';
import { CreateMissionDto } from './dto/create-mission.dto';
import { UpdateMissionDto } from './dto/update-mission.dto';
import { CreatePosteDto } from './dto/create-poste.dto';
import { UpdatePosteDto } from './dto/update-poste.dto';
import { SearchMissionsDto } from './dto/search-missions.dto';
import { ResponseMissionDto, ResponsePosteDto } from './dto/response-mission.dto';
import { StatutMission, StatutPoste } from '../../common/enums';
import {
  getPaginationParams,
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/utils/pagination.util';

@Injectable()
export class MissionsService {
  constructor(
    @InjectRepository(Mission)
    private readonly missionRepository: Repository<Mission>,
    @InjectRepository(Poste)
    private readonly posteRepository: Repository<Poste>,
    // [STANDMATCH] Règle : Injection EntreprisesService pour la vérification de propriété
    // Raison : L'userId du JWT ne suffit pas — on résout l'entrepriseId via le profil
    private readonly entreprisesService: EntreprisesService,
  ) {}

  // ─── Création ────────────────────────────────────────────────

  async create(userId: string, dto: CreateMissionDto): Promise<ResponseMissionDto> {
    const profil = await this.getEntrepriseOrFail(userId);

    const mission = this.missionRepository.create({
      entrepriseId: profil.id,
      titre: dto.titre,
      description: dto.description ?? null,
      ville: dto.ville,
      dateDebut: dto.dateDebut,
      dateFin: dto.dateFin,
      budgetTotal: dto.budgetTotal ?? null,
      statut: StatutMission.DRAFT,
    });

    const saved = await this.missionRepository.save(mission);

    // Créer les postes inline si fournis
    if (dto.postes && dto.postes.length > 0) {
      const postes = dto.postes.map((p) =>
        this.posteRepository.create({
          missionId: saved.id,
          intitule: p.intitule,
          certificationRequise: p.certificationRequise ?? null,
          sousTypeRequis: p.sousTypeRequis ?? null,
          nombrePersonnes: p.nombrePersonnes ?? 1,
          tarifJournalierMax: p.tarifJournalierMax ?? null,
          ville: p.ville ?? null,
          dateDebut: p.dateDebut ?? null,
          dateFin: p.dateFin ?? null,
        }),
      );
      saved.postes = await this.posteRepository.save(postes);
    } else {
      saved.postes = [];
    }

    return this.toDto(saved);
  }

  // ─── Recherche publique (PUBLISHED uniquement) ────────────────

  async search(
    filters: SearchMissionsDto,
  ): Promise<PaginatedResult<ResponseMissionDto>> {
    const { skip, take, page } = getPaginationParams({
      page: filters.page,
      limit: filters.limit,
    });

    const qb = this.missionRepository
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.postes', 'p')
      // [STANDMATCH] Règle : Uniquement les missions PUBLISHED dans les endpoints publics
      .where('m.statut = :statut', { statut: StatutMission.PUBLISHED });

    if (filters.ville) {
      qb.andWhere('LOWER(m.ville) LIKE LOWER(:ville)', {
        ville: `%${filters.ville}%`,
      });
    }

    if (filters.dateDebutMin) {
      qb.andWhere('m.dateDebut >= :dateDebutMin', { dateDebutMin: filters.dateDebutMin });
    }

    if (filters.dateDebutMax) {
      qb.andWhere('m.dateDebut <= :dateDebutMax', { dateDebutMax: filters.dateDebutMax });
    }

    // [STANDMATCH] Règle : Filtre certification — EXISTS sur les postes OPEN de la mission
    // Raison : Un monteur CACES cherche des missions compatibles avec son profil
    if (filters.certificationRequise) {
      qb.andWhere(
        `EXISTS (
          SELECT 1 FROM postes p2
          WHERE p2."missionId" = m.id
          AND p2."certificationRequise" = :cert
          AND p2.statut = 'OPEN'
        )`,
        { cert: filters.certificationRequise },
      );
    }

    qb.orderBy('m.dateDebut', 'ASC').skip(skip).take(take);

    const [missions, total] = await qb.getManyAndCount();

    return buildPaginatedResult(
      missions.map((m) => this.toDto(m)),
      total,
      page,
      take,
    );
  }

  // ─── Profil public d'une mission ──────────────────────────────

  async findOnePublic(id: string): Promise<ResponseMissionDto> {
    const mission = await this.missionRepository.findOne({
      where: { id, statut: StatutMission.PUBLISHED },
      relations: ['postes'],
    });
    if (!mission) throw new NotFoundException('Mission introuvable');
    return this.toDto(mission);
  }

  // ─── Mes missions (entreprise connectée) ─────────────────────

  async findMesMissions(
    userId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ResponseMissionDto>> {
    const profil = await this.getEntrepriseOrFail(userId);
    const { skip, take } = getPaginationParams({ page, limit });

    const [missions, total] = await this.missionRepository.findAndCount({
      where: { entrepriseId: profil.id },
      relations: ['postes'],
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return buildPaginatedResult(
      missions.map((m) => this.toDto(m)),
      total,
      page,
      take,
    );
  }

  // ─── Mise à jour (DRAFT uniquement) ──────────────────────────

  async update(
    id: string,
    userId: string,
    dto: UpdateMissionDto,
  ): Promise<ResponseMissionDto> {
    const mission = await this.getMissionAndCheckOwner(id, userId);

    if (mission.statut !== StatutMission.DRAFT) {
      throw new ForbiddenException('Seules les missions en DRAFT peuvent être modifiées');
    }

    Object.assign(mission, dto);
    await this.missionRepository.save(mission);

    return this.loadWithPostes(id);
  }

  // ─── Publication (DRAFT → PUBLISHED) ─────────────────────────

  async publier(id: string, userId: string): Promise<ResponseMissionDto> {
    const mission = await this.getMissionAndCheckOwner(id, userId);

    if (mission.statut !== StatutMission.DRAFT) {
      throw new ForbiddenException('Seule une mission en DRAFT peut être publiée');
    }

    // [STANDMATCH] Règle : Au moins un poste OPEN requis pour publier
    // Raison : Une mission sans poste n'a pas de sens pour les monteurs
    const nbPostesOuverts = await this.posteRepository.count({
      where: { missionId: id, statut: StatutPoste.OPEN },
    });

    if (nbPostesOuverts === 0) {
      throw new BadRequestException(
        'La mission doit avoir au moins un poste ouvert pour être publiée',
      );
    }

    mission.statut = StatutMission.PUBLISHED;
    await this.missionRepository.save(mission);

    return this.loadWithPostes(id);
  }

  // ─── Annulation (DRAFT | PUBLISHED | MATCHING → CANCELLED) ──

  async annuler(id: string, userId: string): Promise<ResponseMissionDto> {
    const mission = await this.getMissionAndCheckOwner(id, userId);

    const annulables = [
      StatutMission.DRAFT,
      StatutMission.PUBLISHED,
      StatutMission.MATCHING,
    ];

    if (!annulables.includes(mission.statut)) {
      throw new ForbiddenException(
        'Cette mission ne peut plus être annulée — contactez le support StandMatch',
      );
    }

    mission.statut = StatutMission.CANCELLED;
    await this.missionRepository.save(mission);

    return this.loadWithPostes(id);
  }

  // ─── Gestion des postes ───────────────────────────────────────

  async addPoste(
    missionId: string,
    userId: string,
    dto: CreatePosteDto,
  ): Promise<ResponsePosteDto> {
    const mission = await this.getMissionAndCheckOwner(missionId, userId);

    // [STANDMATCH] Règle : Postes ajoutables uniquement sur les missions actives
    const modifiables = [StatutMission.DRAFT, StatutMission.PUBLISHED];
    if (!modifiables.includes(mission.statut)) {
      throw new ForbiddenException(
        'Impossible d\'ajouter un poste à une mission dans ce statut',
      );
    }

    const poste = this.posteRepository.create({
      missionId,
      intitule: dto.intitule,
      certificationRequise: dto.certificationRequise ?? null,
      sousTypeRequis: dto.sousTypeRequis ?? null,
      nombrePersonnes: dto.nombrePersonnes ?? 1,
      tarifJournalierMax: dto.tarifJournalierMax ?? null,
      ville: dto.ville ?? null,
      dateDebut: dto.dateDebut ?? null,
      dateFin: dto.dateFin ?? null,
    });

    const saved = await this.posteRepository.save(poste);
    return this.toPosteDto(saved);
  }

  async updatePoste(
    missionId: string,
    posteId: string,
    userId: string,
    dto: UpdatePosteDto,
  ): Promise<ResponsePosteDto> {
    await this.getMissionAndCheckOwner(missionId, userId);

    const poste = await this.posteRepository.findOne({
      where: { id: posteId, missionId },
    });
    if (!poste) throw new NotFoundException('Poste introuvable');

    Object.assign(poste, dto);
    const saved = await this.posteRepository.save(poste);
    return this.toPosteDto(saved);
  }

  // ─── Actions admin ────────────────────────────────────────────

  async findAllAdmin(
    page: number,
    limit: number,
    statut?: StatutMission,
  ): Promise<PaginatedResult<ResponseMissionDto>> {
    const { skip, take } = getPaginationParams({ page, limit });

    const qb = this.missionRepository
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.postes', 'p')
      .orderBy('m.createdAt', 'DESC')
      .skip(skip)
      .take(take);

    if (statut) {
      qb.where('m.statut = :statut', { statut });
    }

    const [missions, total] = await qb.getManyAndCount();

    return buildPaginatedResult(
      missions.map((m) => this.toDto(m)),
      total,
      page,
      take,
    );
  }

  async changerStatut(id: string, statut: StatutMission): Promise<ResponseMissionDto> {
    const mission = await this.findByIdOrFail(id);
    mission.statut = statut;
    await this.missionRepository.save(mission);
    return this.loadWithPostes(id);
  }

  // ─── Méthodes internes ────────────────────────────────────────

  async findByIdOrFail(id: string): Promise<Mission> {
    const mission = await this.missionRepository.findOne({ where: { id } });
    if (!mission) throw new NotFoundException('Mission introuvable');
    return mission;
  }

  private async getEntrepriseOrFail(userId: string) {
    const profil = await this.entreprisesService.findByUserId(userId);
    if (!profil) {
      throw new NotFoundException(
        'Profil entreprise introuvable — créez-le d\'abord via POST /entreprises',
      );
    }
    return profil;
  }

  private async getMissionAndCheckOwner(missionId: string, userId: string): Promise<Mission> {
    const mission = await this.findByIdOrFail(missionId);
    const profil = await this.getEntrepriseOrFail(userId);

    // [STANDMATCH] Règle : Vérification de propriété stricte
    // Raison : Une entreprise ne peut gérer que ses propres missions
    if (mission.entrepriseId !== profil.id) {
      throw new ForbiddenException(
        'Accès refusé — cette mission ne vous appartient pas',
      );
    }

    return mission;
  }

  private async loadWithPostes(id: string): Promise<ResponseMissionDto> {
    const mission = await this.missionRepository.findOne({
      where: { id },
      relations: ['postes'],
    });
    return this.toDto(mission!);
  }

  // ─── Mappers DTO ─────────────────────────────────────────────

  private toDto(m: Mission & { postes?: Poste[] }): ResponseMissionDto {
    return {
      id: m.id,
      entrepriseId: m.entrepriseId,
      titre: m.titre,
      description: m.description,
      ville: m.ville,
      dateDebut: m.dateDebut,
      dateFin: m.dateFin,
      statut: m.statut,
      budgetTotal: m.budgetTotal !== null ? Number(m.budgetTotal) : null,
      postes: (m.postes ?? []).map((p) => this.toPosteDto(p)),
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    };
  }

  private toPosteDto(p: Poste): ResponsePosteDto {
    return {
      id: p.id,
      missionId: p.missionId,
      intitule: p.intitule,
      certificationRequise: p.certificationRequise,
      sousTypeRequis: p.sousTypeRequis,
      nombrePersonnes: p.nombrePersonnes,
      tarifJournalierMax: p.tarifJournalierMax !== null ? Number(p.tarifJournalierMax) : null,
      ville: p.ville,
      dateDebut: p.dateDebut,
      dateFin: p.dateFin,
      statut: p.statut,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }
}
