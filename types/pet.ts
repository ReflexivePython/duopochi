import type { Database, PetActionType, PetSpecies } from './database';

export type { PetActionType, PetSpecies };

export type PetRecord = Database['public']['Tables']['pets']['Row'];
export type PetMemberRecord = Database['public']['Tables']['pet_members']['Row'];
export type PetActionRecord = Database['public']['Tables']['pet_actions']['Row'];

export type PetMood = 'radiant' | 'content' | 'sleepy' | 'hungry' | 'sad';

export interface PetStats {
  hunger: number;
  happiness: number;
  energy: number;
}

export interface PartnerPresenceState {
  partnerOnline: boolean;
  partnerName: string | null;
  onlineCount: number;
}
