// [STANDMATCH] Règle : Module notations — accès direct aux profils pour recalcul noteMoyenne
// Raison : La mise à jour de noteMoyenne est une opération financière-critique — injection directe des repos

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notation } from './notation.entity';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';
import { ProfilEntreprise } from '../entreprises/profil-entreprise.entity';
import { Mission } from '../missions/mission.entity';
import { NotationsService } from './notations.service';
import { NotationsController } from './notations.controller';

@Module({
  imports: [
    // Notation : entité principale
    // ProfilMonteur + ProfilEntreprise : mise à jour noteMoyenne après chaque vote
    // Mission : vérification statut COMPLETED
    // DataSource est injecté automatiquement par TypeORM (pour la jointure candidatures ↔ postes)
    TypeOrmModule.forFeature([Notation, ProfilMonteur, ProfilEntreprise, Mission]),
  ],
  controllers: [NotationsController],
  providers: [NotationsService],
  exports: [NotationsService],
})
export class NotationsModule {}
