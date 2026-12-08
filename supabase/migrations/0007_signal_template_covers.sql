-- Accept the signal app covers in template drafts and the step image editor.
create or replace function public.create_funnel_from_template(
  p_name text, p_slug text, p_language text, p_theme jsonb, p_cover text, p_steps jsonb
)
returns uuid language plpgsql set search_path = '' as $$
declare
  draft_id uuid;
  draft_slug text := p_slug;
  copy_number integer := 1;
begin
  perform private.admin_write_lock();

  if p_name is null or char_length(btrim(p_name)) not between 1 and 160
    or p_slug is null or p_slug !~ '^[a-z0-9-]{3,34}$'
    or p_language is null or p_language not in ('en', 'ur')
    or jsonb_typeof(p_theme) is distinct from 'object'
    or p_cover is null or p_cover !~ '^/funnel-templates/((nex11|pulse999|pulsenow|supp12|x111)/cover|supp12/aviator|(nex11|pulse999|pulsenow)/aviator-signal)[.]webp$'
    or jsonb_typeof(p_steps) is distinct from 'array' then
    raise sqlstate 'PT422' using message = 'Invalid funnel template.';
  end if;

  if jsonb_array_length(p_steps) not between 1 and 8 or exists (
    select 1 from jsonb_array_elements(p_steps) as step(value)
    where jsonb_typeof(value) is distinct from 'object'
      or jsonb_typeof(value->'title') is distinct from 'string'
      or char_length(btrim(value->>'title')) not between 1 and 200
      or jsonb_typeof(value->'body') is distinct from 'string'
      or char_length(value->>'body') > 20000
      or jsonb_typeof(value->'button_label') is distinct from 'string'
      or char_length(btrim(value->>'button_label')) not between 1 and 100
  ) then
    raise sqlstate 'PT422' using message = 'Invalid template steps.';
  end if;

  loop
    insert into public.funnels (name, slug, platform, language, status, theme)
    values (btrim(p_name), draft_slug, 'other', p_language, 'draft', p_theme)
    on conflict (slug) do nothing returning id into draft_id;
    exit when draft_id is not null;

    copy_number := copy_number + 1;
    draft_slug := rtrim(left(p_slug, 39 - char_length(copy_number::text)), '-') || '-' || copy_number::text;
  end loop;

  insert into public.funnel_steps (funnel_id, position, title, body, image_url, button_label, is_last)
  select draft_id, step.position::integer, step.value->>'title', step.value->>'body',
    case when step.position = 1 then p_cover end,
    step.value->>'button_label', step.position = jsonb_array_length(p_steps)
  from jsonb_array_elements(p_steps) with ordinality as step(value, position)
  order by step.position;

  return draft_id;
end;
$$;
revoke execute on function public.create_funnel_from_template(text,text,text,jsonb,text,jsonb) from public, anon;
grant execute on function public.create_funnel_from_template(text,text,text,jsonb,text,jsonb) to authenticated;

create or replace function public.save_funnel_step_image(p_funnel uuid, p_step uuid, p_url text, p_alt text)
returns text language plpgsql set search_path = '' as $$
declare target public.funnels;
begin
  target := private.editable_funnel(p_funnel);
  if (p_url <> '' and (char_length(p_url) > 2048 or (
      p_url !~ '^https://'
      and p_url !~ '^/funnel-templates/((nex11|pulse999|pulsenow|supp12|x111)/cover|supp12/aviator|(nex11|pulse999|pulsenow)/aviator-signal)[.]webp$'
    ))) or char_length(p_alt) > 250 then
    raise sqlstate 'PT422' using message = 'Enter an HTTPS image URL or select a bundled template cover.';
  end if;
  update public.funnel_steps
  set image_url = nullif(p_url, ''), image_alt = case when p_url <> '' then nullif(p_alt, '') end
  where id = p_step and funnel_id = p_funnel;
  if not found then raise sqlstate 'PT404' using message = 'Step not found.'; end if;
  return target.slug;
end;
$$;
