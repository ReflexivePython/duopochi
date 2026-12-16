import { ACTION_DELTAS, DECAY_PER_MINUTE, MAX_STAT, MIN_STAT } from './constants';
import type { PetActionType, PetMood, PetStats } from '@/types/pet';

export function clampStat(value: number): number {
  return Math.max(MIN_STAT, Math.min(MAX_STAT, Math.round(value)));
}

export function calculateDecayedStats(
  baseStats: PetStats,
  lastUpdatedAt: string | Date,
  now: Date = new Date()
): PetStats {
  const updatedTime =
    typeof lastUpdatedAt === 'string' ? new Date(lastUpdatedAt).getTime() : lastUpdatedAt.getTime();
  const elapsedMinutes = Math.max(0, (now.getTime() - updatedTime) / 60000);

  return {
    hunger: clampStat(baseStats.hunger - elapsedMinutes * DECAY_PER_MINUTE.hunger),
    happiness: clampStat(baseStats.happiness - elapsedMinutes * DECAY_PER_MINUTE.happiness),
    energy: clampStat(baseStats.energy - elapsedMinutes * DECAY_PER_MINUTE.energy),
  };
}

export function applyActionToStats(
  currentDecayedStats: PetStats,
  actionType: PetActionType
): PetStats {
  const delta = ACTION_DELTAS[actionType];
  return {
    hunger: clampStat(currentDecayedStats.hunger + delta.hunger),
    happiness: clampStat(currentDecayedStats.happiness + delta.happiness),
    energy: clampStat(currentDecayedStats.energy + delta.energy),
  };
}

export function derivePetMood(stats: PetStats): PetMood {
  if (stats.energy <= 22) return 'sleepy';
  if (stats.hunger <= 25) return 'hungry';
  if (stats.happiness <= 30) return 'sad';
  if (stats.hunger >= 75 && stats.happiness >= 75 && stats.energy >= 65) return 'radiant';
  return 'content';
}

export const MOOD_LABELS: Record<PetMood, { label: string; hint: string }> = {
  radiant: { label: 'Radiante', hint: 'Está feliz y llena de energía' },
  content: { label: 'Tranquila', hint: 'Disfrutando de su compañía' },
  sleepy: { label: 'Con sueño', hint: 'Necesita una siesta en su cojín' },
  hungry: { label: 'Hambrienta', hint: 'Tiene hambre y mira su platito' },
  sad: { label: 'Nostálgica', hint: 'Quiere jugar o recibir mimos' },
};
