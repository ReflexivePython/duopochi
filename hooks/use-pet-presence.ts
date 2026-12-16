'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { PartnerPresenceState } from '@/types/pet';

interface PresencePayload {
  userId: string;
  displayName: string;
  onlineAt: string;
}

export function usePetPresence(
  petId: string,
  currentUserId: string,
  displayName: string
): PartnerPresenceState {
  const [state, setState] = useState<PartnerPresenceState>({
    partnerOnline: false,
    partnerName: null,
    onlineCount: 1,
  });

  useEffect(() => {
    const supabase = createClient();
    if (!supabase || !petId || !currentUserId) return;

    const channel = supabase.channel(`pet-presence:${petId}`, {
      config: {
        presence: {
          key: currentUserId,
        },
      },
    });

    const syncPresence = () => {
      const presenceMap = channel.presenceState<PresencePayload>();
      const entries = Object.entries(presenceMap);
      const partnerEntry = entries.find(([key]) => key !== currentUserId);
      const partnerPayload = partnerEntry?.[1]?.[0];

      setState({
        partnerOnline: Boolean(partnerEntry),
        partnerName: partnerPayload?.displayName ?? null,
        onlineCount: Math.max(1, entries.length),
      });
    };

    channel
      .on('presence', { event: 'sync' }, syncPresence)
      .on('presence', { event: 'join' }, syncPresence)
      .on('presence', { event: 'leave' }, syncPresence)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            userId: currentUserId,
            displayName,
            onlineAt: new Date().toISOString(),
          });
        }
      });

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [petId, currentUserId, displayName]);

  return state;
}
