// [STANDMATCH] Règle : Logique d'authentification centralisée
// Raison : Inscription, login, refresh token — tout passe par ce service

import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';
import { RegisterDto } from './dto/register.dto';
import { AuthResponseDto } from './dto/response-auth.dto';
import { UserRole } from '../../common/enums';
import { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Valide email + password — appelé par LocalStrategy
   */
  async validateCredentials(email: string, password: string): Promise<User | null> {
    const user = await this.usersService.findByEmail(email);
    if (!user) return null;

    const isValid = await this.usersService.validatePassword(password, user.password);
    if (!isValid) return null;

    // [STANDMATCH] Règle : Compte actif obligatoire
    if (!user.isActive) return null;

    return user;
  }

  /**
   * Inscription d'un nouveau monteur ou entreprise
   */
  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    // [STANDMATCH] Règle : Inscription admin interdite via API publique
    // Raison : Double sécurité côté service (le DTO restreint déjà au niveau type)
    if ((dto.role as UserRole) === UserRole.ADMIN) {
      throw new BadRequestException('Inscription admin non autorisée via cette API');
    }

    const user = await this.usersService.create(dto.email, dto.password, dto.role);
    return this.buildAuthResponse(user);
  }

  /**
   * Connexion — appelé après validation par LocalStrategy
   */
  async login(user: User): Promise<AuthResponseDto> {
    return this.buildAuthResponse(user);
  }

  /**
   * Rafraîchissement du token d'accès
   */
  async refreshTokens(refreshToken: string): Promise<AuthResponseDto> {
    try {
      const payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });

      const user = await this.usersService.findByIdOrFail(payload.sub);
      if (!user.isActive) {
        throw new UnauthorizedException('Compte désactivé');
      }

      return this.buildAuthResponse(user);
    } catch {
      throw new UnauthorizedException('Refresh token invalide ou expiré');
    }
  }

  /**
   * Retourne le profil de l'utilisateur connecté
   */
  async getProfile(userId: string): Promise<User> {
    return this.usersService.findByIdOrFail(userId);
  }

  // ─── Méthode privée ────────────────────────────────────────────

  private buildAuthResponse(user: User): AuthResponseDto {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    // Cast 'as any' sur expiresIn : @nestjs/jwt attend StringValue, nos valeurs sont des ms strings valides
    const accessToken = this.jwtService.sign(payload as any, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get<string>('jwt.expiresIn') as any,
    });

    // [STANDMATCH] Règle : Refresh token à longue durée de vie
    // Raison : Permet de renouveler l'access token sans re-connexion (mobile)
    const refreshToken = this.jwtService.sign(payload as any, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: this.configService.get<string>('jwt.refreshExpiresIn') as any,
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    };
  }
}
