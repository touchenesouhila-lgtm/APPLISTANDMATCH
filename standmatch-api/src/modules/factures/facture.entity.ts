// [STANDMATCH] Règle : Entité Facture — émise par StandMatch à l'entreprise cliente
// Raison : C'est StandMatch qui facture, jamais le monteur directement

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
import { ProfilEntreprise } from '../entreprises/profil-entreprise.entity';
import { StatutFacture } from '../../common/enums';

@Entity('factures')
@Index(['entrepriseId', 'statut'])
export class Facture {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // [STANDMATCH] Règle : Numéro de facture unique auto-généré (SM-AAAA-XXXX)
  // Raison : Obligation légale — chaque facture a un numéro chronologique unique
  @Column({ unique: true, length: 20 })
  numeroFacture: string;

  @ManyToOne(() => Mission, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'missionId' })
  mission: Mission;

  @Column()
  missionId: string;

  @ManyToOne(() => ProfilEntreprise, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'entrepriseId' })
  entreprise: ProfilEntreprise;

  @Column()
  entrepriseId: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  montantHT: number;

  // [STANDMATCH] Règle : TVA à 20% par défaut — modifiable selon le statut de l'entreprise
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 20 })
  tva: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  montantTTC: number;

  @Column({ type: 'enum', enum: StatutFacture, default: StatutFacture.DRAFT })
  statut: StatutFacture;

  @Column({ type: 'date' })
  dateEmission: string;

  @Column({ type: 'date' })
  dateEcheance: string;

  // [STANDMATCH] Règle : stripePaymentIntentId stocké lors de l'envoi de la facture
  // Raison : Permet de retrouver le paiement Stripe et de générer le client_secret
  @Column({ nullable: true })
  stripePaymentIntentId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
