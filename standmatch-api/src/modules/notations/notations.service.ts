// [STANDMATCH] Règle : Service notations — évaluation mutuelle post-mission, recalcul automatique des moyennes
// Raison : Ordre impératif : mission COMPLETED → candidature ACCEPTED → autorisation → notation → recalcul noteMoyenne

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Notation } from './notation.entity';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';
import { ProfilEntreprise } from '../entreprises/profil-entreprise.entity';
import { Mission } from '../missions/mission.entity';
import { CreateNotationDto } from './dto/create-notation.dto';
import { ResponseNotationDto } from './dto/response-notation.dto';
import { TypeNotation, StatutMission, StatutCandidature, UserRole } from '../../common/enums';
import {
  getPaginationParams,
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/utils/pagination.util';

@Injectable()
export class NotationsService {
  constructor(
    @InjectRepository(Notation)
    private readonly notationRepository: Repository<Notation>,
    // [STANDMATCH] Règle : Repos ProfilMonteur et ProfilEntreprise injectés directement
    // Raison : Mise à jour de noteMoyenne — donnée calculée sans passer par les services publics
    @InjectRepository(ProfilMonteur)
    private readonly monteurRepository: Repository<ProfilMonteur>,
    @InjectRepository(ProfilEntreprise)
    private readonly entrepriseRepository: Repository<ProfilEntreprise>,
    @InjectRepository(Mission)
    private readonly missionRepository: Repository<Mission>,
    // DataSource pour la vérification de candidature ACCEPTED (jointure candidatures ↔ postes)
    private readonly dataSource: DataSource,
  ) {}

  // ─── Créer une notation (MONTEUR ou ENTREPRISE) ───────────────

  async noter(
    userId: string,
    userRole: UserRole,
    dto: CreateNotationDto,
  ): Promise<ResponseNotationDto> {
    // Vérifier la cohérence rôle / type de notation
    if (
      userRole === UserRole.ENTREPRISE &&
      dto.type !== TypeNotation.ENTREPRISE_NOTE_MONTEUR
    ) {
      throw new ForbiddenException(
        'Une entreprise ne peut créer que des notations de type ENTREPRISE_NOTE_MONTEUR',
      );
    }
    if (
      userRole === UserRole.MONTEUR &&
      dto.type !== TypeNotation.MONTEUR_NOTE_ENTREPRISE
    ) {
      throw new ForbiddenException(
        'Un monteur ne peut créer que des notations de type MONTEUR_NOTE_ENTREPRISE',
      );
    }

    // [STANDMATCH] Règle : Mission COMPLETED obligatoire avant toute notation
    // Raison : On ne note que ce qui est terminé — pas en cours, pas annulé
    const mission = await this.missionRepository.findOne({ where: { id: dto.missionId } });
    if (!mission) throw new NotFoundException('Mission introuvable');
    if (mission.statut !== StatutMission.COMPLETED) {
      throw new ForbiddenException(
        'La notation n\'est possible que sur une mission au statut COMPLETED',
      );
    }

    // Vérifier qu'il n'existe pas déjà une notation de cet utilisateur pour cette mission
    const existing = await this.notationRepository.findOne({
      where: { missionId: dto.missionId, noteurId: userId },
    });
    if (existing) {
      throw new ConflictException('Vous avez déjà noté cette mission');
    }

    if (dto.type === TypeNotation.ENTREPRISE_NOTE_MONTEUR) {
      await this.verifierAutorisationEntreprise(userId, mission, dto.noteId);
    } else {
      await this.verifierAutorisationMonteur(userId, mission, dto.noteId);
    }

    const notation = this.notationRepository.create({
      missionId: dto.missionId,
      noteurId: userId,
      noteId: dto.noteId,
      type: dto.type,
      note: dto.note,
      commentaire: dto.commentaire ?? null,
    });

    const saved = await this.notationRepository.save(notation);

    // [STANDMATCH] Règle : Recalcul automatique de noteMoyenne après chaque notation
    // Raison : La note moyenne doit toujours refléter l'ensemble des évaluations reçues
    await this.recalculerNoteMoyenne(dto.noteId, dto.type);

    return this.toDto(saved);
  }

  // ─── Notations reçues par un monteur (public) ─────────────────

  async findByMonteur(
    monteurId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ResponseNotationDto>> {
    const monteur = await this.monteurRepository.findOne({ where: { id: monteurId } });
    if (!monteur) throw new NotFoundException('Profil monteur introuvable');

    const { skip, take } = getPaginationParams({ page, limit });

    const [notations, total] = await this.notationRepository.findAndCount({
      where: { noteId: monteur.userId, type: TypeNotation.ENTREPRISE_NOTE_MONTEUR },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return buildPaginatedResult(notations.map((n) => this.toDto(n)), total, page, take);
  }

  // ─── Notations reçues par une entreprise (public) ─────────────

  async findByEntreprise(
    entrepriseId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ResponseNotationDto>> {
    const entreprise = await this.entrepriseRepository.findOne({ where: { id: entrepriseId } });
    if (!entreprise) throw new NotFoundException('Profil entreprise introuvable');

    const { skip, take } = getPaginationParams({ page, limit });

    const [notations, total] = await this.notationRepository.findAndCount({
      where: { noteId: entreprise.userId, type: TypeNotation.MONTEUR_NOTE_ENTREPRISE },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return buildPaginatedResult(notations.map((n) => this.toDto(n)), total, page, take);
  }

  // ─── Supprimer une notation (ADMIN) ───────────────────────────

  async supprimerAdmin(id: string): Promise<void> {
    const notation = await this.notationRepository.findOne({ where: { id } });
    if (!notation) throw new NotFoundException('Notation introuvable');

    // [STANDMATCH] Règle : Recalcul noteMoyenne après suppression admin
    // Raison : La suppression modifie la moyenne — il faut la recalculer avec les notations restantes
    const { noteId, type } = notation;
    await this.notationRepository.remove(notation);
    await this.recalculerNoteMoyenne(noteId, type);
  }

  // ─── Vérification d'autorisation ENTREPRISE ───────────────────

  private async verifierAutorisationEntreprise(
    userId: string,
    mission: Mission,
    noteId: string, // userId du monteur noté
  ): Promise<void> {
    // L'entreprise doit être propriétaire de la mission
    const entreprise = await this.entrepriseRepository.findOne({ where: { userId } });
    if (!entreprise) {
      throw new ForbiddenException('Profil entreprise introuvable pour cet utilisateur');
    }
    if (mission.entrepriseId !== entreprise.id) {
      throw new ForbiddenException('Vous n\'êtes pas l\'entreprise liée à cette mission');
    }

    // Le monteur noté doit avoir une candidature ACCEPTED sur un poste de cette mission
    const monteur = await this.monteurRepository.findOne({ where: { userId: noteId } });
    if (!monteur) {
      throw new BadRequestException('Le monteur noté est introuvable');
    }

    await this.verifierCandidatureAcceptee(mission.id, monteur.id);
  }

  // ─── Vérification d'autorisation MONTEUR ──────────────────────

  private async verifierAutorisationMonteur(
    userId: string,
    mission: Mission,
    noteId: string, // userId de l'entreprise notée
  ): Promise<void> {
    const monteur = await this.monteurRepository.findOne({ where: { userId } });
    if (!monteur) {
      throw new ForbiddenException('Profil monteur introuvable pour cet utilisateur');
    }

    // Le monteur doit avoir une candidature ACCEPTED sur un poste de cette mission
    await this.verifierCandidatureAcceptee(mission.id, monteur.id);

    // L'entreprise notée doit être propriétaire de la mission
    const entreprise = await this.entrepriseRepository.findOne({ where: { id: mission.entrepriseId } });
    if (!entreprise || entreprise.userId !== noteId) {
      throw new BadRequestException(
        'Le noteId ne correspond pas à l\'entreprise propriétaire de cette mission',
      );
    }
  }

  // ─── Vérification candidature ACCEPTED (SQL brut pour la jointure) ─

  private async verifierCandidatureAcceptee(
    missionId: string,
    monteurId: string,
  ): Promise<void> {
    // [STANDMATCH] Règle : Candidature ACCEPTED requise pour noter — preuve de participation
    // Raison : Seuls les monteurs ayant réellement travaillé sur la mission peuvent noter et être notés
    const rows = await this.dataSource.query<{ id: string }[]>(
      `SELECT c.id
       FROM candidatures c
       INNER JOIN postes p ON c."posteId" = p.id
       WHERE p."missionId" = $1
         AND c."monteurId" = $2
         AND c.statut = $3
       LIMIT 1`,
      [missionId, monteurId, StatutCandidature.ACCEPTED],
    );

    if (!rows || rows.length === 0) {
      throw new ForbiddenException(
        'Le monteur n\'a pas de candidature ACCEPTED sur cette mission — notation impossible',
      );
    }
  }

  // ─── Recalcul noteMoyenne ─────────────────────────────────────

  private async recalculerNoteMoyenne(noteId: string, type: TypeNotation): Promise<void> {
    // Calcul de la moyenne via une requête d'agrégation directe
    const result = await this.notationRepository
      .createQueryBuilder('n')
      .select('AVG(n.note)', 'moyenne')
      .addSelect('COUNT(n.id)', 'total')
      .where('n.noteId = :noteId', { noteId })
      .andWhere('n.type = :type', { type })
      .getRawOne<{ moyenne: string | null; total: string }>();

    const noteMoyenne = result?.moyenne ? parseFloat(parseFloat(result.moyenne).toFixed(2)) : 0;

    if (type === TypeNotation.ENTREPRISE_NOTE_MONTEUR) {
      // Mettre à jour la note moyenne du monteur
      const monteur = await this.monteurRepository.findOne({ where: { userId: noteId } });
      if (monteur) {
        monteur.noteMoyenne = noteMoyenne;
        await this.monteurRepository.save(monteur);
      }
    } else {
      // Mettre à jour la note moyenne de l'entreprise
      const entreprise = await this.entrepriseRepository.findOne({ where: { userId: noteId } });
      if (entreprise) {
        entreprise.noteMoyenne = noteMoyenne;
        await this.entrepriseRepository.save(entreprise);
      }
    }
  }

  // ─── Mapper DTO ───────────────────────────────────────────────

  private toDto(n: Notation): ResponseNotationDto {
    return {
      id: n.id,
      missionId: n.missionId,
      noteurId: n.noteurId,
      noteId: n.noteId,
      type: n.type,
      note: n.note,
      commentaire: n.commentaire,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    };
  }
}
