// [STANDMATCH] Règle : Disponibilité par date — contrainte d'unicité (monteurId, date)
// Raison : Upsert idempotent — une seule entrée par monteur par jour

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';

@Entity('disponibilites')
@Unique(['monteurId', 'date']) // Contrainte DB — un seul enregistrement par (monteur, date)
export class Disponibilite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ProfilMonteur, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'monteurId' })
  monteur: ProfilMonteur;

  @Column()
  monteurId: string;

  // Stocké en DATE (pas TIMESTAMP) — pas de problème de timezone
  @Column({ type: 'date' })
  date: string;

  // [STANDMATCH] Règle : disponible:true par défaut
  // Raison : Le monteur marque explicitement ses jours d'indisponibilité
  @Column({ default: true })
  disponible: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
