// [STANDMATCH] Règle : Module monteurs exporté
// Raison : MonteursService est utilisé par CandidaturesService, NotationsService, PaiementsService

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfilMonteur } from './profil-monteur.entity';
import { MonteursService } from './monteurs.service';
import { MonteursController } from './monteurs.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ProfilMonteur])],
  controllers: [MonteursController],
  providers: [MonteursService],
  exports: [MonteursService],
})
export class MonteursModule {}
