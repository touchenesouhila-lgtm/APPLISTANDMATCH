// [STANDMATCH] Règle : Module paiements — accès direct à ProfilMonteur pour stripeAccountId
// Raison : stripeAccountId est une donnée financière admin-only — injection directe du repo

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Paiement } from './paiement.entity';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';
import { PaiementsService } from './paiements.service';
import { PaiementsController } from './paiements.controller';
import { FacturesModule } from '../factures/factures.module';
import { MonteursModule } from '../monteurs/monteurs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Paiement, ProfilMonteur]),
    FacturesModule,  // Pour FacturesService.findByMissionId() — vérification Facture PAID
    MonteursModule,  // Pour MonteursService.findByUserId() — mes paiements côté monteur
  ],
  controllers: [PaiementsController],
  providers: [PaiementsService],
  exports: [PaiementsService],
})
export class PaiementsModule {}
