// [STANDMATCH] Règle : Guard login uniquement
// Raison : Déclenche la LocalStrategy (email + password) sur POST /auth/login

import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
