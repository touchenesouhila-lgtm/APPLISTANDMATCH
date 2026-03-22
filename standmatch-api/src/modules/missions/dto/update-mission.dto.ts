// [STANDMATCH] Règle : Mise à jour mission — seulement en statut DRAFT
// Raison : Une mission publiée ne peut plus être modifiée librement (monteurs l'ont déjà vue)

import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateMissionDto } from './create-mission.dto';

// On exclut 'postes' — les postes se gèrent via leurs propres endpoints
export class UpdateMissionDto extends PartialType(OmitType(CreateMissionDto, ['postes'] as const)) {}
