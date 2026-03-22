// [STANDMATCH] Règle : Entité Poste — sous-élément d'une mission (une mission = plusieurs postes)
// Raison : Chaque poste correspond à un profil de monteur requis (certifications, tarif, dates)

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Mission } from './mission.entity';
import { TypeCertification, StatutPoste } from '../../common/enums';

@Entity('postes')
export class Poste {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Mission, (mission) => mission.postes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'missionId' })
  mission: Mission;

  @Column()
  missionId: string;

  // Intitulé du poste (ex: "Chef de chantier", "Monteur CACES", "Manutentionnaire")
  @Column({ length: 200 })
  intitule: string;

  // [STANDMATCH] Règle : Certification requise nullable — pas tous les postes n'en exigent une
  @Column({ type: 'enum', enum: TypeCertification, nullable: true })
  certificationRequise: TypeCertification | null;

  // Précision de la certification (ex: B1, H0, BR pour habilitations électriques)
  @Column({ length: 50, nullable: true })
  sousTypeRequis: string | null;

  @Column({ default: 1 })
  nombrePersonnes: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, nullable: true })
  tarifJournalierMax: number | null;

  // Ville spécifique au poste (peut différer de la ville de la mission)
  @Column({ length: 100, nullable: true })
  ville: string | null;

  @Column({ type: 'date', nullable: true })
  dateDebut: string | null;

  @Column({ type: 'date', nullable: true })
  dateFin: string | null;

  // [STANDMATCH] Règle : Statut OPEN par défaut — passe à FILLED quand le matching est confirmé
  @Column({ type: 'enum', enum: StatutPoste, default: StatutPoste.OPEN })
  statut: StatutPoste;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
