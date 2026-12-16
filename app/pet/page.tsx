import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PetShell } from '@/components/pet/pet-shell';

export const dynamic = 'force-dynamic';

export default async function PetPage() {
  const supabase = await createClient();
  if (!supabase) {
    redirect('/');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/');
  }

  const { data: membership } = await supabase
    .from('pet_members')
    .select('pet_id, display_name')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!membership) {
    redirect('/');
  }

  const [petRes, membersRes, actionsRes] = await Promise.all([
    supabase.from('pets').select('*').eq('id', membership.pet_id).single(),
    supabase
      .from('pet_members')
      .select('id', { count: 'exact', head: true })
      .eq('pet_id', membership.pet_id),
    supabase
      .from('pet_actions')
      .select('*')
      .eq('pet_id', membership.pet_id)
      .order('created_at', { ascending: false })
      .limit(15),
  ]);

  if (petRes.error || !petRes.data) {
    redirect('/');
  }

  return (
    <PetShell
      initialPet={petRes.data}
      initialActions={actionsRes.data ?? []}
      currentUserId={user.id}
      currentDisplayName={membership.display_name}
      memberCount={membersRes.count ?? 1}
    />
  );
}
