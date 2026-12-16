'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { PetActionRecord, PetActionType, PetRecord } from '@/types/pet';

interface UsePetRealtimeOptions {
  initialPet: PetRecord;
  initialActions: PetActionRecord[];
  initialMemberCount: number;
  onRemoteAction?: (actionType: PetActionType, actorId: string) => void;
}

export function usePetRealtime({
  initialPet,
  initialActions,
  initialMemberCount,
  onRemoteAction,
}: UsePetRealtimeOptions) {
  const [pet, setPet] = useState<PetRecord>(initialPet);
  const [actions, setActions] = useState<PetActionRecord[]>(initialActions);
  const [memberCount, setMemberCount] = useState<number>(initialMemberCount);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`pet-sync:${initialPet.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'pets',
          filter: `id=eq.${initialPet.id}`,
        },
        (payload) => {
          const updated = payload.new as PetRecord;
          setPet(updated);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'pet_actions',
          filter: `pet_id=eq.${initialPet.id}`,
        },
        (payload) => {
          const inserted = payload.new as PetActionRecord;
          setActions((prev) => {
            if (prev.some((item) => item.id === inserted.id)) {
              return prev;
            }
            return [inserted, ...prev].slice(0, 15);
          });
          onRemoteAction?.(inserted.action_type, inserted.actor_id);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'pet_members',
          filter: `pet_id=eq.${initialPet.id}`,
        },
        () => {
          setMemberCount((prev) => Math.max(prev, 2));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [initialPet.id, onRemoteAction]);

  return { pet, setPet, actions, setActions, memberCount };
}
