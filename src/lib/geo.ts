export type LatLng = { lat: number; lng: number };

/** Redchurch St, E2: where Explore opens. */
export const DEFAULT_CENTRE: LatLng = { lat: 51.5245, lng: -0.0735 };

/** Straight-line distance in km. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** "4 min walk" under 1 km (straight line at 5 km/h), "3.6 km" otherwise. */
export function distanceLabel(km: number): string {
  if (km < 1) return `${Math.max(1, Math.round((km / 5) * 60))} min walk`;
  return `${km.toFixed(1)} km`;
}
