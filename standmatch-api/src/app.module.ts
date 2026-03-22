// [STANDMATCH] Règle : Module racine
// Raison : Point d'entrée unique — importe tous les modules métier dans l'ordre défini par CLAUDE.md

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD, APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

// Configurations
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import redisConfig from './config/redis.config';
import stripeConfig from './config/stripe.config';

// Infrastructure commune
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';
import { StorageModule } from './common/storage/storage.module';

// Modules métier — Phase 1
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { MonteursModule } from './modules/monteurs/monteurs.module';
import { CertificationsModule } from './modules/certifications/certifications.module';
import { DisponibilitesModule } from './modules/disponibilites/disponibilites.module';
import { EntreprisesModule } from './modules/entreprises/entreprises.module';
import { MissionsModule } from './modules/missions/missions.module';
import { CandidaturesModule } from './modules/candidatures/candidatures.module';
import { MessagerieModule } from './modules/messagerie/messagerie.module';
import { FacturesModule } from './modules/factures/factures.module';
import { PaiementsModule } from './modules/paiements/paiements.module';
import { NotationsModule } from './modules/notations/notations.module';
import { AdminModule } from './modules/admin/admin.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from './modules/auth/guards/roles.guard';

@Module({
  imports: [
    // [STANDMATCH] Règle : Configuration globale chargée en premier
    // Raison : Tous les autres modules dépendent des variables d'environnement
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [appConfig, databaseConfig, jwtConfig, redisConfig, stripeConfig],
      cache: true,
    }),

    // [STANDMATCH] Règle : TypeORM avec autoLoadEntities
    // Raison : Chaque module enregistre ses propres entités via forFeature()
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('database.host'),
        port: config.get<number>('database.port'),
        username: config.get<string>('database.username'),
        password: config.get<string>('database.password'),
        database: config.get<string>('database.database'),
        synchronize: config.get<boolean>('database.synchronize'),
        logging: config.get<boolean>('database.logging'),
        autoLoadEntities: true,
        extra: config.get('database.extra'),
      }),
    }),

    // ─── Infrastructure commune ───────────────────────────────────
    StorageModule,  // Supabase Storage — global

    // ─── Phase 1 — Fondations ────────────────────────────────────
    UsersModule,          // Étape 3 (créé ici car requis par auth)
    AuthModule,           // Étape 2
    MonteursModule,       // Étape 4
    CertificationsModule,  // Étape 5
    DisponibilitesModule,  // Étape 6

    // ─── Phase 2 — Cœur métier ───────────────────────────────────
    EntreprisesModule,    // Étape 8
    MissionsModule,       // Étape 9
    CandidaturesModule,   // Étape 10
    MessagerieModule,     // Étape 11

    // ─── Phase 3 — Monétisation ──────────────────────────────────
    FacturesModule,       // Étape 12
    PaiementsModule,      // Étape 13
    NotationsModule,      // Étape 14

    // ─── Phase 4 — Back-office ───────────────────────────────────
    AdminModule,          // Étape 15
    NotificationsModule,  // Étape 16 — @Global : NotificationsService injectable partout
  ],
  controllers: [],
  providers: [
    // [STANDMATCH] Règle : Guards globaux — JWT + Rôles sur toute l'API
    // Raison : Sécurité par défaut — routes publiques utilisent @Public()
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },

    // Filtre d'erreurs et intercepteur de réponse globaux
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseTransformInterceptor },
  ],
})
export class AppModule {}
