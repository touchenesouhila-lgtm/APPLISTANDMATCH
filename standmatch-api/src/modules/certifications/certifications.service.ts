// [STANDMATCH] Règle : Service certifications — upload + validation admin
// Raison : Centralise la logique métier des certifications avec stockage Supabase

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Certification } from './certification.entity';
import { CreateCertificationDto } from './dto/create-certification.dto';
import { RejectCertificationDto } from './dto/verify-certification.dto';
import {
  ResponseCertificationPublicDto,
  ResponseCertificationPriveDto,
  ResponseCertificationAdminDto,
} from './dto/response-certification.dto';
import { MonteursService } from '../monteurs/monteurs.service';
import { StorageService } from '../../common/storage/storage.service';
import { IsNull } from 'typeorm';

@Injectable()
export class CertificationsService {
  constructor(
    @InjectRepository(Certification)
    private readonly certifRepository: Repository<Certification>,
    private readonly monteursService: MonteursService,
    private readonly storageService: StorageService,
  ) {}

  // ─── Création avec upload de document ────────────────────────

  async create(
    userId: string,
    dto: CreateCertificationDto,
    file?: Express.Multer.File,
  ): Promise<ResponseCertificationPriveDto> {
    // Récupère le profil monteur de l'utilisateur
    const profil = await this.monteursService.findByUserId(userId);
    if (!profil) {
      throw new BadRequestException('Créez d\'abord votre profil monteur');
    }

    // [STANDMATCH] Règle : Vérification doublon de certification
    // Raison : Un monteur ne peut pas avoir deux fois le même type + sousType
    // TypeORM : null dans FindOptionsWhere requiert IsNull()
    const existing = await this.certifRepository.findOne({
      where: {
        monteurId: profil.id,
        type: dto.type,
        sousType: dto.sousType ?? IsNull(),
      },
    });
    if (existing) {
      throw new BadRequestException(
        `Vous avez déjà soumis une certification de type ${dto.type}${dto.sousType ? ' - ' + dto.sousType : ''}`,
      );
    }

    let documentUrl: string | null = null;
    let documentPath: string | null = null;

    // Upload du document si fourni
    if (file) {
      const result = await this.storageService.upload(
        file,
        `certifications/${profil.id}`,
      );
      documentUrl = result.url;
      documentPath = result.path;
    }

    const certif = this.certifRepository.create({
      monteurId: profil.id,
      type: dto.type,
      sousType: dto.sousType ?? null,
      numero: dto.numero ?? null,
      dateObtention: dto.dateObtention ? new Date(dto.dateObtention) : null,
      dateExpiration: dto.dateExpiration ? new Date(dto.dateExpiration) : null,
      documentUrl,
      documentPath,
      // [STANDMATCH] Règle : verified:false par défaut
      verified: false,
    });

    const saved = await this.certifRepository.save(certif);
    return this.toPriveDto(saved);
  }

  // ─── Mes certifications (monteur connecté) ────────────────────

  async findMiennes(userId: string): Promise<ResponseCertificationPriveDto[]> {
    const profil = await this.monteursService.findByUserId(userId);
    if (!profil) return [];

    const certifs = await this.certifRepository.find({
      where: { monteurId: profil.id },
      order: { createdAt: 'DESC' },
    });

    return certifs.map((c) => this.toPriveDto(c));
  }

  // ─── Certifications publiques d'un monteur ────────────────────

  async findByMonteur(monteurId: string): Promise<ResponseCertificationPublicDto[]> {
    // [STANDMATCH] Règle : Seules les certifications verified:true sont publiques
    // Raison : Un document non contrôlé ne doit jamais apparaître dans les filtres
    const certifs = await this.certifRepository.find({
      where: { monteurId, verified: true },
      order: { type: 'ASC' },
    });

    return certifs.map((c) => this.toPublicDto(c));
  }

  // ─── Re-upload du document (monteur) ─────────────────────────

