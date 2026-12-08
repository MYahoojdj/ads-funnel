insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('funnel-media', 'funnel-media', true, 20971520,
  array['audio/mpeg', 'audio/mp4', 'audio/ogg', 'video/mp4', 'video/webm', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists funnel_media_read on storage.objects;
drop policy if exists funnel_media_insert on storage.objects;
drop policy if exists funnel_media_update on storage.objects;
drop policy if exists funnel_media_delete on storage.objects;
create policy funnel_media_read on storage.objects for select
  using (bucket_id = 'funnel-media');
create policy funnel_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'funnel-media' and (select private.is_admin()));
create policy funnel_media_update on storage.objects for update to authenticated
  using (bucket_id = 'funnel-media' and (select private.is_admin()))
  with check (bucket_id = 'funnel-media' and (select private.is_admin()));
create policy funnel_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'funnel-media' and (select private.is_admin()));

-- Deferrable uniqueness checks the final result of one UPDATE, including swaps.
alter table public.funnel_steps
  drop constraint funnel_steps_funnel_id_position_key,
  add constraint funnel_steps_funnel_id_position_key unique (funnel_id, position) deferrable initially immediate;

create table if not exists private.funnel_deletions (
  funnel_id uuid primary key references public.funnels on delete cascade,
  step_id uuid
);
create table if not exists private.funnel_uploads (
  path text primary key,
  step_id uuid not null references public.funnel_steps on delete cascade,
  kind text not null check (kind in ('audio', 'video'))
);
grant usage on schema private to authenticated;
alter table private.funnel_deletions enable row level security;
alter table private.funnel_uploads enable row level security;
drop policy if exists funnel_deletions_admin on private.funnel_deletions;
drop policy if exists funnel_uploads_admin on private.funnel_uploads;
create policy funnel_deletions_admin on private.funnel_deletions for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy funnel_uploads_admin on private.funnel_uploads for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
grant select, insert, delete on private.funnel_deletions, private.funnel_uploads to authenticated;

create or replace function private.admin_write_lock()
returns void language plpgsql set search_path = '' as $$
begin
  if not private.is_admin() then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtext('funnel_admin_writes')::bigint);
end;
$$;

create or replace function private.editable_funnel(p_id uuid)
returns public.funnels language plpgsql set search_path = '' as $$
declare
  target public.funnels;
begin
  perform private.admin_write_lock();
  select * into target from public.funnels where id = p_id;
  if not found then raise sqlstate 'PT404' using message = 'Funnel not found.'; end if;
  if exists (select 1 from private.funnel_deletions where funnel_id = p_id) then
    raise sqlstate 'PT409' using message = 'Deletion is in progress. Retry the delete to finish it.';
  end if;
  return target;
end;
$$;

create or replace function private.check_funnel_can_publish(p_id uuid)
returns void language plpgsql set search_path = '' as $$
declare
  step_count bigint;
  final_count bigint;
  final_position integer;
  highest_position integer;
begin
  select count(*), count(*) filter (where is_last), max(position) filter (where is_last), max(position)
  into step_count, final_count, final_position, highest_position
  from public.funnel_steps where funnel_id = p_id;
  if step_count = 0 then
    raise sqlstate 'PT422' using message = 'Add at least one step before publishing.';
  end if;
  if final_count <> 1 or final_position <> highest_position or highest_position <> step_count then
    raise sqlstate 'PT422' using message = 'Put the steps in order and mark only the final step as last.';
  end if;
  if not exists (select 1 from public.contacts where funnel_id = p_id and active) then
    raise sqlstate 'PT422' using message = 'Add or activate a WhatsApp contact before publishing.';
  end if;
end;
$$;

create or replace function private.apply_step_order(p_ids uuid[])
returns void language sql set search_path = '' as $$
  update public.funnel_steps s
  set position = entry.ordinality, is_last = entry.ordinality = cardinality(p_ids)
  from unnest(p_ids) with ordinality as entry(id, ordinality)
  where s.id = entry.id;
$$;

