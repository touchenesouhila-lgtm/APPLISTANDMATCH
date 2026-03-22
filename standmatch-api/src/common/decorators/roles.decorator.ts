// [STANDMATCH] Règle : Contrôle d'accès par rôle
// Raison : Chaque endpoint sensible doit déclarer les rôles autorisés

import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../enums';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
