// [STANDMATCH] Règle : Module notifications @Global — injectable partout sans import explicite
// Raison : Tous les modules métier doivent pouvoir appeler NotificationsService sans créer de dépendances circulaires

import { Global, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RedisPubSubService } from './redis-pubsub.service';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsService } from './notifications.service';

@Global()
@Module({
  imports: [
    // AuthModule exporte JwtModule — fournit JwtService au Gateway pour la vérification des tokens
    AuthModule,
  ],
  providers: [RedisPubSubService, NotificationsGateway, NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
