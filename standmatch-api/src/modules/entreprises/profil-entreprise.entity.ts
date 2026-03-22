// [STANDMATCH] Règle : Entité ProfilEntreprise — client payant de StandMatch
// Raison : L'entreprise est facturée par StandMatch, pas par les monteurs directement

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity('profils_entreprises')
export class ProfilEntreprise {
  // [STANDMATCH] Règle : UUID comme PK — jamais d'auto-increment
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ unique: true })
  userId: string;

  @Column({ length: 200 })
  nomEntreprise: string;

  // SIRET : identifiant légal français (14 chiffres)
  @Column({ length: 14, nullable: true })
  siret: string | null;

  // Secteur d'activité (ex: "Standiste", "Agence événementielle", "Organisateur de salon")
  @Column({ length: 100, nullable: true })
  secteur: string | null;

  @Column({ length: 100, nullable: true })
  ville: string | null;

  // [STANDMATCH] Règle : Téléphone privé — visible uniquement après mission CONFIRMED + Facture PAID
  // Raison : Anti-désintermédiation — les coordonnées directes sont protégées
  @Column({ length: 20, nullable: true })
  telephone: string | null;

  // Adresse complète pour la facturation
  @Column({ type: 'text', nullable: true })
  adresseFacturation: string | null;

  // Nom du contact principal (RH, chef de projet...)
  @Column({ length: 200, nullable: true })
  nomContact: string | null;

  // [STANDMATCH] Règle : Note calculée automatiquement par les monteurs
  // Raison : Mise à jour par NotationsService après chaque mission COMPLETED
  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  noteMoyenne: number;

  // Nombre de missions publiées (compteur informationnel)
  @Column({ default: 0 })
  nombreMissions: number;

  // Vérification admin (optionnelle — contrôle SIRET si souhaité)
  @Column({ default: false })
  siretVerifie: boolean;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
