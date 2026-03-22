// [STANDMATCH] Règle : Association compte Stripe Connect au profil monteur — admin uniquement
// Raison : Le monteur doit avoir un compte Stripe Connect (acct_xxxxx) avant tout versement

import { IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SetStripeAccountDto {
  @ApiProperty({
    description: 'Identifiant du compte Stripe Connect du monteur',
    example: 'acct_1234567890AbCdEf',
  })
  @IsString()
  @Matches(/^acct_[a-zA-Z0-9]{16,}$/, {
    message: 'stripeAccountId doit être au format acct_XXXXXXXXXXXXXXXX',
  })
  stripeAccountId: string;
}