create or replace function private.step_order(p_funnel uuid)
returns uuid[] language sql stable set search_path = '' as $$
  select coalesce(array_agg(id order by position), '{}'::uuid[])
  from public.funnel_steps where funnel_id = p_funnel;
$$;

create or replace function public.save_funnel_details(
  p_id uuid, p_name text, p_slug text, p_platform text, p_language text,
  p_status text, p_theme jsonb, p_confirm_slug boolean
)
returns text[] language plpgsql set search_path = '' as $$
declare
  target public.funnels;
begin
  perform private.admin_write_lock();
  if p_id is null then
    if p_status = 'live' then
      raise sqlstate 'PT422' using message = 'Create the funnel and add a step and an active contact before publishing.';
    end if;
    insert into public.funnels (name, slug, platform, language, status, theme)
    values (p_name, p_slug, p_platform, p_language, p_status, p_theme);
    return array[p_slug];
  end if;

  target := private.editable_funnel(p_id);
  if target.status = 'live' and target.slug <> p_slug and p_confirm_slug is not true then
    raise sqlstate 'PT422' using message = 'Confirm the live slug change. Existing ad links will break.';
  end if;
  if p_status = 'live' then perform private.check_funnel_can_publish(p_id); end if;
  update public.funnels set name = p_name, slug = p_slug, platform = p_platform,
    language = p_language, status = p_status,
    theme = (case when jsonb_typeof(theme) = 'object' then theme else '{}'::jsonb end) || p_theme
  where id = p_id;
  return array[target.slug, p_slug];
end;
$$;

create or replace function public.set_funnel_status(p_id uuid, p_status text)
returns text language plpgsql set search_path = '' as $$
declare target public.funnels;
begin
  target := private.editable_funnel(p_id);
  if p_status = 'live' then perform private.check_funnel_can_publish(p_id); end if;
  update public.funnels set status = p_status where id = p_id;
  return target.slug;
end;
$$;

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

  insert into public.funnel_steps (funnel_id, position, title, body, audio_url, video_url, link_url, link_label, button_label, is_last)
  select copy_id, row_number() over (order by position), title, body, audio_url, video_url, link_url,
    link_label, button_label, position = max(position) over ()
  from public.funnel_steps where funnel_id = p_id;
  insert into public.contacts (funnel_id, label, whatsapp_number, active, weight)
  select copy_id, label, whatsapp_number, active, weight from public.contacts where funnel_id = p_id;
  return copy_slug;
end;
$$;

create or replace function public.save_funnel_step(
  p_funnel uuid, p_step uuid, p_title text, p_body text, p_link_url text, p_link_label text,
  p_button_label text, p_is_last boolean
)
returns text language plpgsql set search_path = '' as $$
declare
  target public.funnels;
  ids uuid[];
begin
  target := private.editable_funnel(p_funnel);
  ids := private.step_order(p_funnel);
  if p_step is null then
    if p_is_last is not true then
      raise sqlstate 'PT422' using message = 'A newly added step is the final step.';
    end if;
    insert into public.funnel_steps (funnel_id, position, title, body, link_url, link_label, button_label)
    values (p_funnel, coalesce((select max(position) from public.funnel_steps where funnel_id = p_funnel), 0) + 1,
      p_title, p_body, p_link_url, p_link_label, p_button_label);
    ids := private.step_order(p_funnel);
  else
    if array_position(ids, p_step) is null then
      raise sqlstate 'PT404' using message = 'Step not found.';
    end if;
    if p_is_last is distinct from (ids[cardinality(ids)] = p_step) then
      raise sqlstate 'PT422' using message = 'Only the final step can be marked last. Use the order controls to change the final step.';
    end if;
    update public.funnel_steps set title = p_title, body = p_body, link_url = p_link_url,
      link_label = p_link_label, button_label = p_button_label where id = p_step;
  end if;
  perform private.apply_step_order(ids);
  return target.slug;
end;
$$;

create or replace function public.move_funnel_step(p_funnel uuid, p_step uuid, p_direction integer)
returns text language plpgsql set search_path = '' as $$
declare
  target public.funnels;
  ids uuid[];
  old_position integer;
  new_position integer;
