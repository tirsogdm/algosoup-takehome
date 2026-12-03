import type { LatLng } from "./geo";

/**
 * The postcode area at a point, like "E2, Tower Hamlets" (outcode, district), from
 * postcodes.io's nearest-postcode lookup. Falls back to "London".
 */
export async function areaLabel({ lat, lng }: LatLng, signal?: AbortSignal): Promise<string> {
  try {
    const res = await fetch(`https://api.postcodes.io/postcodes?lon=${lng}&lat=${lat}&limit=1&radius=1000`, { signal });
    if (!res.ok) return "London";
    const body = (await res.json()) as { result?: { outcode: string; admin_district: string | null }[] | null };
    const hit = body.result?.[0];
    if (!hit) return "London";
    return hit.admin_district ? `${hit.outcode}, ${hit.admin_district}` : hit.outcode;
  } catch {
    return "London";
  }
}
