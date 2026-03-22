// [STANDMATCH] Règle : Entité Mission — publiée par une entreprise, orchestrée par les fondateurs
// Raison : La mission est le cœur du modèle opérationnel — elle regroupe plusieurs postes

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ProfilEntreprise } from '../entreprises/profil-entreprise.entity';
import { Poste } from './poste.entity';
import { StatutMission } from '../../common/enums';

@Entity('missions')
export class Mission {
  // [STANDMATCH] Règle : UUID comme PK — jamais d'auto-increment
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ProfilEntreprise, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entrepriseId' })
  entreprise: ProfilEntreprise;

  @Column()
  entrepriseId: string;

  @Column({ length: 200 })
  titre: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ length: 100 })
  ville: string;

  @Column({ type: 'date' })
  dateDebut: string;

  @Column({ type: 'date' })
  dateFin: string;

  // [STANDMATCH] Règle : Statut DRAFT par défaut — invisible publiquement jusqu'à PUBLISHED
  // Raison : L'entreprise finalise la mission avant de la soumettre
  @Column({ type: 'enum', enum: StatutMission, default: StatutMission.DRAFT })
  statut: StatutMission;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  budgetTotal: number | null;

  // [STANDMATCH] Règle : Cascade sur les postes — supprimer la mission supprime ses postes
  @OneToMany(() => Poste, (poste) => poste.mission, { cascade: true })
  postes: Poste[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
