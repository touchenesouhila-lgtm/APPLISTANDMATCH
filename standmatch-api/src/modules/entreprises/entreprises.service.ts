// [STANDMATCH] Règle : Service entreprises — CRUD + règles de confidentialité
// Raison : L'entreprise est le client payant — ses données sensibles sont protégées

import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfilEntreprise } from './profil-entreprise.entity';
import { CreateEntrepriseDto } from './dto/create-entreprise.dto';
import { UpdateEntrepriseDto } from './dto/update-entreprise.dto';
import {
  ResponseEntreprisePublicDto,
  ResponseEntreprisePriveeDto,
  ResponseEntrepriseAdminDto,
} from './dto/response-entreprise.dto';
import {
  getPaginationParams,
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/utils/pagination.util';

@Injectable()
export class EntreprisesService {
  constructor(
    @InjectRepository(ProfilEntreprise)
    private readonly entrepriseRepository: Repository<ProfilEntreprise>,
  ) {}

  // ─── Création ────────────────────────────────────────────────

  async create(userId: string, dto: CreateEntrepriseDto): Promise<ResponseEntreprisePriveeDto> {
    // [STANDMATCH] Règle : Un seul profil entreprise par utilisateur
    const existing = await this.entrepriseRepository.findOne({ where: { userId } });
    if (existing) {
      throw new ConflictException('Un profil entreprise existe déjà pour ce compte');
    }

    // Vérification unicité SIRET si fourni
    if (dto.siret) {
      const siretExistant = await this.entrepriseRepository.findOne({
        where: { siret: dto.siret },
      });
      if (siretExistant) {
        throw new ConflictException('Ce SIRET est déjà associé à un autre compte');
      }
    }

    const profil = this.entrepriseRepository.create({ userId, ...dto });
    const saved = await this.entrepriseRepository.save(profil);
    return this.toPriveeDto(saved);
  }

  // ─── Mon profil (entreprise connectée) ───────────────────────

  async findMien(userId: string): Promise<ResponseEntreprisePriveeDto> {
    const profil = await this.entrepriseRepository.findOne({ where: { userId } });
    if (!profil) {
      throw new NotFoundException('Profil entreprise introuvable — créez-le d\'abord');
    }
    return this.toPriveeDto(profil);
  }

  // ─── Mise à jour ──────────────────────────────────────────────

  async updateMien(userId: string, dto: UpdateEntrepriseDto): Promise<ResponseEntreprisePriveeDto> {
    const profil = await this.entrepriseRepository.findOne({ where: { userId } });
    if (!profil) {
      throw new NotFoundException('Profil entreprise introuvable');
    }

    // Si changement de SIRET, vérifier unicité
    if (dto.siret && dto.siret !== profil.siret) {
      const siretExistant = await this.entrepriseRepository.findOne({
        where: { siret: dto.siret },
      });
      if (siretExistant) {
        throw new ConflictException('Ce SIRET est déjà associé à un autre compte');
      }
      // Changement de SIRET → re-vérification admin nécessaire
      profil.siretVerifie = false;
    }

    Object.assign(profil, dto);
    const saved = await this.entrepriseRepository.save(profil);
    return this.toPriveeDto(saved);
  }

  // ─── Profil public par ID ─────────────────────────────────────

  async findOnePublic(id: string): Promise<ResponseEntreprisePublicDto> {
    const profil = await this.entrepriseRepository.findOne({
      where: { id, isActive: true },
    });
    if (!profil) {
      throw new NotFoundException('Entreprise introuvable');
    }
    return this.toPublicDto(profil);
  }

  // ─── Actions admin ────────────────────────────────────────────

  async findAllAdmin(
    page = 1,
    limit = 20,
  ): Promise<PaginatedResult<ResponseEntrepriseAdminDto>> {
    const { skip, take } = getPaginationParams({ page, limit });

    const [profils, total] = await this.entrepriseRepository
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.user', 'u')
      .orderBy('e.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return buildPaginatedResult(
      profils.map((e) => this.toAdminDto(e)),
      total,
      page,
      take,
    );
  }

  async verifierSiret(id: string): Promise<ResponseEntrepriseAdminDto> {
    const profil = await this.findByIdOrFail(id);
    profil.siretVerifie = true;
    const saved = await this.entrepriseRepository.save(profil);
    return this.toAdminDto(saved);
  }

  async desactiver(id: string): Promise<ResponseEntrepriseAdminDto> {
    const profil = await this.findByIdOrFail(id);
    profil.isActive = false;
    const saved = await this.entrepriseRepository.save(profil);
    return this.toAdminDto(saved);
  }

  // ─── Méthodes internes ────────────────────────────────────────

  async findByUserId(userId: string): Promise<ProfilEntreprise | null> {
    return this.entrepriseRepository.findOne({ where: { userId } });
  }

  async findByIdOrFail(id: string): Promise<ProfilEntreprise> {
    const profil = await this.entrepriseRepository.findOne({ where: { id } });
    if (!profil) throw new NotFoundException('Entreprise introuvable');
    return profil;
  }

  async incrementerMissions(entrepriseId: string): Promise<void> {
    await this.entrepriseRepository.increment(
      { id: entrepriseId },
      'nombreMissions',
      1,
    );
  }

  async mettreAJourNote(entrepriseId: string, nouvelleNote: number): Promise<void> {
    await this.entrepriseRepository.update(entrepriseId, { noteMoyenne: nouvelleNote });
  }

  // ─── Mappers DTO ─────────────────────────────────────────────

  private toPublicDto(e: ProfilEntreprise): ResponseEntreprisePublicDto {
    // [STANDMATCH] Règle : Données publiques — jamais telephone, siret, coordonnées
    return {
      id: e.id,
      nomEntreprise: e.nomEntreprise,
      secteur: e.secteur,
      ville: e.ville,
      noteMoyenne: Number(e.noteMoyenne),
      nombreMissions: e.nombreMissions,
      createdAt: e.createdAt,
    };
  }

  private toPriveeDto(e: ProfilEntreprise): ResponseEntreprisePriveeDto {
    return {
      ...this.toPublicDto(e),
      siret: e.siret,
      telephone: e.telephone,
      adresseFacturation: e.adresseFacturation,
      nomContact: e.nomContact,
      siretVerifie: e.siretVerifie,
      isActive: e.isActive,
      userId: e.userId,
      updatedAt: e.updatedAt,
    };
  }

  private toAdminDto(e: ProfilEntreprise & { user?: any }): ResponseEntrepriseAdminDto {
    return {
      ...this.toPriveeDto(e),
      userEmail: e.user?.email,
    };
  }
}
