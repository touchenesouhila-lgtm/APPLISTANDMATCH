// [STANDMATCH] Règle : Entité Message — messagerie interne avec filtrage anti-désintermédiation
// Raison : Toutes les communications passent par la plateforme — jamais de coordonnées directes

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
import { User } from '../users/user.entity';

@Entity('messages')
// Index sur destinataireId pour les requêtes "messages non lus"
@Index(['destinataireId', 'lu'])
// Index composite pour la récupération des conversations
@Index(['expediteurId', 'destinataireId'])
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'expediteurId' })
  expediteur: User;

  @Column()
  expediteurId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'destinataireId' })
  destinataire: User;

  @Column()
  destinataireId: string;

  // [STANDMATCH] Règle : missionId optionnel — contextualise la conversation
  // Raison : Les échanges sont toujours liés à une mission pour faciliter la modération
  @Column({ nullable: true })
  missionId: string | null;

  // Contenu filtré (anti-désintermédiation) — ce que voient les utilisateurs
  @Column({ type: 'text' })
  contenu: string;

  @Column({ default: false })
  lu: boolean;

  // [STANDMATCH] Règle : contenuOriginal — ADMIN UNIQUEMENT, jamais exposé aux utilisateurs
  // Raison : Sauvegarde avant filtrage — utilisé pour la modération et la résolution des litiges
  // null si le contenu n'a pas été modifié par le filtre
  @Column({ type: 'text', nullable: true })
  contenuOriginal: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
