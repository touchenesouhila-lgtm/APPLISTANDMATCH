// [STANDMATCH] Règle : Recherche géographique par rayon
// Raison : Formule Haversine pour calculer la distance entre deux points GPS

const EARTH_RADIUS_KM = 6371;

export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Génère la clause SQL Haversine pour QueryBuilder TypeORM
 * Utilisé dans le moteur de recherche de monteurs
 */
export function haversineSQL(
  latColumn: string,
  lonColumn: string,
  lat: number,
  lon: number,
): string {
  return `(
    6371 * acos(
      cos(radians(${lat}))
      * cos(radians(${latColumn}))
      * cos(radians(${lonColumn}) - radians(${lon}))
      + sin(radians(${lat}))
      * sin(radians(${latColumn}))
    )
  )`;
}
