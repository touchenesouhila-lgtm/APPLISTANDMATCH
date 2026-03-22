// [STANDMATCH] Règle : Module certifications exporté
// Raison : CertificationsService est utilisé par le moteur de recherche (étape 7)

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Certification } from './certification.entity';
import { CertificationsService } from './certifications.service';
import { CertificationsController } from './certifications.controller';
import { MonteursModule } from '../monteurs/monteurs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Certification]),
    MonteursModule, // Pour MonteursService (findByUserId)
  ],
  controllers: [CertificationsController],
  providers: [CertificationsService],
  exports: [CertificationsService],
})
export class CertificationsModule {}
