import { z } from 'zod';

/** Caja geográfica del área de servicio Coro – La Vela (context/system_context.md §3.1). */
export const SERVICE_AREA = Object.freeze({
  minLat: 11.35,
  maxLat: 11.5,
  minLng: -69.75,
  maxLng: -69.52,
});

export const PARISHES = Object.freeze([
  'SANTA_ANA',
  'SAN_ANTONIO',
  'SAN_GABRIEL',
  'GUZMAN_GUILLERMO',
  'LA_VELA_DE_CORO',
]);

export const isInsideServiceArea = (lat, lng) =>
  lat >= SERVICE_AREA.minLat && lat <= SERVICE_AREA.maxLat && lng >= SERVICE_AREA.minLng && lng <= SERVICE_AREA.maxLng;

const OUTSIDE_MSG = 'La ubicación está fuera del área de servicio (Coro – La Vela).';

/** Latitud/longitud sueltas (query string). */
export const LatLngSchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
  })
  .refine((p) => isInsideServiceArea(p.lat, p.lng), { message: OUTSIDE_MSG, path: ['lat'] });

/** Punto GeoJSON estricto: coordinates = [lng, lat]. */
export const GeoPointSchema = z
  .object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
  })
  .refine((p) => isInsideServiceArea(p.coordinates[1], p.coordinates[0]), {
    message: OUTSIDE_MSG,
    path: ['coordinates'],
  });

export const toPoint = (lat, lng) => ({ type: 'Point', coordinates: [lng, lat] });

/** Redondea a ~100 m (3 decimales) para proteger la privacidad de los reportes. */
export const roundForPrivacy = (value) => Math.round(value * 1000) / 1000;

/** Distancia en metros entre dos puntos (fórmula de haversine). */
export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Asigna parroquia aproximada por cercanía al centroide de referencia (para reportes). */
const PARISH_CENTROIDS = [
  { parish: 'SANTA_ANA', lat: 11.408, lng: -69.676 },
  { parish: 'SAN_ANTONIO', lat: 11.398, lng: -69.664 },
  { parish: 'SAN_GABRIEL', lat: 11.42, lng: -69.69 },
  { parish: 'GUZMAN_GUILLERMO', lat: 11.39, lng: -69.69 },
  { parish: 'LA_VELA_DE_CORO', lat: 11.458, lng: -69.568 },
];

export function nearestParish(lat, lng) {
  let best = PARISH_CENTROIDS[0];
  let bestD = Infinity;
  for (const c of PARISH_CENTROIDS) {
    const d = haversineMeters(lat, lng, c.lat, c.lng);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best.parish;
}
