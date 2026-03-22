// [STANDMATCH] Règle : Module messagerie — auto-suffisant
// Raison : La messagerie ne dépend d'aucun autre module métier — elle gère ses propres entités

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Message } from './message.entity';
import { MessagerieService } from './messagerie.service';
import { MessagerieController } from './messagerie.controller';
import { MessagerieFilterService } from './messagerie-filter.service';

@Module({
  imports: [TypeOrmModule.forFeature([Message])],
  controllers: [MessagerieController],
  providers: [MessagerieService, MessagerieFilterService],
  exports: [MessagerieService, MessagerieFilterService],
})
export class MessagerieModule {}
