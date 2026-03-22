// [STANDMATCH] Règle : Réponse facture — stripePaymentIntentId visible par l'entreprise et l'admin
// Raison : L'entreprise en a besoin pour initier le paiement via le frontend Stripe

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatutFacture } from '../../../common/enums';

export class ResponseFactureDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'SM-2025-0001' })
  numeroFacture: string;

  @ApiProperty()
  missionId: string;

  @ApiProperty()
  entrepriseId: string;

  @ApiProperty()
  montantHT: number;

  @ApiProperty({ example: 20 })
  tva: number;

  @ApiProperty()
  montantTTC: number;

  @ApiProperty({ enum: StatutFacture })
  statut: StatutFacture;

  @ApiProperty()
  dateEmission: string;

  @ApiProperty()
  dateEcheance: string;

  // Visible par l'entreprise et l'admin — requis pour le flow de paiement Stripe
  @ApiPropertyOptional()
  stripePaymentIntentId: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

/**
 * Réponse lors de l'initiation de paiement Stripe
 * Le clientSecret permet au frontend de finaliser le paiement via Stripe.js
 */
export class ResponseClientSecretDto {
  @ApiProperty({ description: 'Stripe PaymentIntent client_secret pour le frontend' })
  clientSecret: string;

  @ApiProperty()
  montantTTC: number;

  @ApiProperty({ example: 'SM-2025-0001' })
  numeroFacture: string;
}
