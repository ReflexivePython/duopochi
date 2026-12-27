'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { applyActionToStats, calculateDecayedStats } from '@/lib/pet/decay';
import { generateInviteCode, normalizeInviteCode } from '@/lib/pet/invite-code';
import type { PetActionType, PetRecord, PetSpecies } from '@/types/pet';

export interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
}

const VALID_SPECIES: PetSpecies[] = ['mochi', 'kumo', 'pipo', 'michi'];
const VALID_ACTIONS: PetActionType[] = ['feed', 'play', 'sleep', 'pet'];

export async function createPetRoomAction(input: {
  petName: string;
  species: PetSpecies;
  displayName: string;
}): Promise<ActionResult<{ petId: string; inviteCode: string }>> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      error: 'Supabase no está configurado en las variables de entorno.',
    };
  }

  const petName = input.petName.trim().slice(0, 24);
  const displayName = (input.displayName.trim() || 'Cuidador 1').slice(0, 20);
  const species = VALID_SPECIES.includes(input.species) ? input.species : 'mochi';

  if (petName.length < 1) {
    return { ok: false, error: 'Escribe un nombre para tu mascota.' };
  }

  let {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
    if (anonError || !anonData.user) {
      return {
        ok: false,
        error: 'Activa Anonymous Sign-Ins en tu proyecto de Supabase para continuar.',
      };
    }
    if (anonData.session) {
      await supabase.auth.setSession(anonData.session);
    }
    user = anonData.user;
  }

  const inviteCode = generateInviteCode(6);

  const { data: createdRows, error: rpcError } = await supabase.rpc('create_pet_room', {
    p_name: petName,
    p_species: species,
    p_invite_code: inviteCode,
    p_display_name: displayName,
  });

  if (rpcError || !createdRows || createdRows.length === 0) {
    return {
      ok: false,
      error: rpcError?.message || 'No se pudo crear la sala de la mascota.',
    };
  }

  const created = createdRows[0];

  revalidatePath('/');
  revalidatePath('/pet');
  return {
    ok: true,
    data: { petId: created.pet_id, inviteCode: created.invite_code },
  };
}

export async function joinPetRoomAction(input: {
  inviteCode: string;
  displayName: string;
}): Promise<ActionResult<{ petId: string }>> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      error: 'Supabase no está configurado en las variables de entorno.',
    };
  }

  const normalizedCode = normalizeInviteCode(input.inviteCode);
  const displayName = (input.displayName.trim() || 'Cuidador 2').slice(0, 20);

  if (normalizedCode.length < 4) {
    return { ok: false, error: 'Ingresa un código de invitación válido.' };
  }

  let {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
    if (anonError || !anonData.user) {
      return {
        ok: false,
        error: 'Activa Anonymous Sign-Ins en tu proyecto de Supabase para continuar.',
      };
    }
    if (anonData.session) {
      await supabase.auth.setSession(anonData.session);
    }
    user = anonData.user;
  }

  const { data: petId, error } = await supabase.rpc('join_pet_by_code', {
    p_code: normalizedCode,
    p_display_name: displayName,
  });

  if (error || !petId) {
    const msg = error?.message || '';
    if (msg.includes('CODE_NOT_FOUND')) {
      return { ok: false, error: 'No encontramos ninguna mascota con ese código.' };
    }
    if (msg.includes('ROOM_FULL')) {
      return { ok: false, error: 'Esta mascota ya tiene sus 2 cuidadores vinculados.' };
    }
    return { ok: false, error: msg || 'No se pudo unir a la sala.' };
  }

  revalidatePath('/');
  revalidatePath('/pet');
  return { ok: true, data: { petId } };
}

export async function performPetActionAction(input: {
  petId: string;
  actionType: PetActionType;
}): Promise<ActionResult<PetRecord>> {
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase no configurado.' };
  }

  if (!VALID_ACTIONS.includes(input.actionType)) {
    return { ok: false, error: 'Acción no válida.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: 'Sesión expirada. Recarga la página.' };
  }

  const [{ data: member }, { data: currentPet, error: fetchError }] = await Promise.all([
    supabase
      .from('pet_members')
      .select('display_name')
      .eq('pet_id', input.petId)
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('pets')
      .select('*')
      .eq('id', input.petId)
      .single(),
  ]);

  if (!member) {
    return { ok: false, error: 'No perteneces a esta mascota.' };
  }

  if (fetchError || !currentPet) {
    return { ok: false, error: 'No se pudo cargar el estado de la mascota.' };
  }

  const now = new Date();
  const decayed = calculateDecayedStats(
    {
      hunger: currentPet.hunger,
      happiness: currentPet.happiness,
      energy: currentPet.energy,
    },
    currentPet.last_updated_at,
    now
  );

  const nextStats = applyActionToStats(decayed, input.actionType);
  const nowIso = now.toISOString();

  const { data: updatedPet, error: updateError } = await supabase
    .from('pets')
    .update({
      hunger: nextStats.hunger,
      happiness: nextStats.happiness,
      energy: nextStats.energy,
      last_updated_at: nowIso,
    })
    .eq('id', input.petId)
    .select('*')
    .single();

  if (updateError || !updatedPet) {
    return { ok: false, error: updateError?.message || 'Error al guardar la acción.' };
  }

  await supabase.from('pet_actions').insert({
    pet_id: input.petId,
    actor_id: user.id,
    actor_name: member.display_name,
    action_type: input.actionType,
  });

  return { ok: true, data: updatedPet };
}
