// [STANDMATCH] Règle : Service candidatures — dépôt, suivi, matching admin
// Raison : Le matching est semi-manuel — les fondateurs acceptent/rejettent, jamais automatiquement

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Candidature } from './candidature.entity';
import { Poste } from '../missions/poste.entity';
import { Mission } from '../missions/mission.entity';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';
import { MonteursService } from '../monteurs/monteurs.service';
import { EntreprisesService } from '../entreprises/entreprises.service';
import { CreateCandidatureDto } from './dto/create-candidature.dto';
import {
  ResponseCandidatureDto,
  PosteCandidatureContexteDto,
  MonteurCandidatureContexteDto,
} from './dto/response-candidature.dto';
import {
  StatutCandidature,
  StatutMonteur,
  StatutMission,
  StatutPoste,
} from '../../common/enums';
import {
  getPaginationParams,
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/utils/pagination.util';

@Injectable()
export class CandidaturesService {
  constructor(
    @InjectRepository(Candidature)
    private readonly candidatureRepository: Repository<Candidature>,
    // [STANDMATCH] Règle : Repos Poste et Mission en injection directe
    // Raison : Vérifications de statut cross-module sans dépendance circulaire
    @InjectRepository(Poste)
    private readonly posteRepository: Repository<Poste>,
    @InjectRepository(Mission)
    private readonly missionRepository: Repository<Mission>,
    private readonly monteursService: MonteursService,
    private readonly entreprisesService: EntreprisesService,
  ) {}

  // ─── Dépôt de candidature ────────────────────────────────────

  async postuler(
    userId: string,
    dto: CreateCandidatureDto,
  ): Promise<ResponseCandidatureDto> {
    // 1. Vérifier le profil monteur APPROVED
    // [STANDMATCH] Règle : Seuls les monteurs APPROVED peuvent postuler
    // Raison : Anti-spam — les profils non validés ne polluent pas les candidatures
    const profilMonteur = await this.monteursService.findByUserId(userId);
    if (!profilMonteur) {
      throw new NotFoundException('Profil monteur introuvable — créez-le d\'abord');
    }
    if (profilMonteur.statut !== StatutMonteur.APPROVED) {
      throw new ForbiddenException(
        'Votre profil doit être approuvé par l\'équipe StandMatch pour postuler',
      );
    }

    // 2. Vérifier que le poste est OPEN
    const poste = await this.posteRepository.findOne({ where: { id: dto.posteId } });
    if (!poste) throw new NotFoundException('Poste introuvable');
    if (poste.statut !== StatutPoste.OPEN) {
      throw new ForbiddenException('Ce poste n\'est plus ouvert aux candidatures');
    }

    // 3. Vérifier que la mission est PUBLISHED
    const mission = await this.missionRepository.findOne({ where: { id: poste.missionId } });
    if (!mission || mission.statut !== StatutMission.PUBLISHED) {
      throw new ForbiddenException('La mission associée à ce poste n\'est pas disponible');
    }

    // 4. Vérifier l'unicité (posteId, monteurId)
    const existing = await this.candidatureRepository.findOne({
      where: { posteId: dto.posteId, monteurId: profilMonteur.id },
    });
    if (existing) {
      throw new ConflictException('Vous avez déjà postulé à ce poste');
    }

    const candidature = this.candidatureRepository.create({
      posteId: dto.posteId,
      monteurId: profilMonteur.id,
      messageCandidature: dto.messageCandidature ?? null,
      statut: StatutCandidature.PENDING,
    });

    const saved = await this.candidatureRepository.save(candidature);
    return this.toDto(saved);
  }

  // ─── Mes candidatures (monteur connecté) ─────────────────────

  async findMesCandidatures(
    userId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ResponseCandidatureDto>> {
    const profilMonteur = await this.monteursService.findByUserId(userId);
    if (!profilMonteur) throw new NotFoundException('Profil monteur introuvable');

    const { skip, take } = getPaginationParams({ page, limit });

    const [candidatures, total] = await this.candidatureRepository.findAndCount({
      where: { monteurId: profilMonteur.id },
      // [STANDMATCH] Règle : Chargement du poste + mission pour le contexte du monteur
      // Raison : Le monteur doit voir "Chef de chantier — Maison&Objet Paris 10-13 juin"
      relations: ['poste', 'poste.mission'],
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return buildPaginatedResult(
      candidatures.map((c) => this.toDto(c, { includePoste: true })),
      total,
      page,
      take,
    );
  }

  // ─── Candidatures d'un poste (entreprise propriétaire) ───────

  async findCandidaturesByPoste(
    posteId: string,
    userId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ResponseCandidatureDto>> {
    // Vérifier propriété du poste via la mission
    const poste = await this.posteRepository.findOne({ where: { id: posteId } });
    if (!poste) throw new NotFoundException('Poste introuvable');

    const mission = await this.missionRepository.findOne({ where: { id: poste.missionId } });
    if (!mission) throw new NotFoundException('Mission introuvable');

    const profilEntreprise = await this.entreprisesService.findByUserId(userId);
    if (!profilEntreprise || mission.entrepriseId !== profilEntreprise.id) {
      throw new ForbiddenException('Accès refusé — ce poste ne vous appartient pas');
    }

    const { skip, take } = getPaginationParams({ page, limit });

    const [candidatures, total] = await this.candidatureRepository.findAndCount({
      where: { posteId },
      relations: ['monteur'],
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return buildPaginatedResult(
      candidatures.map((c) => this.toDto(c, { includeMonteur: true })),
      total,
      page,
      take,
    );
  }

  // ─── Retrait de candidature (monteur) ────────────────────────

  async retirer(id: string, userId: string): Promise<ResponseCandidatureDto> {
    const candidature = await this.findByIdOrFail(id);
    const profilMonteur = await this.monteursService.findByUserId(userId);

    if (!profilMonteur || candidature.monteurId !== profilMonteur.id) {
      throw new ForbiddenException(
        'Accès refusé — cette candidature ne vous appartient pas',
      );
    }

    if (candidature.statut !== StatutCandidature.PENDING) {
      throw new ForbiddenException(
        'Seules les candidatures en attente peuvent être retirées',
      );
    }

    candidature.statut = StatutCandidature.WITHDRAWN;
    const saved = await this.candidatureRepository.save(candidature);
    return this.toDto(saved);
  }

  // ─── Actions admin ────────────────────────────────────────────

  async findAllAdmin(
    page: number,
    limit: number,
    statut?: StatutCandidature,
  ): Promise<PaginatedResult<ResponseCandidatureDto>> {
    const { skip, take } = getPaginationParams({ page, limit });

    const qb = this.candidatureRepository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.poste', 'p')
      .leftJoinAndSelect('p.mission', 'm')
      .leftJoinAndSelect('c.monteur', 'pm')
      .orderBy('c.createdAt', 'DESC')
      .skip(skip)
      .take(take);

    if (statut) {
      qb.where('c.statut = :statut', { statut });
    }

    const [candidatures, total] = await qb.getManyAndCount();

    return buildPaginatedResult(
      candidatures.map((c) => this.toDto(c, { includePoste: true, includeMonteur: true })),
      total,
      page,
      take,
    );
  }

  async accepter(id: string): Promise<ResponseCandidatureDto> {
    const candidature = await this.findByIdOrFail(id);

    if (candidature.statut !== StatutCandidature.PENDING) {
      throw new ForbiddenException(
        'Seules les candidatures en attente peuvent être acceptées',
      );
    }

    candidature.statut = StatutCandidature.ACCEPTED;
    await this.candidatureRepository.save(candidature);

    // [STANDMATCH] Règle : Remplissage automatique du poste si quota atteint
    // Raison : Si ACCEPTED >= nombrePersonnes, le poste passe automatiquement à FILLED
    const poste = await this.posteRepository.findOne({
      where: { id: candidature.posteId },
    });

    if (poste && poste.statut === StatutPoste.OPEN) {
      const acceptedCount = await this.candidatureRepository.count({
        where: { posteId: candidature.posteId, statut: StatutCandidature.ACCEPTED },
      });
      if (acceptedCount >= poste.nombrePersonnes) {
        poste.statut = StatutPoste.FILLED;
        await this.posteRepository.save(poste);
      }
    }

    return this.toDto(candidature);
  }

  async rejeter(id: string): Promise<ResponseCandidatureDto> {
    const candidature = await this.findByIdOrFail(id);

    if (candidature.statut !== StatutCandidature.PENDING) {
      throw new ForbiddenException(
        'Seules les candidatures en attente peuvent être rejetées',
      );
    }

    candidature.statut = StatutCandidature.REJECTED;
    const saved = await this.candidatureRepository.save(candidature);
    return this.toDto(saved);
  }

  // ─── Méthodes internes ────────────────────────────────────────

  async findByIdOrFail(id: string): Promise<Candidature> {
    const c = await this.candidatureRepository.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Candidature introuvable');
    return c;
  }

  // ─── Mapper DTO ──────────────────────────────────────────────

  private toDto(
    c: Candidature & {
      poste?: Poste & { mission?: Mission };
      monteur?: ProfilMonteur;
    },
    options: { includePoste?: boolean; includeMonteur?: boolean } = {},
  ): ResponseCandidatureDto {
    const dto: ResponseCandidatureDto = {
      id: c.id,
      posteId: c.posteId,
      monteurId: c.monteurId,
      statut: c.statut,
      messageCandidature: c.messageCandidature,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };

    if (options.includePoste && c.poste) {
      const posteCtx: PosteCandidatureContexteDto = {
        intitule: c.poste.intitule,
        certificationRequise: c.poste.certificationRequise,
        tarifJournalierMax:
          c.poste.tarifJournalierMax !== null ? Number(c.poste.tarifJournalierMax) : null,
        ville: c.poste.ville,
        dateDebut: c.poste.dateDebut,
        dateFin: c.poste.dateFin,
        missionId: c.poste.missionId,
        missionTitre: c.poste.mission?.titre ?? '',
        missionVille: c.poste.mission?.ville ?? '',
        missionDateDebut: c.poste.mission?.dateDebut ?? '',
        missionDateFin: c.poste.mission?.dateFin ?? '',
      };
      dto.poste = posteCtx;
    }

    if (options.includeMonteur && c.monteur) {
      const monteurCtx: MonteurCandidatureContexteDto = {
        id: c.monteur.id,
        prenom: c.monteur.prenom,
        ville: c.monteur.ville,
        noteMoyenne: Number(c.monteur.noteMoyenne),
        nombreMissions: c.monteur.nombreMissions,
      };
      dto.monteur = monteurCtx;
    }

    return dto;
  }
}
