// [STANDMATCH] Règle : Réponse paiement — stripeTransferId visible admin uniquement
// Raison : Informations financières internes — le monteur voit son montant net, pas les détails Stripe

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatutPaiement } from '../../../common/enums';

/**
 * Vue MONTEUR — montants nets et statut seulement
 */
export class ResponsePaiementDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  missionId: string;

  @ApiProperty()
  monteurId: string;

  @ApiProperty()
  montantBrut: number;

  @ApiProperty()
  commission: number;

  @ApiProperty()
  montantNet: number;

  @ApiProperty({ enum: StatutPaiement })
  statut: StatutPaiement;

  @ApiPropertyOptional()
  datePaiement: Date | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

/**
 * Vue ADMIN — inclut stripeTransferId pour réconciliation Stripe
 */
export class ResponsePaiementAdminDto extends ResponsePaiementDto {
  // [STANDMATCH] Règle : stripeTransferId visible admin uniquement
  // Raison : Donnée interne de réconciliation — pas pertinente pour le monteur
  @ApiPropertyOptional()
  stripeTransferId: string | null;
}
