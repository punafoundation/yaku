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
-- Permiso de uso para quien entró (las reglas de abajo deciden qué fila ve o cambia cada uno)
grant select, update, delete on public.perfiles to authenticated;

-- Datos del miniformulario (los ve solo la administradora). El DNI es un dato
-- personal: se pide con aviso y aceptación (Ley 25.326 de Protección de Datos Personales).
alter table public.perfiles
  add column if not exists apellido      text not null default '',
  add column if not exists documento     text,
  add column if not exists lugar         text,
  add column if not exists pertenece_org boolean,
  add column if not exists organizacion  text,
  add column if not exists acepto_datos  timestamptz,
  add column if not exists completo      boolean not null default false;

-- Cuando alguien se anota, se crea su perfil (sin aprobar)
create or replace function public.nuevo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre, usuario, mail)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'nombre', new.raw_user_meta_data->>'given_name', new.raw_user_meta_data->>'full_name', ''),
          -- con Google no hay usuario: se arma con el mail (antes de la @) y 4 letras del id
          coalesce(lower(new.raw_user_meta_data->>'usuario'),
                   left(regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9._-]', '', 'g'), 24)
                     || '-' || left(replace(new.id::text, '-', ''), 4)),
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

-- La persona completa sus datos (no puede tocar «aprobado» ni «admin»)
create or replace function public.completar_perfil(p_nombre text, p_apellido text, p_documento text,
  p_lugar text, p_pertenece boolean, p_organizacion text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Hace falta entrar'; end if;
  if length(trim(coalesce(p_nombre, ''))) < 2 or length(trim(coalesce(p_apellido, ''))) < 2
     or length(trim(coalesce(p_documento, ''))) < 5 or length(trim(coalesce(p_lugar, ''))) < 2
     or p_pertenece is null or (p_pertenece and length(trim(coalesce(p_organizacion, ''))) < 2) then
    raise exception 'Faltan datos';
  end if;
  update public.perfiles set
    nombre = left(trim(p_nombre), 80), apellido = left(trim(p_apellido), 80),
    documento = left(trim(p_documento), 30), lugar = left(trim(p_lugar), 120),
    pertenece_org = p_pertenece,
    organizacion = case when p_pertenece then left(trim(p_organizacion), 120) else null end,
    acepto_datos = now(), completo = true
  where id = auth.uid();
end $$;
revoke execute on function public.completar_perfil(text, text, text, text, boolean, text) from anon, public;
grant execute on function public.completar_perfil(text, text, text, text, boolean, text) to authenticated;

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
  ok boolean;
  adm boolean;
  claims jsonb := event->'claims';
begin
  select aprobado, admin into ok, adm from public.perfiles where id = (event->>'user_id')::uuid;
  claims := jsonb_set(claims, '{aprobado}', to_jsonb(coalesce(ok, false)));
  claims := jsonb_set(claims, '{admin}', to_jsonb(coalesce(adm, false)));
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
