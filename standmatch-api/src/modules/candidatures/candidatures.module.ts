// [STANDMATCH] Règle : Module candidatures — imports cross-module via services exportés
// Raison : Vérifie statut monteur (MonteursService) et propriété mission (EntreprisesService)

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Candidature } from './candidature.entity';
import { Poste } from '../missions/poste.entity';
import { Mission } from '../missions/mission.entity';
import { CandidaturesService } from './candidatures.service';
import { CandidaturesController } from './candidatures.controller';
import { MonteursModule } from '../monteurs/monteurs.module';
import { EntreprisesModule } from '../entreprises/entreprises.module';

@Module({
  imports: [
    // Candidature + Poste + Mission pour les vérifications de statut cross-entité
    TypeOrmModule.forFeature([Candidature, Poste, Mission]),
    MonteursModule,    // Pour MonteursService.findByUserId() + statut APPROVED
    EntreprisesModule, // Pour EntreprisesService.findByUserId() + vérification propriété
  ],
  controllers: [CandidaturesController],
  providers: [CandidaturesService],
  exports: [CandidaturesService],
})
export class CandidaturesModule {}
