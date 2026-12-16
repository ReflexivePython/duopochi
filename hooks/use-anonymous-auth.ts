'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useAnonymousAuth() {
  const [userId, setUserId] = useState<string | null>(null);
  const [isReady, setIsReady] = useState<boolean>(() => !createClient());

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    if (!supabase) {
      return;
    }

    async function ensureUser() {
      if (!supabase) return;
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        if (active) {
          setUserId(session.user.id);
          setIsReady(true);
        }
        return;
      }

      const { data } = await supabase.auth.signInAnonymously();
      if (active) {
        setUserId(data.user?.id ?? null);
        setIsReady(true);
      }
    }

    ensureUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUserId(session?.user?.id ?? null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return { userId, isReady };
}
