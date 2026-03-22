// [STANDMATCH] Règle : Sécurité des secrets
// Raison : La config Redis vient exclusivement des variables d'environnement

import { registerAs } from '@nestjs/config';

export default registerAs('redis', () => ({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
}));
