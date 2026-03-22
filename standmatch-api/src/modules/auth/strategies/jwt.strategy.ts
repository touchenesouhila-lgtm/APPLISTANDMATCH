// [STANDMATCH] Règle : Vérification JWT sur toutes les routes protégées
// Raison : Le payload JWT contient id, email, role — évite une requête DB à chaque appel

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';

export interface JwtPayload {
  sub: string;    // User UUID
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      // [STANDMATCH] Règle : JWT extrait du header Authorization: Bearer <token>
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // Non-null assertion : JWT_SECRET est obligatoire au démarrage
      secretOrKey: configService.get<string>('jwt.secret') as string,
    });
  }

  async validate(payload: JwtPayload) {
    // [STANDMATCH] Règle : Vérification que le compte existe et est actif
    // Raison : Un admin peut désactiver un compte sans invalider les tokens existants
    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Session invalide ou compte désactivé');
    }

    // Ce que retourne validate() est injecté dans request.user
    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
  }
}
