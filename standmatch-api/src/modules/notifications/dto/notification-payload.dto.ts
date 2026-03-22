// [STANDMATCH] Règle : Payload notification — structure uniforme pour tous les événements
// Raison : Le client mobile/web désérialise toujours le même format

import { TypeNotification } from '../../../common/enums';

export interface NotificationPayload {
  type: TypeNotification;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any> | null;
  timestamp: string; // ISO 8601 — sérialisable JSON sans perte
}
