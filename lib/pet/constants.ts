import type { PetActionType, PetSpecies } from '@/types/pet';

export const MAX_STAT = 100;
export const MIN_STAT = 0;
export const MAX_ROOM_MEMBERS = 2;

/**
 * Tasas de decaimiento por minuto transcurrido desde `last_updated_at`.
 */
export const DECAY_PER_MINUTE = {
  hunger: 0.14,    // ~8.4 pts / hora
  happiness: 0.10, // ~6.0 pts / hora
  energy: 0.08,    // ~4.8 pts / hora
} as const;

export const ACTION_DELTAS: Record<
  PetActionType,
  { hunger: number; happiness: number; energy: number; label: string; feedText: string }
> = {
  feed: {
    hunger: 26,
    happiness: 6,
    energy: 4,
    label: 'Alimentar',
    feedText: 'le dio de comer',
  },
  play: {
    hunger: -7,
    happiness: 24,
    energy: -12,
    label: 'Jugar',
    feedText: 'jugó con la pelota',
  },
  sleep: {
    hunger: -4,
    happiness: 6,
    energy: 30,
    label: 'Descansar',
    feedText: 'la acostó a dormir',
  },
  pet: {
    hunger: 0,
    happiness: 14,
    energy: 2,
    label: 'Mimar',
    feedText: 'le dio un cariño',
  },
};

export const SPECIES_OPTIONS: Array<{
  id: PetSpecies;
  name: string;
  tagline: string;
  accentHex: string;
}> = [
  {
    id: 'mochi',
    name: 'Mochi',
    tagline: 'Conejito',
    accentHex: '#F26B5B',
  },
  {
    id: 'kumo',
    name: 'Kumo',
    tagline: 'Zorrito',
    accentHex: '#EE7836',
  },
  {
    id: 'pipo',
    name: 'Pipo',
    tagline: 'Búho',
    accentHex: '#5C7DA8',
  },
  {
    id: 'michi',
    name: 'Michi',
    tagline: 'Gatito',
    accentHex: '#9C7863',
  },
];
