// [STANDMATCH] Règle : Service messagerie — filtrage systématique avant persistance
// Raison : Toute coordination directe hors plateforme est détectée et masquée

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './message.entity';
import { MessagerieFilterService } from './messagerie-filter.service';
import { SendMessageDto } from './dto/send-message.dto';
import {
  ResponseMessageDto,
  ResponseMessageAdminDto,
  ResponseConversationDto,
} from './dto/response-message.dto';
import {
  getPaginationParams,
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/utils/pagination.util';

@Injectable()
export class MessagerieService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
    private readonly filterService: MessagerieFilterService,
  ) {}

  // ─── Envoi de message ─────────────────────────────────────────

  async envoyer(
    expediteurId: string,
    dto: SendMessageDto,
  ): Promise<ResponseMessageDto> {
    // Interdire l'envoi à soi-même
    if (dto.destinataireId === expediteurId) {
      throw new BadRequestException('Vous ne pouvez pas vous envoyer un message à vous-même');
    }

    // [STANDMATCH] Règle : Filtrage systématique AVANT enregistrement en base
    // Raison : Aucun contenu non filtré ne doit être lisible par les utilisateurs
    const { contenuFiltre, estModifie } = this.filterService.filter(dto.contenu);

    const message = this.messageRepository.create({
      expediteurId,
      destinataireId: dto.destinataireId,
      missionId: dto.missionId ?? null,
      contenu: contenuFiltre,
      // [STANDMATCH] Règle : contenuOriginal sauvegardé seulement si filtrage a eu lieu
      // Raison : Optimisation — ne stocke l'original que quand il diverge du filtré
      contenuOriginal: estModifie ? dto.contenu : null,
      lu: false,
    });

    const saved = await this.messageRepository.save(message);
    return this.toDto(saved);
  }

  // ─── Liste des conversations ──────────────────────────────────

  // [STANDMATCH] Règle : Dernier message par interlocuteur avec compteur non lus
  // Raison : UX mobile-first — la liste de conversations est la vue principale de la messagerie
  async findConversations(userId: string): Promise<ResponseConversationDto[]> {
    // Charger les 500 derniers messages de l'utilisateur (envoyés ou reçus)
    // puis dédupliquer par interlocuteur côté application (MVP)
    const messages = await this.messageRepository.find({
      where: [{ expediteurId: userId }, { destinataireId: userId }],
      order: { createdAt: 'DESC' },
      take: 500,
    });

    // Grouper par interlocuteur unique, garder seulement le dernier message
    const conversationMap = new Map<string, Message>();
    const nonLusMap = new Map<string, number>();

    for (const msg of messages) {
      const partnerId =
        msg.expediteurId === userId ? msg.destinataireId : msg.expediteurId;

      if (!conversationMap.has(partnerId)) {
        conversationMap.set(partnerId, msg);
        nonLusMap.set(partnerId, 0);
      }

      // Compter les non-lus reçus de cet interlocuteur
      if (msg.destinataireId === userId && !msg.lu) {
        nonLusMap.set(partnerId, (nonLusMap.get(partnerId) ?? 0) + 1);
      }
    }

    return Array.from(conversationMap.entries()).map(([otherUserId, msg]) => ({
      otherUserId,
      dernierMessage: this.toDto(msg),
      nonLus: nonLusMap.get(otherUserId) ?? 0,
    }));
  }

  // ─── Messages avec un interlocuteur précis ────────────────────

  async findConversationWith(
    userId: string,
    otherUserId: string,
    page: number,
    limit: number,
    missionId?: string,
  ): Promise<PaginatedResult<ResponseMessageDto>> {
    const { skip, take } = getPaginationParams({ page, limit });

    const qb = this.messageRepository
      .createQueryBuilder('m')
      .where(
        `(m.expediteurId = :userId AND m.destinataireId = :otherUserId)
         OR (m.expediteurId = :otherUserId AND m.destinataireId = :userId)`,
        { userId, otherUserId },
      )
      .orderBy('m.createdAt', 'DESC')
      .skip(skip)
      .take(take);

    if (missionId) {
      qb.andWhere('m.missionId = :missionId', { missionId });
    }

    const [messages, total] = await qb.getManyAndCount();

    // [STANDMATCH] Règle : Marquer automatiquement les messages reçus comme lus
    // Raison : UX — dès que l'utilisateur lit la conversation, tout est marqué lu
    const unreadIds = messages
      .filter((m) => m.destinataireId === userId && !m.lu)
      .map((m) => m.id);

    if (unreadIds.length > 0) {
      await this.messageRepository
        .createQueryBuilder()
        .update(Message)
        .set({ lu: true })
        .whereInIds(unreadIds)
        .execute();
    }

    return buildPaginatedResult(
      messages.map((m) => this.toDto(m)),
      total,
      page,
      take,
    );
  }

  // ─── Marquer un message comme lu ─────────────────────────────

  async marquerLu(id: string, userId: string): Promise<ResponseMessageDto> {
    const message = await this.messageRepository.findOne({ where: { id } });
    if (!message) throw new NotFoundException('Message introuvable');

    // [STANDMATCH] Règle : Seul le destinataire peut marquer un message comme lu
    // Raison : L'expéditeur ne décide pas si son message a été lu
    if (message.destinataireId !== userId) {
      throw new ForbiddenException(
        'Seul le destinataire peut marquer un message comme lu',
      );
    }

    if (message.lu) return this.toDto(message); // Déjà lu — idempotent

    message.lu = true;
    const saved = await this.messageRepository.save(message);
    return this.toDto(saved);
  }

  // ─── Compteur de messages non lus ────────────────────────────

  // [STANDMATCH] Règle : Compteur non-lus — utile pour le badge mobile
  // Raison : Notification légère sans charger tous les messages
  async countNonLus(userId: string): Promise<{ count: number }> {
    const count = await this.messageRepository.count({
      where: { destinataireId: userId, lu: false },
    });
    return { count };
  }

  // ─── Actions admin ────────────────────────────────────────────

  async findAllAdmin(
    page: number,
    limit: number,
    onlyFiltres = false,
  ): Promise<PaginatedResult<ResponseMessageAdminDto>> {
    const { skip, take } = getPaginationParams({ page, limit });

    const qb = this.messageRepository
      .createQueryBuilder('m')
      .orderBy('m.createdAt', 'DESC')
      .skip(skip)
      .take(take);

    // [STANDMATCH] Règle : Filtre admin — voir uniquement les messages filtrés
    // Raison : Facilite la modération — concentre l'attention sur les tentatives détectées
    if (onlyFiltres) {
      qb.where('m.contenuOriginal IS NOT NULL');
    }

    const [messages, total] = await qb.getManyAndCount();

    return buildPaginatedResult(
      messages.map((m) => this.toAdminDto(m)),
      total,
      page,
      take,
    );
  }

  // ─── Mappers DTO ─────────────────────────────────────────────

  private toDto(m: Message): ResponseMessageDto {
    // [STANDMATCH] Règle : contenuOriginal EXCLU du mapper public
    // Raison : Garantie de non-exposition — même si la méthode est appelée par erreur
    return {
      id: m.id,
      expediteurId: m.expediteurId,
      destinataireId: m.destinataireId,
      missionId: m.missionId,
      contenu: m.contenu,
      lu: m.lu,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    };
  }

  private toAdminDto(m: Message): ResponseMessageAdminDto {
    return {
      ...this.toDto(m),
      contenuOriginal: m.contenuOriginal,
      estFiltre: m.contenuOriginal !== null,
    };
  }
}
