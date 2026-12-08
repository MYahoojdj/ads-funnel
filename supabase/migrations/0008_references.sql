create table public.reference_links (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  platform text not null check (platform in ('whatsapp', 'messenger', 'custom')),
  destination_kind text not null check (destination_kind in ('number', 'group', 'channel', 'profile', 'custom')),
  destination text not null check (char_length(destination) between 1 and 2048),
  icon_count integer not null default 12 check (icon_count between 1 and 100),
  status text not null default 'draft' check (status in ('draft', 'live', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((platform = 'whatsapp' and destination_kind in ('number', 'group', 'channel')) or
    (platform = 'messenger' and destination_kind = 'profile') or
    (platform = 'custom' and destination_kind = 'custom'))
);

create table public.reference_events (
  id bigint generated always as identity primary key,
  reference_id uuid not null references public.reference_links(id) on delete cascade,
  type text not null check (type in ('view', 'click')),
  created_at timestamptz not null default now()
);
create index reference_events_link_created_idx on public.reference_events(reference_id, created_at);

alter table public.reference_links enable row level security;
alter table public.reference_events enable row level security;
revoke all on public.reference_links, public.reference_events from public, anon, authenticated;
revoke all on sequence public.reference_events_id_seq from public, anon, authenticated;
grant select on public.reference_links to anon;
grant select, insert, update, delete on public.reference_links to authenticated;
grant select on public.reference_links to service_role;
grant select on public.reference_events to authenticated;
grant select, insert on public.reference_events to service_role;
grant usage, select on sequence public.reference_events_id_seq to service_role;

create policy reference_links_anon_live on public.reference_links for select to anon using (status = 'live');
create policy reference_links_admin_manage on public.reference_links for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy reference_events_admin_read on public.reference_events for select to authenticated
  using ((select private.is_admin()));

create function private.set_reference_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger set_reference_updated_at before update on public.reference_links
for each row execute function private.set_reference_updated_at();
