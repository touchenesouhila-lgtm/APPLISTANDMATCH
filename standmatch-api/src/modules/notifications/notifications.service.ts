// [STANDMATCH] Règle : Service notifications — pub/sub Redis → WebSocket Gateway
// Raison : Redis découple l'émission (services métier) de la livraison (WebSocket) — prêt pour multi-instances

import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { RedisPubSubService } from './redis-pubsub.service';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationPayload } from './dto/notification-payload.dto';
import { TypeNotification, UserRole } from '../../common/enums';

// Format des canaux Redis
const CHANNEL_USER = (userId: string) => `notifications:user:${userId}`;
const CHANNEL_ROLE = (role: UserRole) => `notifications:role:${role}`;

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly redisPubSub: RedisPubSubService,
    private readonly gateway: NotificationsGateway,
  ) {}

  // ─── Abonnement Redis → Gateway (démarrage du pipeline) ───────

  // [STANDMATCH] Règle : Pattern `notifications:*` — un abonnement couvre tous les canaux
  // Raison : Scalable horizontalement — un nouveau canal n'exige pas de redéploiement
  onModuleInit(): void {
    this.redisPubSub.onMessage('notifications:*', (channel, message) => {
      // Format des canaux : notifications:user:<uuid> ou notifications:role:<ROLE>
      const parts = (channel as string).split(':');
      const scope = parts[1]; // 'user' ou 'role'
      const target = parts[2]; // userId ou UserRole

      if (!scope || !target) return;

      if (scope === 'user') {
        this.gateway.emitToUser(target, message);
      } else if (scope === 'role') {
        this.gateway.emitToRole(target as UserRole, message);
      }
    });

    this.logger.log('Pipeline Redis → WebSocket initialisé (notifications:*)');
  }

  // ─── Notifier un utilisateur spécifique ───────────────────────

  async notify(
    userId: string,
    type: TypeNotification,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: Record<string, any>,
  ): Promise<void> {
    const payload: NotificationPayload = {
      type,
      data: data ?? null,
      timestamp: new Date().toISOString(),
    };
    await this.redisPubSub.publish(CHANNEL_USER(userId), payload);
  }

  // ─── Notifier tous les utilisateurs d'un rôle ─────────────────

  async notifyRole(
    role: UserRole,
    type: TypeNotification,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: Record<string, any>,
  ): Promise<void> {
    const payload: NotificationPayload = {
      type,
      data: data ?? null,
      timestamp: new Date().toISOString(),
    };
    await this.redisPubSub.publish(CHANNEL_ROLE(role), payload);
  }

  // ─── Raccourcis sémantiques ───────────────────────────────────

  // [STANDMATCH] Règle : notifyAdmins = broadcast à tous les fondateurs connectés
  // Raison : Les fondateurs sont toujours sur la même interface — pas besoin de cibler un admin précis
  async notifyAdmins(
    type: TypeNotification,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: Record<string, any>,
  ): Promise<void> {
    return this.notifyRole(UserRole.ADMIN, type, data);
  }
}