begin
  target := private.editable_funnel(p_funnel);
  ids := private.step_order(p_funnel);
  old_position := array_position(ids, p_step);
  if old_position is null then raise sqlstate 'PT404' using message = 'Step not found.'; end if;
  new_position := old_position + p_direction;
  if p_direction in (-1, 1) and new_position between 1 and cardinality(ids) then
    ids[old_position] := ids[new_position];
    ids[new_position] := p_step;
    perform private.apply_step_order(ids);
  end if;
  return target.slug;
end;
$$;

create or replace function public.save_funnel_contact(
  p_funnel uuid, p_contact uuid, p_label text, p_number text, p_active boolean, p_weight integer
)
returns text language plpgsql set search_path = '' as $$
declare target public.funnels;
begin
  target := private.editable_funnel(p_funnel);
  if p_contact is null then
    insert into public.contacts (funnel_id, label, whatsapp_number, active, weight)
    values (p_funnel, p_label, p_number, p_active, p_weight);
  else
    update public.contacts set label = coalesce(p_label, label), whatsapp_number = coalesce(p_number, whatsapp_number),
      active = p_active, weight = coalesce(p_weight, weight)
    where id = p_contact and funnel_id = p_funnel;
    if not found then raise sqlstate 'PT404' using message = 'Contact not found.'; end if;
  end if;
  if target.status = 'live' and not exists (select 1 from public.contacts where funnel_id = p_funnel and active) then
    raise sqlstate 'PT422' using message = 'Pause the funnel before deactivating its only active contact.';
  end if;
  return target.slug;
end;
$$;

-- A pending deletion is retryable and prevents new references from being copied from its funnel.
-- Ignore media on all pending targets: one deletion can retire an object shared by two targets.
create or replace function private.media_has_reference(p_url text)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.funnel_steps s
    where (s.audio_url = p_url or s.video_url = p_url)
      and not exists (
        select 1 from private.funnel_deletions d
        where d.funnel_id = s.funnel_id and (d.step_id is null or d.step_id = s.id)
      )
  );
$$;

