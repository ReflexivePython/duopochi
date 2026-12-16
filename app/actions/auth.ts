'use server';

import { createClient } from '@/lib/supabase/server';

export async function ensureAnonymousSessionAction(): Promise<{
  userId: string | null;
  error?: string;
}> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      userId: null,
      error: 'Configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY primero.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    return { userId: user.id };
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    return {
      userId: null,
      error: error?.message || 'No se pudo iniciar sesión anónima en Supabase.',
    };
  }

  return { userId: data.user.id };
}
