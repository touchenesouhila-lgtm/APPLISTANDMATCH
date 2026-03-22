// [STANDMATCH] Règle : WebSocket Gateway — authentification JWT obligatoire à la connexion
// Raison : Les notifications sont personnalisées par userId et rôle — pas de canal anonyme

import { Logger } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { UserRole } from '../../common/enums';

@WebSocketGateway({
  // Namespace dédié — évite les conflits avec d'autres gateways futurs
  namespace: '/notifications',
  cors: { origin: '*', credentials: true },
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private readonly server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  // ─── Connexion — authentification JWT ────────────────────────

  // [STANDMATCH] Règle : Token JWT dans client.handshake.auth.token
  // Raison : Socket.IO v4 recommande auth{} pour les credentials (vs query string exposé dans les logs)
  async handleConnection(client: Socket): Promise<void> {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ||
        (client.handshake.query?.token as string | undefined);

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify<JwtPayload>(token);

      // Stocker l'identité dans les data du socket pour le handleDisconnect
      client.data.userId = payload.sub;
      client.data.role = payload.role;

      // Rejoindre la room personnelle + la room de rôle
      await client.join(`user:${payload.sub}`);
      await client.join(`role:${payload.role}`);

      this.logger.debug(
        `Client connecté : ${client.id} → user:${payload.sub} (${payload.role})`,
      );
    } catch {
      // Token invalide ou expiré — déconnexion immédiate
      client.disconnect();
    }
  }

  // ─── Déconnexion ─────────────────────────────────────────────

  handleDisconnect(client: Socket): void {
    this.logger.debug(
      `Client déconnecté : ${client.id} (user:${client.data?.userId ?? 'inconnu'})`,
    );
  }

  // ─── Émission ciblée par userId ───────────────────────────────

  // [STANDMATCH] Règle : Room `user:<userId>` — un utilisateur peut avoir plusieurs onglets/appareils
  // Raison : Socket.IO rooms permettent d'émettre vers tous les sockets d'un même utilisateur
  emitToUser(userId: string, payload: unknown): void {
    this.server.to(`user:${userId}`).emit('notification', payload);
  }

  // ─── Émission par rôle (broadcast) ────────────────────────────

  emitToRole(role: UserRole, payload: unknown): void {
    this.server.to(`role:${role}`).emit('notification', payload);
  }
}
