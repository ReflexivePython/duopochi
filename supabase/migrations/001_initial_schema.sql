-- DuoPochi: Esquema completo con permisos explícitos, RLS, Realtime y RPC atómicas

create extension if not exists "pgcrypto";

create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 24),
  species text not null default 'mochi' check (species in ('mochi', 'kumo', 'pipo', 'michi')),
  invite_code text not null unique,
  hunger integer not null default 85 check (hunger between 0 and 100),
  happiness integer not null default 85 check (happiness between 0 and 100),
  energy integer not null default 85 check (energy between 0 and 100),
  last_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.pet_members (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Pareja' check (char_length(trim(display_name)) between 1 and 20),
  joined_at timestamptz not null default now(),
  unique (user_id),
  unique (pet_id, user_id)
);

create table if not exists public.pet_actions (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  actor_name text not null default 'Alguien',
  action_type text not null check (action_type in ('feed', 'play', 'sleep', 'pet')),
  created_at timestamptz not null default now()
);

create index if not exists idx_pet_members_pet_id on public.pet_members(pet_id);
create index if not exists idx_pet_actions_pet_created on public.pet_actions(pet_id, created_at desc);

-- Permisos explícitos de tabla para el rol authenticated (evita "permission denied for table pets")
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.pets to authenticated;
grant select, insert on table public.pet_members to authenticated;
grant select, insert on table public.pet_actions to authenticated;

alter table public.pets enable row level security;
alter table public.pet_members enable row level security;
alter table public.pet_actions enable row level security;

-- Helper para verificar membresía sin recursión RLS
create or replace function public.is_pet_member(target_pet_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.pet_members
    where pet_id = target_pet_id
      and user_id = auth.uid()
  );
$$;

-- Limpiar políticas previas si el script se vuelve a ejecutar
drop policy if exists "Members can read their pet" on public.pets;
drop policy if exists "Authenticated users can create a pet" on public.pets;
drop policy if exists "Members can update their pet" on public.pets;
drop policy if exists "Members can read room roster" on public.pet_members;
drop policy if exists "Users can insert own membership" on public.pet_members;
drop policy if exists "Members can read pet actions" on public.pet_actions;
drop policy if exists "Members can insert pet actions" on public.pet_actions;

-- Políticas RLS para pets
create policy "Members can read their pet"
  on public.pets for select
  to authenticated
  using (public.is_pet_member(id));

create policy "Authenticated users can create a pet"
  on public.pets for insert
  to authenticated
  with check (true);

create policy "Members can update their pet"
  on public.pets for update
  to authenticated
  using (public.is_pet_member(id))
  with check (public.is_pet_member(id));

-- Políticas RLS para pet_members
create policy "Members can read room roster"
  on public.pet_members for select
  to authenticated
  using (public.is_pet_member(pet_id) or user_id = auth.uid());

create policy "Users can insert own membership"
  on public.pet_members for insert
  to authenticated
  with check (user_id = auth.uid());

-- Políticas RLS para pet_actions
create policy "Members can read pet actions"
  on public.pet_actions for select
  to authenticated
  using (public.is_pet_member(pet_id));

create policy "Members can insert pet actions"
  on public.pet_actions for insert
  to authenticated
  with check (public.is_pet_member(pet_id) and actor_id = auth.uid());

-- RPC atómica para crear mascota + membresía inicial (evita fallo de .insert().select() con RLS)
create or replace function public.create_pet_room(
  p_name text,
  p_species text,
  p_invite_code text,
  p_display_name text default 'Cuidador 1'
)
returns table (pet_id uuid, invite_code text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing_pet_id uuid;
  v_existing_code text;
  v_pet_id uuid;
  v_clean_name text := left(coalesce(nullif(trim(p_name), ''), 'Mochi'), 24);
  v_clean_species text := case when p_species in ('mochi', 'kumo', 'pipo') then p_species else 'mochi' end;
  v_clean_code text := upper(trim(p_invite_code));
  v_clean_display text := left(coalesce(nullif(trim(p_display_name), ''), 'Cuidador 1'), 20);
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select pm.pet_id, p.invite_code
  into v_existing_pet_id, v_existing_code
  from public.pet_members pm
  join public.pets p on p.id = pm.pet_id
  where pm.user_id = v_user_id
  limit 1;

  if v_existing_pet_id is not null then
    return query select v_existing_pet_id, v_existing_code;
    return;
  end if;

  insert into public.pets (name, species, invite_code, hunger, happiness, energy, last_updated_at)
  values (v_clean_name, v_clean_species, v_clean_code, 85, 85, 85, now())
  returning id into v_pet_id;

  insert into public.pet_members (pet_id, user_id, display_name)
  values (v_pet_id, v_user_id, v_clean_display);

  insert into public.pet_actions (pet_id, actor_id, actor_name, action_type)
  values (v_pet_id, v_user_id, v_clean_display, 'pet');

  return query select v_pet_id, v_clean_code;
end;
$$;

-- RPC atómica para unirse con código validando < 2 miembros
create or replace function public.join_pet_by_code(
  p_code text,
  p_display_name text default 'Pareja'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_pet_id uuid;
  v_member_count integer;
  v_clean_name text := coalesce(nullif(trim(p_display_name), ''), 'Pareja');
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select pet_id into v_pet_id
  from public.pet_members
  where user_id = v_user_id
  limit 1;

  if v_pet_id is not null then
    return v_pet_id;
  end if;

  select id into v_pet_id
  from public.pets
  where invite_code = upper(trim(p_code))
  for update;

  if v_pet_id is null then
    raise exception 'CODE_NOT_FOUND';
  end if;

  select count(*) into v_member_count
  from public.pet_members
  where pet_id = v_pet_id;

  if v_member_count >= 2 then
    raise exception 'ROOM_FULL';
  end if;

  insert into public.pet_members (pet_id, user_id, display_name)
  values (v_pet_id, v_user_id, left(v_clean_name, 20));

  return v_pet_id;
end;
$$;

grant execute on function public.is_pet_member(uuid) to authenticated;
grant execute on function public.create_pet_room(text, text, text, text) to authenticated;
grant execute on function public.join_pet_by_code(text, text) to authenticated;

-- Habilitar Realtime para cambios en vivo (idempotente)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pets'
  ) then
    alter publication supabase_realtime add table public.pets;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pet_actions'
  ) then
    alter publication supabase_realtime add table public.pet_actions;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pet_members'
  ) then
    alter publication supabase_realtime add table public.pet_members;
  end if;
end $$;
