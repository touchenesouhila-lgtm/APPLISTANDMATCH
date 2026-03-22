// [STANDMATCH] Règle : Validation des inscriptions
// Raison : class-validator impose les contraintes avant d'atteindre le service

import {
  IsEmail,
  IsEnum,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../../common/enums';

export class RegisterDto {
  @ApiProperty({ example: 'jean.dupont@email.com' })
  @IsEmail({}, { message: 'Email invalide' })
  @MaxLength(255)
  email: string;

  @ApiProperty({
    example: 'MotDePasse123!',
    description: 'Min 8 caractères, 1 majuscule, 1 chiffre',
  })
  @IsString()
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  @MaxLength(100)
  @Matches(/^(?=.*[A-Z])(?=.*\d)/, {
    message: 'Le mot de passe doit contenir au moins 1 majuscule et 1 chiffre',
  })
  password: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.MONTEUR,
    description: 'MONTEUR ou ENTREPRISE — ADMIN créé uniquement en back-office',
  })
  @IsEnum([UserRole.MONTEUR, UserRole.ENTREPRISE], {
    // [STANDMATCH] Règle : Inscription admin interdite via API publique
    // Raison : Les admins sont créés directement en base par les fondateurs
    message: 'Rôle invalide — choisir MONTEUR ou ENTREPRISE',
  })
  role: UserRole.MONTEUR | UserRole.ENTREPRISE;
}
