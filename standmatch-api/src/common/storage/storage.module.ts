// [STANDMATCH] Règle : Module storage global
// Raison : StorageService réutilisé par certifications et toute future entité avec upload

import { Module, Global } from '@nestjs/common';
import { StorageService } from './storage.service';

@Global() // Disponible partout sans import explicite
@Module({
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
