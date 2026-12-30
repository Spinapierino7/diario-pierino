-- Ejecutá este script en Supabase -> SQL Editor -> New query -> Run
-- Crea la tabla privada para sincronizar el estado completo de Diario por usuario.

create table if not exists public.diario_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Activar Row Level Security (solo cada usuario ve y modifica sus propios datos)
alter table public.diario_state enable row level security;

drop policy if exists "diario_select_own" on public.diario_state;
create policy "diario_select_own"
  on public.diario_state for select
  using (auth.uid() = user_id);

drop policy if exists "diario_insert_own" on public.diario_state;
create policy "diario_insert_own"
  on public.diario_state for insert
  with check (auth.uid() = user_id);

drop policy if exists "diario_update_own" on public.diario_state;
create policy "diario_update_own"
  on public.diario_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "diario_delete_own" on public.diario_state;
create policy "diario_delete_own"
  on public.diario_state for delete
  using (auth.uid() = user_id);
