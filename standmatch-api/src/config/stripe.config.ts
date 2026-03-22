// [STANDMATCH] Règle : Sécurité des secrets
// Raison : Les clés Stripe viennent exclusivement des variables d'environnement

import { registerAs } from '@nestjs/config';

export default registerAs('stripe', () => ({
  secretKey: process.env.STRIPE_SECRET_KEY,
  publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  // [STANDMATCH] Règle : Commission fixée dans l'env
  // Raison : Permet d'ajuster la commission sans déploiement de code
  commissionRate: parseFloat(process.env.STRIPE_COMMISSION_RATE || '0.12'),
}));
