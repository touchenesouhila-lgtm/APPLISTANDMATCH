// [STANDMATCH] Règle : Sécurité des secrets
// Raison : Les credentials DB viennent exclusivement des variables d'environnement

import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export default registerAs(
  'database',
  (): TypeOrmModuleOptions => ({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    // [STANDMATCH] Règle : synchronize uniquement en dev
    // Raison : synchronize:true en prod peut supprimer des données
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',

    // Auto-chargement de toutes les entités du projet
    autoLoadEntities: true,

    // Options de connexion PostgreSQL
    extra: {
      max: 20, // Pool de connexions max
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    },
  }),
);
