// [STANDMATCH] Règle : Module disponibilites exporté
// Raison : DisponibilitesService est utilisé par le moteur de recherche (étape 7)

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Disponibilite } from './disponibilite.entity';
import { DisponibilitesService } from './disponibilites.service';
import { DisponibilitesController } from './disponibilites.controller';
import { MonteursModule } from '../monteurs/monteurs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Disponibilite]),
    MonteursModule,
  ],
  controllers: [DisponibilitesController],
  providers: [DisponibilitesService],
  exports: [DisponibilitesService],
})
export class DisponibilitesModule {}
