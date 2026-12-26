-- =====================================================================
-- YAKU CERRADO · base de datos de cuentas (Supabase)
-- Se pega UNA vez en Supabase → SQL Editor → New query → Run.
-- Qué hace:
--   1. Tabla «perfiles»: nombre, usuario, mail y si la cuenta está aprobada.
--   2. Cada cuenta nueva entra como NO aprobada.
--   3. Solo quien es «admin» (Victoria) ve la lista y aprueba.
--   4. La aprobación viaja dentro del pase de entrada (token): el sitio la revisa
--      en el servidor antes de entregar cualquier archivo.
-- =====================================================================

create table if not exists public.perfiles (
  id          uuid primary key references auth.users on delete cascade,
  nombre      text not null default '',
  usuario     text not null unique check (usuario ~ '^[a-z0-9._-]{3,30}$'),
  mail        text not null,
  aprobado    boolean not null default false,
  admin       boolean not null default false,
  creado      timestamptz not null default now(),
  aprobado_el timestamptz
);
alter table public.perfiles enable row level security;

-- Cuando alguien se anota, se crea su perfil (sin aprobar)
create or replace function public.nuevo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre, usuario, mail)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'nombre', ''),
          lower(coalesce(new.raw_user_meta_data->>'usuario', replace(new.id::text, '-', ''))),
          new.email);
  return new;
end $$;
drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.nuevo_usuario();

-- ¿La persona conectada es admin?
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select admin from public.perfiles where id = auth.uid()), false)
$$;

-- ¿Está libre este nombre de usuario? (para el formulario de alta)
create or replace function public.usuario_libre(u text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.perfiles where usuario = lower(u))
$$;
grant execute on function public.usuario_libre(text) to anon, authenticated;

-- Reglas: cada uno ve su propio perfil; la admin ve y aprueba a todos.
-- Nadie se puede aprobar a sí mismo (no hay regla de cambio para no admins).
drop policy if exists "ver el propio o admin" on public.perfiles;
create policy "ver el propio o admin" on public.perfiles
  for select to authenticated using (id = auth.uid() or public.es_admin());
drop policy if exists "solo admin aprueba" on public.perfiles;
create policy "solo admin aprueba" on public.perfiles
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "solo admin borra" on public.perfiles;
create policy "solo admin borra" on public.perfiles
  for delete to authenticated using (public.es_admin());

-- Pase de entrada: agrega «aprobado» y «admin» al token de cada sesión
create or replace function public.claims_yaku(event jsonb) returns jsonb
language plpgsql stable as $$
declare
  p record;
  claims jsonb := event->'claims';
begin
  select aprobado, admin into p from public.perfiles where id = (event->>'user_id')::uuid;
  claims := jsonb_set(claims, '{aprobado}', to_jsonb(coalesce(p.aprobado, false)));
  claims := jsonb_set(claims, '{admin}', to_jsonb(coalesce(p.admin, false)));
  return jsonb_set(event, '{claims}', claims);
end $$;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.claims_yaku(jsonb) to supabase_auth_admin;
revoke execute on function public.claims_yaku(jsonb) from authenticated, anon, public;
grant select on public.perfiles to supabase_auth_admin;
drop policy if exists "el pase lee perfiles" on public.perfiles;
create policy "el pase lee perfiles" on public.perfiles
  for select to supabase_auth_admin using (true);

-- DESPUÉS de crear tu propia cuenta en la página, corré esto (con tu mail)
-- para ser la admin:
--   update public.perfiles set admin = true, aprobado = true, aprobado_el = now()
--   where mail = 'TU_MAIL_ACÁ';
