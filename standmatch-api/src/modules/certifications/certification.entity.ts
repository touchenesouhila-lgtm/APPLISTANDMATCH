// [STANDMATCH] Règle : Certification non vérifiée par défaut
// Raison : verified:false — seul l'admin peut passer à true après contrôle du document

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ProfilMonteur } from '../monteurs/profil-monteur.entity';
import { TypeCertification } from '../../common/enums';

@Entity('certifications')
export class Certification {
  // [STANDMATCH] Règle : UUID comme PK — jamais d'auto-increment
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // N:1 avec ProfilMonteur — un monteur peut avoir plusieurs certifications
  @ManyToOne(() => ProfilMonteur, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'monteurId' })
  monteur: ProfilMonteur;

  @Column()
  monteurId: string;

  @Column({
    type: 'enum',
    enum: TypeCertification,
  })
  type: TypeCertification;

  // Sous-type facultatif (ex: B1, H0, BR, BC pour les habilitations électriques)
  @Column({ length: 50, nullable: true })
  sousType: string | null;

  // Numéro de certification (ex: numéro de licence CACES)
  @Column({ length: 100, nullable: true })
  numero: string | null;

  @Column({ type: 'date', nullable: true })
  dateObtention: Date | null;

  @Column({ type: 'date', nullable: true })
  dateExpiration: Date | null;

  // [STANDMATCH] Règle : Document stocké sur Supabase Storage / S3
  // Raison : Lien permanent vers le fichier PDF/JPG de la certification
  @Column({ nullable: true })
  documentUrl: string | null;

  // Chemin interne Supabase (pour suppression lors de re-upload)
  @Column({ nullable: true })
  documentPath: string | null;

  // [STANDMATCH] Règle : verified:false par défaut — validé par admin uniquement
  // Raison : Une certification non vérifiée n'est pas visible dans les filtres de recherche
  @Column({ default: false })
  verified: boolean;

  // Note de rejet admin (raison du refus)
  @Column({ type: 'text', nullable: true })
  noteRejet: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
