// [STANDMATCH] Règle : Redis pub/sub — deux clients séparés (publish ≠ subscribe)
// Raison : ioredis interdit les commandes normales sur un client en mode subscribe

import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import type { RedisOptions } from 'ioredis';

@Injectable()
export class RedisPubSubService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisPubSubService.name);

  private publisher: Redis;
  private subscriber: Redis;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const options: RedisOptions = {
      host: this.configService.get<string>('redis.host') ?? 'localhost',
      port: this.configService.get<number>('redis.port') ?? 6379,
      password: this.configService.get<string>('redis.password') || undefined,
      // [STANDMATCH] Règle : lazyConnect — ne pas bloquer le démarrage si Redis est absent en dev
      // Raison : L'app reste fonctionnelle sans Redis — les notifications sont dégradées silencieusement
      lazyConnect: true,
      enableReadyCheck: false,
      maxRetriesPerRequest: 1,
    };

    this.publisher = new Redis(options);
    this.subscriber = new Redis(options);

    this.publisher.on('error', (err: Error) =>
      this.logger.warn(`[Publisher] ${err.message}`),
    );
    this.subscriber.on('error', (err: Error) =>
      this.logger.warn(`[Subscriber] ${err.message}`),
    );
  }

  onModuleDestroy(): void {
    this.publisher?.disconnect();
    this.subscriber?.disconnect();
  }

  // ─── Publication ──────────────────────────────────────────────

  async publish(channel: string, payload: unknown): Promise<void> {
    try {
      await this.publisher.publish(channel, JSON.stringify(payload));
    } catch (err) {
      this.logger.warn(`[publish] Échec Redis — ${(err as Error).message}`);
    }
  }

  // ─── Abonnement par pattern ───────────────────────────────────

  // [STANDMATCH] Règle : psubscribe sur notifications:* — un seul abonnement pour tous les canaux
  // Raison : Scalable — un nouveau type de canal n'exige pas de ré-abonnement
  onMessage(
    pattern: string,
    callback: (channel: string, message: unknown) => void,
  ): void {
    this.subscriber.psubscribe(pattern, (err) => {
      if (err) this.logger.warn(`[psubscribe] ${err.message}`);
    });

    this.subscriber.on('pmessage', (_pat: string, channel: string, rawMessage: string) => {
      try {
        callback(channel, JSON.parse(rawMessage));
      } catch {
        // Ignore les messages malformés
      }
    });
  }
}
