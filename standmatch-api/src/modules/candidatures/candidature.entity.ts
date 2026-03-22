// [STANDMATCH] Règle : Entité Candidature — un monteur postule à un poste précis
// Raison : Le matching se fait poste par poste, pas à la mission globale

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';
import { Poste } from '../missions/poste.entity';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';
import { StatutCandidature } from '../../common/enums';

// [STANDMATCH] Règle : Unicité (posteId, monteurId) — un seul dépôt par monteur par poste
// Raison : Évite les candidatures en double et garantit l'intégrité du matching
@Entity('candidatures')
@Unique(['posteId', 'monteurId'])
export class Candidature {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Poste, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'posteId' })
  poste: Poste;

  @Column()
  posteId: string;

  @ManyToOne(() => ProfilMonteur, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'monteurId' })
  monteur: ProfilMonteur;

  @Column()
  monteurId: string;

  // [STANDMATCH] Règle : Statut PENDING par défaut — l'admin valide, jamais l'entreprise directement
  // Raison : Modèle semi-manuel — les fondateurs orchestrent tout le matching
  @Column({ type: 'enum', enum: StatutCandidature, default: StatutCandidature.PENDING })
  statut: StatutCandidature;

  // Message d'accompagnement du monteur (motivation, disponibilités spécifiques, etc.)
  @Column({ type: 'text', nullable: true })
  messageCandidature: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
