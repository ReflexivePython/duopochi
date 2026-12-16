import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { OnboardingShell } from '@/components/onboarding/onboarding-shell';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabaseConfigured = isSupabaseConfigured();

  if (supabaseConfigured) {
    const supabase = await createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: member } = await supabase
          .from('pet_members')
          .select('pet_id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (member?.pet_id) {
          redirect('/pet');
        }
      }
    }
  }

  return <OnboardingShell supabaseConfigured={supabaseConfigured} />;
}
