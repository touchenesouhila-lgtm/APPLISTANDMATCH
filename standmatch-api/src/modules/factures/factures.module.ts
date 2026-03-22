// [STANDMATCH] Règle : Module factures — exports pour PaiementsModule
// Raison : PaiementsService vérifie que la facture est PAID avant tout versement monteur

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Facture } from './facture.entity';
import { FacturesService } from './factures.service';
import { FacturesController } from './factures.controller';
import { MissionsModule } from '../missions/missions.module';
import { EntreprisesModule } from '../entreprises/entreprises.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Facture]),
    MissionsModule,    // Pour MissionsService.findByIdOrFail() + vérification statut COMPLETED
    EntreprisesModule, // Pour EntreprisesService.findByUserId() + vérification propriété
  ],
  controllers: [FacturesController],
  providers: [FacturesService],
  exports: [FacturesService],
})
export class FacturesModule {}
