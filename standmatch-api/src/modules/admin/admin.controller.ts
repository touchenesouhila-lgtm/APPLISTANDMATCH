// [STANDMATCH] Règle : Contrôleur admin — accès ADMIN uniquement sur tous les endpoints
// Raison : Le tableau de bord expose des données financières et opérationnelles confidentielles

import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { ResponseDashboardDto } from './dto/response-dashboard.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth('JWT-auth')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ─── GET /admin/dashboard — Tableau de bord global ────────────

  // [STANDMATCH] Règle : Dashboard = requêtes parallèles cross-tables — données temps réel
  // Raison : Les fondateurs pilotent l'opérationnel et le financier depuis un seul appel
  @Get('dashboard')
  @ApiOperation({
    summary: '[ADMIN] Tableau de bord — statistiques globales de la plateforme',
    description:
      'Agrège en temps réel : monteurs (pending/approuvés), missions (par statut), ' +
      'finances (factures, paiements, commissions). Toutes les requêtes sont parallèles.',
  })
  @ApiResponse({
    status: 200,
    type: ResponseDashboardDto,
    description: 'Statistiques globales consolidées',
  })
  async getDashboard(): Promise<ResponseDashboardDto> {
    return this.adminService.getDashboard();
  }
}
