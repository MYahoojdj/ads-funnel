alter table public.events add column if not exists utm_term text;
alter table public.funnel_steps add column if not exists image_url text, add column if not exists image_alt text;

create table if not exists public.funnel_link_presets (
  id uuid primary key default gen_random_uuid(),
  funnel_id uuid not null references public.funnels(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  base_url text not null check (char_length(base_url) between 1 and 2048),
  campaign jsonb not null default '{}' check (jsonb_typeof(campaign) = 'object'),
  created_at timestamptz not null default now(),
  unique (funnel_id, name)
);
alter table public.funnel_link_presets enable row level security;
revoke all on public.funnel_link_presets from anon;
grant select, insert, update, delete on public.funnel_link_presets to authenticated;
drop policy if exists link_presets_admin on public.funnel_link_presets;
create policy link_presets_admin on public.funnel_link_presets for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create or replace function public.reorder_funnel_steps(p_funnel uuid, p_previous uuid[], p_order uuid[])
returns text language plpgsql set search_path = '' as $$
declare
  target public.funnels;
  current_order uuid[];
begin
  target := private.editable_funnel(p_funnel);
  current_order := private.step_order(p_funnel);
  if current_order is distinct from p_previous then
    raise sqlstate 'PT409' using message = 'Steps changed. Reload the current order and try again.';
  end if;
  if p_order is null or cardinality(p_order) <> cardinality(current_order)
    or not (p_order @> current_order and p_order <@ current_order) then
    raise sqlstate 'PT422' using message = 'The new order must include every current step exactly once.';
  end if;
  perform private.apply_step_order(p_order);
  return target.slug;
end;
$$;

create or replace function public.duplicate_funnel_step(p_funnel uuid, p_step uuid)
returns text language plpgsql set search_path = '' as $$
declare
  target public.funnels;
  source public.funnel_steps;
  copy_id uuid;
  ids uuid[];
  source_position integer;
begin
  target := private.editable_funnel(p_funnel);
  select * into source from public.funnel_steps where id = p_step and funnel_id = p_funnel;
  if not found then raise sqlstate 'PT404' using message = 'Step not found.'; end if;
  ids := private.step_order(p_funnel);
  source_position := array_position(ids, source.id);
  insert into public.funnel_steps (funnel_id, position, title, body, audio_url, video_url, image_url, image_alt, link_url, link_label, button_label)
  values (p_funnel, cardinality(ids) + 1, left(source.title, 193) || ' (copy)', source.body, source.audio_url,
    source.video_url, source.image_url, source.image_alt, source.link_url, source.link_label, source.button_label)
  returning id into copy_id;
  perform private.apply_step_order(ids[1:source_position] || array[copy_id] || ids[source_position+1:cardinality(ids)]);
  return target.slug;
end;
$$;

revoke execute on function public.reorder_funnel_steps(uuid,uuid[],uuid[]), public.duplicate_funnel_step(uuid,uuid) from public, anon;
grant execute on function public.reorder_funnel_steps(uuid,uuid[],uuid[]), public.duplicate_funnel_step(uuid,uuid) to authenticated;

create or replace function public.save_funnel_step_image(p_funnel uuid, p_step uuid, p_url text, p_alt text)
returns text language plpgsql set search_path = '' as $$
declare target public.funnels;
begin
  target := private.editable_funnel(p_funnel);
  if (p_url <> '' and (char_length(p_url) > 2048 or p_url !~ '^https://')) or char_length(p_alt) > 250 then
    raise sqlstate 'PT422' using message = 'Enter a valid HTTPS image URL and alternative text.';
  end if;
  update public.funnel_steps
  set image_url = nullif(p_url, ''), image_alt = case when p_url <> '' then nullif(p_alt, '') end
  where id = p_step and funnel_id = p_funnel;
  if not found then raise sqlstate 'PT404' using message = 'Step not found.'; end if;
  return target.slug;
end;
$$;
revoke execute on function public.save_funnel_step_image(uuid,uuid,text,text) from public, anon;
grant execute on function public.save_funnel_step_image(uuid,uuid,text,text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('funnel-images', 'funnel-images', true, 716800, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;
drop policy if exists funnel_images_admin_upload on storage.objects;
create policy funnel_logos_admin_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'funnel-images' and (select private.is_admin()));

create or replace function public.duplicate_funnel(p_id uuid)
returns text language plpgsql set search_path = '' as $$
declare
  source public.funnels;
  copy_id uuid;
  copy_slug text;
  suffix text := '-copy';
  copy_number integer := 1;
begin
  source := private.editable_funnel(p_id);
  loop
    copy_slug := rtrim(left(source.slug, 40 - length(suffix)), '-') || suffix;
    insert into public.funnels (slug, name, platform, status, language, theme)
    values (copy_slug, source.name || ' (copy)', source.platform, 'draft', source.language, source.theme)
    on conflict (slug) do nothing returning id into copy_id;
    exit when copy_id is not null;
    copy_number := copy_number + 1;
    suffix := '-copy-' || copy_number;
  end loop;

  insert into public.funnel_steps (funnel_id, position, title, body, audio_url, video_url, image_url, image_alt, link_url, link_label, button_label, is_last)
  select copy_id, row_number() over (order by position), title, body, audio_url, video_url, image_url, image_alt, link_url,
    link_label, button_label, position = max(position) over ()
  from public.funnel_steps where funnel_id = p_id;
  insert into public.contacts (funnel_id, label, whatsapp_number, active, weight)
  select copy_id, label, whatsapp_number, active, weight from public.contacts where funnel_id = p_id;
  return copy_slug;
end;
$$;
