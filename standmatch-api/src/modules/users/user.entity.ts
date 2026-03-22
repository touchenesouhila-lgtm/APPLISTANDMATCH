// [STANDMATCH] Règle : Entité User centrale
// Raison : Tous les rôles (MONTEUR, ENTREPRISE, ADMIN) partagent la même table users

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { UserRole } from '../../common/enums';

@Entity('users')
export class User {
  // [STANDMATCH] Règle : UUID comme PK
  // Raison : Jamais d'auto-increment — évite l'énumération des IDs en API
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 255 })
  email: string;

  // [STANDMATCH] Règle : Password hashé et jamais exposé
  // Raison : bcrypt 10 rounds — @Exclude empêche la sérialisation dans les réponses
  @Column()
  @Exclude()
  password: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.MONTEUR,
  })
  role: UserRole;

  @Column({ default: true })
  isActive: boolean;

  // [STANDMATCH] Règle : Timestamps automatiques TypeORM
  // Raison : Traçabilité sur toutes les entités
  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
