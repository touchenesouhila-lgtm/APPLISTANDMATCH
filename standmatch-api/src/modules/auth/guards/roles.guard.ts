// [STANDMATCH] Règle : Contrôle d'accès par rôle
// Raison : Utilisé conjointement avec JwtAuthGuard et @Roles(...) pour restreindre les endpoints

import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Pas de restriction de rôle définie → accès autorisé (seul JWT suffit)
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    const hasRole = requiredRoles.includes(user?.role as UserRole);
    if (!hasRole) {
      throw new ForbiddenException(
        `Accès refusé — rôle requis : ${requiredRoles.join(' ou ')}`,
      );
    }

    return true;
  }
}
