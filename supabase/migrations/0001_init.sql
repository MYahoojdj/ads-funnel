create table public.funnels (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  platform text not null check (platform in ('facebook', 'tiktok', 'other')),
  status text not null default 'draft' check (status in ('draft', 'live', 'paused')),
  language text not null default 'en' check (language in ('en', 'ur')),
  theme jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.funnel_steps (
  id uuid primary key default gen_random_uuid(),
  funnel_id uuid not null references public.funnels (id) on delete cascade,
  position integer not null check (position > 0),
  title text not null,
  body text not null,
  audio_url text,
  video_url text,
  link_url text,
  link_label text,
  button_label text not null,
  is_last boolean not null default false,
  unique (funnel_id, position)
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  funnel_id uuid not null references public.funnels (id) on delete cascade,
  label text not null,
  whatsapp_number text not null check (whatsapp_number ~ '^[1-9][0-9]{1,14}$'),
  active boolean not null default true,
  weight integer not null default 1 check (weight > 0),
  created_at timestamptz not null default now()
);

create table public.events (
  id bigint generated always as identity primary key,
  funnel_id uuid not null references public.funnels (id) on delete cascade,
  step_position integer,
  session_id text not null,
  type text not null check (type in ('view', 'click', 'whatsapp_click')),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  referrer text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index contacts_funnel_id_idx on public.contacts (funnel_id);
create index events_funnel_created_at_idx on public.events (funnel_id, created_at);
create index events_funnel_type_idx on public.events (funnel_id, type);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'viewer' check (role in ('admin', 'viewer'))
);

create schema if not exists private;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

create function private.set_funnel_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_funnel_updated_at
before update on public.funnels
for each row execute function private.set_funnel_updated_at();

alter table public.funnels enable row level security;
alter table public.funnel_steps enable row level security;
alter table public.contacts enable row level security;
alter table public.events enable row level security;
alter table public.profiles enable row level security;

-- Supabase projects can have different default grants for new tables.
revoke all on table public.funnels, public.funnel_steps, public.contacts,
  public.events, public.profiles from public, anon, authenticated;
revoke all on sequence public.events_id_seq from public, anon, authenticated;

grant select on public.funnels, public.funnel_steps to anon;
grant insert on public.events to anon;

grant select, insert, update, delete on public.funnels, public.funnel_steps,
  public.contacts to authenticated;
grant select on public.events, public.profiles to authenticated;

grant select on public.funnels, public.contacts to service_role;
grant insert on public.events to service_role;

create policy funnels_anon_select_live on public.funnels
for select to anon
using (status = 'live');

create policy funnel_steps_anon_select_live on public.funnel_steps
for select to anon
using (exists (
  select 1 from public.funnels
  where funnels.id = funnel_steps.funnel_id and funnels.status = 'live'
));

create policy events_anon_insert_live on public.events
for insert to anon
with check (exists (
  select 1 from public.funnels
  where funnels.id = events.funnel_id and funnels.status = 'live'
));

create policy funnels_admin_manage on public.funnels
for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy funnel_steps_admin_manage on public.funnel_steps
for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy contacts_admin_manage on public.contacts
for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy events_admin_select on public.events
for select to authenticated
using ((select private.is_admin()));

create policy profiles_admin_select_own on public.profiles
for select to authenticated
using (id = (select auth.uid()) and (select private.is_admin()));
