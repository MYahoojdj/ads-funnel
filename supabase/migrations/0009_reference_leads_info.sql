alter table public.reference_links alter column destination drop not null;
alter table public.reference_links add column description text;
alter table public.reference_links add column privacy_url text;
alter table public.reference_links add column cta_platform text;
alter table public.reference_links add column cta_destination text;
alter table public.reference_links add column cta_label text;

alter table public.reference_links drop constraint if exists reference_links_platform_check;
alter table public.reference_links drop constraint if exists reference_links_destination_kind_check;
alter table public.reference_links drop constraint if exists reference_links_check;
alter table public.reference_links add constraint reference_links_cta_platform_check
  check (cta_platform is null or cta_platform in ('whatsapp', 'messenger'));
alter table public.reference_links add constraint reference_links_privacy_url_check
  check (privacy_url is null or privacy_url ~ '^https://');
alter table public.reference_links add constraint reference_links_cta_destination_check
  check (cta_destination is null or (cta_platform = 'whatsapp' and cta_destination ~ '^[1-9][0-9]{7,14}$')
    or (cta_platform = 'messenger' and cta_destination ~ '^https://'));
alter table public.reference_links add constraint reference_links_platform_check
  check (platform in ('whatsapp', 'messenger', 'custom', 'lead_form', 'business_info'));
alter table public.reference_links add constraint reference_links_destination_kind_check
  check (destination_kind in ('number', 'group', 'channel', 'profile', 'custom', 'lead_form', 'business_info'));
alter table public.reference_links add constraint reference_links_platform_destination_check
  check (
    (platform = 'whatsapp' and destination_kind in ('number', 'group', 'channel') and destination is not null)
    or (platform = 'messenger' and destination_kind = 'profile' and destination is not null)
    or (platform = 'custom' and destination_kind = 'custom' and destination is not null)
    or (platform = 'lead_form' and destination_kind = 'lead_form' and destination is null
      and description is not null and privacy_url is not null)
    or (platform = 'business_info' and destination_kind = 'business_info' and destination is null
      and description is not null and cta_platform in ('whatsapp', 'messenger') and cta_destination is not null)
  );

create table public.reference_leads (
  id bigint generated always as identity primary key,
  reference_id uuid not null references public.reference_links(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 160),
  whatsapp_number text not null check (whatsapp_number ~ '^[1-9][0-9]{7,14}$'),
  consent boolean not null check (consent),
  created_at timestamptz not null default now()
);
create index reference_leads_link_created_idx on public.reference_leads(reference_id, created_at desc);
alter table public.reference_leads enable row level security;
revoke all on public.reference_leads from public, anon, authenticated;
revoke all on sequence public.reference_leads_id_seq from public, anon, authenticated;
grant select on public.reference_leads to authenticated;
grant insert on public.reference_leads to service_role;
grant usage, select on sequence public.reference_leads_id_seq to service_role;
create policy reference_leads_admin_read on public.reference_leads for select to authenticated
  using ((select private.is_admin()));

grant update on public.reference_links to authenticated;
