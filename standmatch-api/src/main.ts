// [STANDMATCH] Règle : Configuration globale de l'application
// Raison : Centraliser la validation, CORS, prefix et documentation dès le démarrage

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  // [STANDMATCH] Règle : rawBody activé pour le webhook Stripe
  // Raison : stripe.webhooks.constructEvent() requiert le body brut non parsé
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('app.port', 3000);
  const apiPrefix = configService.get<string>('app.apiPrefix', 'api/v1');
  const isProduction = configService.get<boolean>('app.isProduction', false);

  // [STANDMATCH] Règle : Préfixe global des routes
  // Raison : Versionning de l'API dès le départ
  app.setGlobalPrefix(apiPrefix);

  // [STANDMATCH] Règle : Validation globale des DTOs
  // Raison : class-validator sur tous les endpoints sans décorateur supplémentaire
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,          // Supprime les champs non déclarés dans le DTO
      forbidNonWhitelisted: true, // Erreur si champ inconnu envoyé
      transform: true,           // Transforme automatiquement les types (string→number)
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // [STANDMATCH] Règle : CORS sécurisé
  // Raison : Autoriser uniquement les origines connues en production
  app.enableCors({
    origin: isProduction
      ? ['https://standmatch.fr', 'https://app.standmatch.fr']
      : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // Documentation Swagger (dev uniquement)
  if (!isProduction) {
    const { DocumentBuilder, SwaggerModule } = await import('@nestjs/swagger');
    const config = new DocumentBuilder()
      .setTitle('StandMatch API')
      .setDescription('API de la marketplace B2B StandMatch — Mise en relation monteurs de stand / entreprises événementielles')
      .setVersion('1.0')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'JWT-auth',
      )
      .addTag('Auth', 'Authentification et gestion des sessions')
      .addTag('Monteurs', 'Profils et recherche de monteurs')
      .addTag('Entreprises', 'Profils entreprises')
      .addTag('Missions', 'Gestion des missions et postes')
      .addTag('Candidatures', 'Candidatures aux postes')
      .addTag('Messagerie', 'Messagerie interne sécurisée')
      .addTag('Factures', 'Facturation StandMatch → Entreprises')
      .addTag('Paiements', 'Versements StandMatch → Monteurs')
      .addTag('Admin', 'Back-office fondateurs')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });

    console.log(`\n📚 Swagger disponible : http://localhost:${port}/docs`);
  }

  await app.listen(port);
  console.log(`\n🚀 StandMatch API démarrée sur : http://localhost:${port}/${apiPrefix}`);
  console.log(`🌍 Environnement : ${configService.get('app.nodeEnv')}`);
}

bootstrap();
