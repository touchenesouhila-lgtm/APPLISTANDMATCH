// [STANDMATCH] Règle : Entité Notation — évaluation mutuelle après mission COMPLETED
// Raison : Une notation par noteur par mission — bidirectionnelle (entreprise ↔ monteur)

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
} from 'typeorm';
import { TypeNotation } from '../../common/enums';

// [STANDMATCH] Règle : Unicité (missionId, noteurId) — un seul vote par personne par mission
// Raison : Évite le bourrage de votes et garantit l'intégrité des notes moyennes
@Entity('notations')
@Unique(['missionId', 'noteurId'])
export class Notation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index()
  missionId: string;

  // [STANDMATCH] Règle : noteurId et noteId sont des FK → User.id
  // Raison : Traçabilité par compte utilisateur, indépendante des profils métier
  @Column()
  noteurId: string; // userId de la personne qui note

  @Column()
  @Index()
  noteId: string; // userId de la personne notée

  // Note de 1 à 5 (validé dans le DTO par @Min(1) @Max(5))
  @Column({ type: 'int' })
  note: number;

  @Column({ type: 'text', nullable: true })
  commentaire: string | null;

  @Column({ type: 'enum', enum: TypeNotation })
  type: TypeNotation;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
