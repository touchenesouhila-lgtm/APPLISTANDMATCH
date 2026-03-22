// [STANDMATCH] Règle : Module admin — DataSource uniquement, pas d'import de modules métier
// Raison : Évite les dépendances circulaires — le dashboard utilise des requêtes SQL directes

import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';

@Module({
  // DataSource est injecté automatiquement par TypeORM — pas de forFeature() nécessaire
  // Le service utilise des requêtes SQL brutes pour l'agrégation cross-tables
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
