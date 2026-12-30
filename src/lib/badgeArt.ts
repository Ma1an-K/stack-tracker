import type { PlayerBadge } from '@/lib/badges';
import { getHeaterImage } from '@/assets/badges/heater';
import { getColdImage } from '@/assets/badges/cold';
import { getStaticBadgeImage } from '@/assets/badges/static_badges';

export function badgeArt({ badge, value }: PlayerBadge): string | null {
  if (badge.id === 'heater' && value) return getHeaterImage(value) ?? null;
  if (badge.id === 'ice_cold' && value) return getColdImage(value) ?? null;
  return getStaticBadgeImage(badge.id) ?? null;
}
