'use client';

import { useEffect, useState } from 'react';
import { calculateDecayedStats, derivePetMood } from '@/lib/pet/decay';
import type { PetMood, PetStats } from '@/types/pet';

export function usePetDecay(
  baseStats: PetStats,
  lastUpdatedAt: string,
  intervalMs = 30000
): { stats: PetStats; mood: PetMood } {
  const [nowMs, setNowMs] = useState<number>(() => new Date(lastUpdatedAt).getTime());

  useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setNowMs(Date.now());
    }, 0);

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);

    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(timer);
    };
  }, [lastUpdatedAt, intervalMs]);

  const stats = calculateDecayedStats(baseStats, lastUpdatedAt, new Date(nowMs));

  return {
    stats,
    mood: derivePetMood(stats),
  };
}
