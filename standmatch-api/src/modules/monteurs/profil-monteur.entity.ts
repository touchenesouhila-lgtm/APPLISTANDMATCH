// [STANDMATCH] Règle : Profil monteur PENDING par défaut
// Raison : Tout profil monteur commence invisible — validation manuelle admin obligatoire

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { User } from '../users/user.entity';
import { StatutMonteur } from '../../common/enums';

@Entity('profils_monteurs')
export class ProfilMonteur {
  // [STANDMATCH] Règle : UUID comme PK — jamais d'auto-increment
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // [STANDMATCH] Règle : Liaison 1:1 avec User, cascade DELETE
  // Raison : Supprimer le compte User supprime aussi le profil monteur
  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  // [STANDMATCH] Règle : PENDING par défaut — invisible publiquement
  // Raison : Validation manuelle admin obligatoire avant toute visibilité
  @Column({
    type: 'enum',
    enum: StatutMonteur,
    default: StatutMonteur.PENDING,
  })
  statut: StatutMonteur;

  @Column({ length: 100 })
  prenom: string;

  @Column({ length: 100 })
  nom: string;

  // [STANDMATCH] Règle : Téléphone privé — jamais exposé avant mission CONFIRMED + facture PAID
  @Column({ length: 20, nullable: true })
  telephone: string | null;

  @Column({ length: 100, nullable: true })
  ville: string | null;

  @Column({ length: 10, nullable: true })
  codePostal: string | null;

  // Coordonnées GPS pour la recherche par rayon (formule Haversine)
  @Column({ type: 'decimal', precision: 9, scale: 6, nullable: true })
  latitude: number | null;

  @Column({ type: 'decimal', precision: 9, scale: 6, nullable: true })
  longitude: number | null;

  @Column({ type: 'text', nullable: true })
  bio: string | null;

  @Column({ type: 'decimal', precision: 8, scale: 2, nullable: true })
  tarifJournalier: number | null;

  // Années d'expérience déclarées par le monteur
  @Column({ default: 0 })
  anneesExperience: number;

  @Column({ default: true })
  disponible: boolean;

  // [STANDMATCH] Règle : Note calculée automatiquement
  // Raison : Mise à jour par NotationsService après chaque notation validée
  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  noteMoyenne: number;

  // Compteur de missions réalisées — incrémenté par MissionsService à COMPLETED
  @Column({ default: 0 })
  nombreMissions: number;

  // [STANDMATCH] Règle : stripeAccountId ADMIN UNIQUEMENT — jamais exposé publiquement
  // Raison : Identifiant du compte Stripe Connect du monteur (acct_xxxxx) — données financières sensibles
  @Column({ nullable: true })
  stripeAccountId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
