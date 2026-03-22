// [STANDMATCH] Règle : Module missions exporté
// Raison : MissionsService est utilisé par CandidaturesService, FacturesService, NotationsService

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Mission } from './mission.entity';
import { Poste } from './poste.entity';
import { MissionsService } from './missions.service';
import { MissionsController } from './missions.controller';
import { EntreprisesModule } from '../entreprises/entreprises.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Mission, Poste]),
    // [STANDMATCH] Règle : Import EntreprisesModule pour la vérification de propriété
    // Raison : MissionsService.getEntrepriseOrFail() résout l'entrepriseId depuis le userId JWT
    EntreprisesModule,
  ],
  controllers: [MissionsController],
  providers: [MissionsService],
  exports: [MissionsService],
})
export class MissionsModule {}
