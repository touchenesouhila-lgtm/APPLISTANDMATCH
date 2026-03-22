// [STANDMATCH] Règle : Endpoints certifications — upload multipart + validation admin
// Raison : Le document de certification est uploadé via multipart/form-data

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { CertificationsService } from './certifications.service';
import { CreateCertificationDto } from './dto/create-certification.dto';
import { RejectCertificationDto } from './dto/verify-certification.dto';
import {
  ResponseCertificationPublicDto,
  ResponseCertificationPriveDto,
  ResponseCertificationAdminDto,
} from './dto/response-certification.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { FileValidationPipe } from '../../common/pipes/file-validation.pipe';
import { UserRole } from '../../common/enums';

// Multer en mémoire — le buffer est passé directement à Supabase
const multerOptions = { storage: memoryStorage() };

@ApiTags('Certifications')
@Controller('certifications')
export class CertificationsController {
  constructor(private readonly certificationsService: CertificationsService) {}

  // ─── POST /certifications — Soumettre une certification ────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Post()
  @UseInterceptors(FileInterceptor('document', multerOptions))
  @ApiConsumes('multipart/form-data')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Soumettre une certification avec son document (PDF/JPG/PNG)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['CACES_R489', 'CACES_R482', 'HABILITATION_ELECTRIQUE', 'TRAVAIL_HAUTEUR', 'AUTRE'] },
        sousType: { type: 'string', example: 'B1' },
        numero: { type: 'string' },
        dateObtention: { type: 'string', format: 'date' },
        dateExpiration: { type: 'string', format: 'date' },
        document: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({ status: 201, type: ResponseCertificationPriveDto })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCertificationDto,
    @UploadedFile(new FileValidationPipe()) file?: Express.Multer.File,
  ): Promise<ResponseCertificationPriveDto> {
    return this.certificationsService.create(userId, dto, file);
  }

  // ─── GET /certifications/me — Mes certifications ──────────────

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Get('me')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mes certifications (toutes, vérifiées ou non)' })
  @ApiResponse({ status: 200, type: [ResponseCertificationPriveDto] })
  async findMiennes(
    @CurrentUser('id') userId: string,
  ): Promise<ResponseCertificationPriveDto[]> {
    return this.certificationsService.findMiennes(userId);
  }

  // ─── GET /certifications/monteur/:monteurId — Certifications publiques ─

  @Public()
  @Get('monteur/:monteurId')
  @ApiOperation({ summary: 'Certifications vérifiées d\'un monteur (publiques)' })
  @ApiResponse({ status: 200, type: [ResponseCertificationPublicDto] })
  async findByMonteur(
    @Param('monteurId', ParseUUIDPipe) monteurId: string,
  ): Promise<ResponseCertificationPublicDto[]> {
    return this.certificationsService.findByMonteur(monteurId);
  }

  // ─── PATCH /certifications/:id/document — Re-upload du document ─

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Patch(':id/document')
  @UseInterceptors(FileInterceptor('document', multerOptions))
  @ApiConsumes('multipart/form-data')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Re-uploader le document d\'une certification (repasse en non-vérifiée)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { document: { type: 'string', format: 'binary' } },
    },
  })
  async uploadDocument(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) certifId: string,
    @UploadedFile(new FileValidationPipe()) file: Express.Multer.File,
  ): Promise<ResponseCertificationPriveDto> {
    return this.certificationsService.uploadDocument(userId, certifId, file);
  }

  // ─── DELETE /certifications/:id — Supprimer une certification ─

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MONTEUR)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Supprimer une de mes certifications' })
  async remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) certifId: string,
  ): Promise<void> {
    return this.certificationsService.remove(userId, certifId);
  }

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINTS ADMIN — Vérification des certifications
  // ═══════════════════════════════════════════════════════════════

  // [STANDMATCH] Règle : Validation manuelle admin — certified:true uniquement par admin
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/toutes')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Liste toutes les certifications' })
  @ApiQuery({ name: 'pending', required: false, type: Boolean, description: 'Filtrer sur celles en attente de vérification' })
  async findAllAdmin(
    @Query('pending') pending?: string,
  ): Promise<ResponseCertificationAdminDto[]> {
    return this.certificationsService.findAllAdmin(pending === 'true');
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/verifier')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Vérifier (approuver) une certification' })
  @ApiResponse({ status: 200, type: ResponseCertificationAdminDto })
  async verifier(
    @Param('id', ParseUUIDPipe) certifId: string,
  ): Promise<ResponseCertificationAdminDto> {
    return this.certificationsService.verifier(certifId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/rejeter')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: '[ADMIN] Rejeter une certification avec une note' })
  @ApiResponse({ status: 200, type: ResponseCertificationAdminDto })
  async rejeter(
    @Param('id', ParseUUIDPipe) certifId: string,
    @Body() dto: RejectCertificationDto,
  ): Promise<ResponseCertificationAdminDto> {
    return this.certificationsService.rejeter(certifId, dto);
  }
}
