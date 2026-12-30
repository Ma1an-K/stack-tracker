import { useLayoutEffect } from 'react';
import { holdBoot } from '@/lib/boot';

/** Keeps the loading screen (#boot in index.html) up for as long as this is mounted. */
export function SplashScreen() {
  useLayoutEffect(() => holdBoot(), []);
  return <div className="min-h-[100lvh] bg-background" role="status" aria-label="Loading" />;
}