create or replace function public.prepare_funnel_deletion(p_funnel uuid, p_step uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare
  target public.funnels;
  pending private.funnel_deletions;
  urls text[];
  paths text[];
begin
  perform private.admin_write_lock();
  select * into target from public.funnels where id = p_funnel;
  if not found then return null; end if;
  select * into pending from private.funnel_deletions where funnel_id = p_funnel;
  if found and pending.step_id is distinct from p_step then
    raise sqlstate 'PT409' using message = 'Another deletion is in progress for this funnel.';
  end if;

  if p_step is not null then
    if not exists (select 1 from public.funnel_steps where id = p_step and funnel_id = p_funnel) then return null; end if;
    if target.status = 'live' and cardinality(private.step_order(p_funnel)) = 1 then
      raise sqlstate 'PT422' using message = 'Pause the funnel before deleting its only step.';
    end if;
  end if;

  insert into private.funnel_deletions (funnel_id, step_id) values (p_funnel, p_step)
  on conflict (funnel_id) do nothing;

  select array_agg(distinct media.url) into urls
  from public.funnel_steps s cross join lateral (values (s.audio_url), (s.video_url)) media(url)
  where s.funnel_id = p_funnel and (p_step is null or s.id = p_step)
    and media.url is not null and not private.media_has_reference(media.url);
  select array_agg(u.path) into paths
  from private.funnel_uploads u join public.funnel_steps s on s.id = u.step_id
  where s.funnel_id = p_funnel and (p_step is null or s.id = p_step);
  return jsonb_build_object('slug', target.slug,
    'urls', coalesce(urls, '{}'::text[]), 'paths', coalesce(paths, '{}'::text[]));
end;
$$;

create or replace function public.finish_funnel_deletion(p_funnel uuid, p_step uuid)
returns void language plpgsql set search_path = '' as $$
begin
  perform private.admin_write_lock();
  if not exists (select 1 from private.funnel_deletions where funnel_id = p_funnel and step_id is not distinct from p_step) then
    return;
  end if;
  if p_step is null then
    delete from public.funnels where id = p_funnel;
  else
    delete from public.funnel_steps where id = p_step and funnel_id = p_funnel;
    perform private.apply_step_order(private.step_order(p_funnel));
    delete from private.funnel_deletions where funnel_id = p_funnel;
  end if;
end;
$$;

create or replace function public.reserve_funnel_upload(p_funnel uuid, p_step uuid, p_kind text, p_path text)
returns void language plpgsql set search_path = '' as $$
declare
  target public.funnels;
  step_position integer;
begin
  target := private.editable_funnel(p_funnel);
  select position into step_position from public.funnel_steps where id = p_step and funnel_id = p_funnel;
  if not found then raise sqlstate 'PT404' using message = 'Step not found.'; end if;
  if split_part(p_path, '/', 1) <> target.slug or split_part(p_path, '/', 2) <> step_position::text then
    raise sqlstate 'PT409' using message = 'The funnel changed. Try uploading again.';
  end if;
  insert into private.funnel_uploads (path, step_id, kind) values (p_path, p_step, p_kind);
end;
$$;

create or replace function public.save_funnel_media(p_funnel uuid, p_step uuid, p_kind text, p_url text, p_upload text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  target public.funnels;
  previous text;
begin
  target := private.editable_funnel(p_funnel);
  select case when p_kind = 'audio' then audio_url else video_url end into previous
  from public.funnel_steps where id = p_step and funnel_id = p_funnel;
  if not found then raise sqlstate 'PT404' using message = 'Step not found.'; end if;

  if p_upload is not null then
    delete from private.funnel_uploads where path = p_upload and step_id = p_step and kind = p_kind;
    if not found and previous is distinct from p_url then
      raise sqlstate 'PT409' using message = 'This upload is no longer pending. Start a new upload.';
    end if;
  end if;

  if p_kind = 'audio' then
    update public.funnel_steps set audio_url = p_url where id = p_step;
  else
    update public.funnel_steps set video_url = p_url where id = p_step;
  end if;
  return jsonb_build_object('slug', target.slug, 'previous', case
    when previous is distinct from p_url and not private.media_has_reference(previous) then previous end);
end;
$$;

revoke execute on function private.admin_write_lock(), private.editable_funnel(uuid),
  private.check_funnel_can_publish(uuid), private.apply_step_order(uuid[]), private.step_order(uuid),
  private.media_has_reference(text) from public, anon;
grant execute on function private.admin_write_lock(), private.editable_funnel(uuid),
  private.check_funnel_can_publish(uuid), private.apply_step_order(uuid[]), private.step_order(uuid),
  private.media_has_reference(text) to authenticated;

revoke execute on function public.save_funnel_details(uuid,text,text,text,text,text,jsonb,boolean),
  public.set_funnel_status(uuid,text), public.duplicate_funnel(uuid),
  public.save_funnel_step(uuid,uuid,text,text,text,text,text,boolean), public.move_funnel_step(uuid,uuid,integer),
  public.save_funnel_contact(uuid,uuid,text,text,boolean,integer), public.prepare_funnel_deletion(uuid,uuid),
  public.finish_funnel_deletion(uuid,uuid), public.reserve_funnel_upload(uuid,uuid,text,text),
  public.save_funnel_media(uuid,uuid,text,text,text) from public, anon;
grant execute on function public.save_funnel_details(uuid,text,text,text,text,text,jsonb,boolean),
  public.set_funnel_status(uuid,text), public.duplicate_funnel(uuid),
  public.save_funnel_step(uuid,uuid,text,text,text,text,text,boolean), public.move_funnel_step(uuid,uuid,integer),
  public.save_funnel_contact(uuid,uuid,text,text,boolean,integer), public.prepare_funnel_deletion(uuid,uuid),
  public.finish_funnel_deletion(uuid,uuid), public.reserve_funnel_upload(uuid,uuid,text,text),
  public.save_funnel_media(uuid,uuid,text,text,text) to authenticated;
