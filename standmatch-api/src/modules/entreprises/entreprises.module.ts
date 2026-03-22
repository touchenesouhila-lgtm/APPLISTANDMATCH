// [STANDMATCH] Règle : Module entreprises exporté
// Raison : EntreprisesService est utilisé par MissionsService, CandidaturesService, NotationsService, FacturesService

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfilEntreprise } from './profil-entreprise.entity';
import { EntreprisesService } from './entreprises.service';
import { EntreprisesController } from './entreprises.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ProfilEntreprise])],
  controllers: [EntreprisesController],
  providers: [EntreprisesService],
  exports: [EntreprisesService],
})
export class EntreprisesModule {}
