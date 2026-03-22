// [STANDMATCH] Règle : Routes publiques explicites
// Raison : Par défaut tous les endpoints sont protégés — le public est l'exception

import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
