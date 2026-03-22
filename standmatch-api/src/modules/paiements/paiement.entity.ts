// [STANDMATCH] Règle : Entité Paiement — versement StandMatch → monteur via Stripe Connect
// Raison : C'est StandMatch qui paie le monteur (après déduction de la commission) — jamais l'entreprise directement

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Mission } from '../missions/mission.entity';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';
import { StatutPaiement } from '../../common/enums';

@Entity('paiements')
@Index(['monteurId', 'statut'])
export class Paiement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Mission, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'missionId' })
  mission: Mission;

  @Column()
  missionId: string;

  @ManyToOne(() => ProfilMonteur, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'monteurId' })
  monteur: ProfilMonteur;

  @Column()
  monteurId: string;

  // Montant convenu avec le monteur (avant déduction de la commission)
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  montantBrut: number;

  // [STANDMATCH] Règle : Commission StandMatch calculée automatiquement
  // Raison : Taux configuré dans STRIPE_COMMISSION_RATE (défaut 12%) — jamais en dur
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  commission: number;

  // Montant effectivement versé au monteur (montantBrut - commission)
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  montantNet: number;

  @Column({ type: 'enum', enum: StatutPaiement, default: StatutPaiement.PENDING })
  statut: StatutPaiement;

  // [STANDMATCH] Règle : stripeTransferId stocké après le virement Stripe Connect
  // Raison : Traçabilité comptable — chaque versement est lié à un Transfer Stripe unique
  @Column({ nullable: true })
  stripeTransferId: string | null;

  // Horodatage du versement effectif (non null seulement si PAID)
  @Column({ type: 'timestamptz', nullable: true })
  datePaiement: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
