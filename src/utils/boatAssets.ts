/**
 * Lightweight boat asset helpers (zero Three.js dependency).
 * Keeps the main bundle fast so 3D scenes are strictly lazy-loaded on demand.
 */

import type { BoatSpec } from '../engine/types';

export const BOAT_3D_ASSET_VERSION = '5';

const KNOWN_3D_IDS = new Set([
  'kattumaram',
  'dugout_canoe',
  'plank_vallam',
  'masula_boat',
  'coracle',
  'padagu',
  'hodi',
  'chandipur_boat',
]);

export function getBoat3DImageUrl(boat?: BoatSpec | null): string {
  const id = boat?.id;
  if (id && KNOWN_3D_IDS.has(id)) {
    return `/boats/3d/${id}.webp?v=${BOAT_3D_ASSET_VERSION}`;
  }
  return `/boats/3d/hodi.webp?v=${BOAT_3D_ASSET_VERSION}`;
}

export function getLocalizedBoatName(boat: BoatSpec, lang = 'en'): string {
  const localMap = boat.nameLocal as Record<string, string> | undefined;
  return localMap?.[lang] || localMap?.en || boat.name;
}
