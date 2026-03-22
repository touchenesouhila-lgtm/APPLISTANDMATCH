// [STANDMATCH] Règle : Accès à l'utilisateur courant
// Raison : Extrait l'utilisateur injecté par JwtAuthGuard sans répéter la logique

import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