  async uploadDocument(
    userId: string,
    certifId: string,
    file: Express.Multer.File,
  ): Promise<ResponseCertificationPriveDto> {
    const certif = await this.findByIdOrFail(certifId);
    await this.assertAppartientAuMonteur(userId, certif);

    // Supprime l'ancien document si existant
    if (certif.documentPath) {
      await this.storageService.delete(certif.documentPath);
    }

    const result = await this.storageService.upload(
      file,
      `certifications/${certif.monteurId}`,
    );

    // Le re-upload repasse la certification en non-vérifiée
    certif.documentUrl = result.url;
    certif.documentPath = result.path;
    certif.verified = false;
    certif.noteRejet = null;

    const saved = await this.certifRepository.save(certif);
    return this.toPriveDto(saved);
  }

  // ─── Suppression (monteur) ────────────────────────────────────

  async remove(userId: string, certifId: string): Promise<void> {
    const certif = await this.findByIdOrFail(certifId);
    await this.assertAppartientAuMonteur(userId, certif);

    // Supprime le document du storage
    if (certif.documentPath) {
      await this.storageService.delete(certif.documentPath);
    }

    await this.certifRepository.remove(certif);
  }

  // ─── Actions admin ────────────────────────────────────────────

  async verifier(certifId: string): Promise<ResponseCertificationAdminDto> {
    const certif = await this.findByIdOrFail(certifId);
    certif.verified = true;
    certif.noteRejet = null;
    const saved = await this.certifRepository.save(certif);
    return this.toAdminDto(saved);
  }

  async rejeter(
    certifId: string,
    dto: RejectCertificationDto,
  ): Promise<ResponseCertificationAdminDto> {
    const certif = await this.findByIdOrFail(certifId);
    certif.verified = false;
    certif.noteRejet = dto.noteRejet ?? null;
    const saved = await this.certifRepository.save(certif);
    return this.toAdminDto(saved);
  }

  async findAllAdmin(
    onlyPending = false,
  ): Promise<ResponseCertificationAdminDto[]> {
    const qb = this.certifRepository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.monteur', 'm')
      .orderBy('c.createdAt', 'ASC');

    if (onlyPending) {
      // Certifications soumises mais non vérifiées (avec document)
      qb.where('c.verified = false AND c.documentUrl IS NOT NULL AND c.noteRejet IS NULL');
    }

    const certifs = await qb.getMany();
    return certifs.map((c) => this.toAdminDto(c));
  }

  // ─── Méthode interne — utilisée par MonteursService (étape 7) ─

  async findVerifiedByMonteurId(monteurId: string): Promise<Certification[]> {
    return this.certifRepository.find({
      where: { monteurId, verified: true },
    });
  }

  // ─── Helpers privés ──────────────────────────────────────────

  private async findByIdOrFail(id: string): Promise<Certification> {
    const certif = await this.certifRepository.findOne({ where: { id } });
    if (!certif) throw new NotFoundException('Certification introuvable');
    return certif;
  }

  private async assertAppartientAuMonteur(
    userId: string,
    certif: Certification,
  ): Promise<void> {
    const profil = await this.monteursService.findByUserId(userId);
    if (!profil || profil.id !== certif.monteurId) {
      throw new ForbiddenException('Accès refusé — cette certification ne vous appartient pas');
    }
  }

  // ─── Mappers DTO ─────────────────────────────────────────────

  private toPublicDto(c: Certification): ResponseCertificationPublicDto {
    // [STANDMATCH] Règle : documentUrl jamais exposé publiquement
    return {
      id: c.id,
      type: c.type,
      sousType: c.sousType,
      numero: c.numero,
      dateObtention: c.dateObtention,
      dateExpiration: c.dateExpiration,
      verified: c.verified,
      createdAt: c.createdAt,
    };
  }

  private toPriveDto(c: Certification): ResponseCertificationPriveDto {
    return {
      ...this.toPublicDto(c),
      documentUrl: c.documentUrl,
      noteRejet: c.noteRejet,
      monteurId: c.monteurId,
      updatedAt: c.updatedAt,
    };
  }

  private toAdminDto(c: Certification): ResponseCertificationAdminDto {
    return this.toPriveDto(c);
  }
}
