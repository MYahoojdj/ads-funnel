alter table public.funnels add column stats_reset_at timestamptz;
alter table public.events alter column session_id drop not null;

create table public.funnel_resets (
  id bigint generated always as identity primary key,
  funnel_id uuid not null references public.funnels (id) on delete cascade,
  reset_at timestamptz not null,
  reset_by uuid references auth.users (id) on delete set null,
  reset_by_email text,
  note text,
  mode text not null check (mode in ('soft', 'hard')),
  previous_reset_at timestamptz,
  events_deleted integer,
  undone_at timestamptz
);

alter table public.funnel_resets enable row level security;
revoke all on public.funnel_resets from public, anon, authenticated;
revoke all on sequence public.funnel_resets_id_seq from public, anon, authenticated;
grant select on public.funnel_resets to authenticated;
create policy funnel_resets_admin_read on public.funnel_resets for select to authenticated
  using ((select private.is_admin()));

create index funnel_resets_latest_idx on public.funnel_resets (funnel_id, id desc);
create index if not exists events_funnel_created_at_idx on public.events (funnel_id, created_at);
create index events_funnel_type_created_at_idx on public.events (funnel_id, type, created_at);
drop index if exists public.events_funnel_type_idx;
create index events_funnel_session_idx on public.events (funnel_id, session_id)
  include (created_at, type, step_position);

create function private.assert_stats_admin()
returns void language plpgsql stable set search_path = '' as $$
begin
  if not private.is_admin() then raise insufficient_privilege; end if;
end;
$$;

create function private.stats_context(p_funnel_id uuid, p_ignore_reset boolean)
returns table(reset_cutoff timestamptz, last_position integer)
language sql stable set search_path = '' as $$
  select case when p_ignore_reset then '-infinity'::timestamptz
      else coalesce(f.stats_reset_at, '-infinity'::timestamptz) end,
    (select max(s.position) from public.funnel_steps s where s.funnel_id = f.id)
  from public.funnels f where f.id = p_funnel_id;
$$;

create function private.stats_percent(p_numerator bigint, p_denominator bigint)
returns numeric language sql immutable set search_path = '' as $$
  select round(100.0 * p_numerator / nullif(p_denominator, 0), 2);
$$;

revoke execute on function private.assert_stats_admin(), private.stats_context(uuid,boolean),
  private.stats_percent(bigint,bigint) from public, anon;
grant execute on function private.assert_stats_admin(), private.stats_context(uuid,boolean),
  private.stats_percent(bigint,bigint) to authenticated;

create function public.funnel_summary(
  p_funnel_id uuid, p_from timestamptz, p_to timestamptz, p_ignore_reset boolean default false
)
returns table(views bigint, reached_last_step bigint, whatsapp_clicks bigint, conversion_rate numeric,
  total_events bigint, clicks_without_session bigint)
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_stats_admin();
  return query
    select totals.views, totals.reached_last_step, totals.whatsapp_clicks,
      private.stats_percent(totals.whatsapp_clicks, totals.views),
      totals.total_events, totals.clicks_without_session
    from (
      select count(distinct e.sid) filter (where e.type = 'view' and e.step_position = 1) as views,
        count(distinct e.sid) filter (where e.type = 'view' and e.step_position = ctx.last_position) as reached_last_step,
        count(distinct e.sid) filter (where e.type = 'whatsapp_click') as whatsapp_clicks,
        count(*) as total_events,
        count(*) filter (where e.type = 'whatsapp_click' and e.sid is null) as clicks_without_session
      from private.stats_context(p_funnel_id, p_ignore_reset) ctx
      cross join lateral (
        select ev.step_position, ev.type, case when btrim(ev.session_id) <> '' then ev.session_id end as sid
        from public.events ev
        where ev.funnel_id = p_funnel_id and ev.created_at >= greatest(p_from, ctx.reset_cutoff)
          and ev.created_at < p_to
      ) e
    ) totals;
end;
$$;

create function public.funnel_step_stats(
  p_funnel_id uuid, p_from timestamptz, p_to timestamptz, p_ignore_reset boolean default false
)
returns table("position" integer, title text, views bigint, clicks bigint, drop_off numeric)
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_stats_admin();
  return query
    with counts as (
      select e.step_position,
        count(distinct e.session_id) filter (where e.type = 'view') as views,
        count(distinct e.session_id) filter (where e.type = 'click') as clicks
      from private.stats_context(p_funnel_id, p_ignore_reset) ctx
      join public.events e on e.funnel_id = p_funnel_id
        and e.created_at >= greatest(p_from, ctx.reset_cutoff) and e.created_at < p_to
      where e.step_position is not null and e.type in ('view', 'click') and btrim(e.session_id) <> ''
      group by e.step_position
    ), steps as (
      select s.position, s.title, coalesce(c.views, 0) as views, coalesce(c.clicks, 0) as clicks,
        lag(coalesce(c.views, 0)) over (order by s.position) as previous_views
      from public.funnel_steps s left join counts c on c.step_position = s.position
      where s.funnel_id = p_funnel_id
    )
    select s.position, s.title, s.views, s.clicks,
      private.stats_percent(s.previous_views - s.views, s.previous_views)
    from steps s order by s.position;
end;
$$;

create function public.funnel_utm_breakdown(
  p_funnel_id uuid, p_from timestamptz, p_to timestamptz, p_ignore_reset boolean default false
)
returns table(utm_source text, utm_campaign text, sessions bigint, whatsapp_clicks bigint, conversion_rate numeric)
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_stats_admin();
  return query
    select groups.source, groups.campaign, groups.sessions, groups.whatsapp_clicks,
      private.stats_percent(groups.whatsapp_clicks, groups.sessions)
    from (
      select coalesce(nullif(e.utm_source, ''), '(none)') as source,
        coalesce(nullif(e.utm_campaign, ''), '(none)') as campaign,
        count(distinct e.session_id) as sessions,
        count(distinct e.session_id) filter (where e.type = 'whatsapp_click') as whatsapp_clicks
      from private.stats_context(p_funnel_id, p_ignore_reset) ctx
      join public.events e on e.funnel_id = p_funnel_id
        and e.created_at >= greatest(p_from, ctx.reset_cutoff) and e.created_at < p_to
      where btrim(e.session_id) <> ''
      group by 1, 2
    ) groups
    order by groups.sessions desc, groups.source, groups.campaign limit 50;
end;
$$;

create function public.funnel_windows(p_funnel_id uuid, p_ignore_reset boolean default false)
returns table(window_key text, views bigint, reached_last_step bigint, whatsapp_clicks bigint, conversion_rate numeric)
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_stats_admin();
  return query
    with context as materialized (
      select * from private.stats_context(p_funnel_id, p_ignore_reset)
    ), recent_by_session as materialized (
      -- The most recent event of each kind answers every window with one scan.
      select max(e.created_at) filter (where e.type = 'view' and e.step_position = 1) as viewed_at,
        max(e.created_at) filter (where e.type = 'view' and e.step_position = ctx.last_position) as reached_at,
        max(e.created_at) filter (where e.type = 'whatsapp_click') as clicked_at
      from context ctx join public.events e on e.funnel_id = p_funnel_id
        and e.created_at >= ctx.reset_cutoff and e.created_at < now()
      where e.type in ('view', 'whatsapp_click') and btrim(e.session_id) <> ''
      group by e.session_id
    )
    select w.key, totals.views, totals.last_step, totals.whatsapp_clicks,
      private.stats_percent(totals.whatsapp_clicks, totals.views)
    from context ctx cross join (values
      (1, '5m', interval '5 minutes'), (2, '10m', interval '10 minutes'),
      (3, '15m', interval '15 minutes'), (4, '30m', interval '30 minutes'), (5, '60m', interval '60 minutes'),
      (6, '3h', interval '3 hours'), (7, '6h', interval '6 hours'), (8, '12h', interval '12 hours'),
      (9, '24h', interval '24 hours'), (10, '7d', interval '168 hours'), (11, '30d', interval '720 hours'),
      (12, 'since-reset', null::interval)
    ) w(sort_order, key, duration)
    cross join lateral (select greatest(now() - w.duration, ctx.reset_cutoff) as cutoff) bound
    cross join lateral (
      select count(*) filter (where s.viewed_at >= bound.cutoff) as views,
        count(*) filter (where s.reached_at >= bound.cutoff) as last_step,
        count(*) filter (where s.clicked_at >= bound.cutoff) as whatsapp_clicks
      from recent_by_session s
    ) totals order by w.sort_order;
end;
$$;

create function public.funnel_timeline(
  p_funnel_id uuid, p_from timestamptz, p_to timestamptz, p_bucket text, p_ignore_reset boolean default false
)
returns table(bucket_at timestamptz, views bigint, reached_last_step bigint, whatsapp_clicks bigint)
language plpgsql stable set search_path = '' as $$
declare
  bin_size interval;
  start_at timestamptz;
  last_step integer;
  bins numeric;
begin
  perform private.assert_stats_admin();
  bin_size := case p_bucket when '1m' then interval '1 minute' when '5m' then interval '5 minutes'
    when '15m' then interval '15 minutes' when '1h' then interval '1 hour' when '1d' then interval '24 hours' end;
  if bin_size is null or p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to) then
    raise sqlstate 'PT422' using message = 'Choose a valid range and timeline interval.';
  end if;
  select greatest(p_from, ctx.reset_cutoff), ctx.last_position into start_at, last_step
  from private.stats_context(p_funnel_id, p_ignore_reset) ctx;
  if start_at is null or start_at >= p_to then return; end if;
  bins := ceil(extract(epoch from p_to - start_at) / extract(epoch from bin_size));
  if bins > 400 then raise sqlstate 'PT422' using message = 'The timeline is limited to 400 buckets.'; end if;

  return query
    with counts as (
      select date_bin(bin_size, e.created_at, start_at) as grouped_at,
        count(distinct e.session_id) filter (where e.type = 'view' and e.step_position = 1) as views,
        count(distinct e.session_id) filter (where e.type = 'view' and e.step_position = last_step) as reached,
        count(distinct e.session_id) filter (where e.type = 'whatsapp_click') as whatsapp
      from public.events e
      where e.funnel_id = p_funnel_id and e.created_at >= start_at and e.created_at < p_to
        and e.type in ('view', 'whatsapp_click') and btrim(e.session_id) <> ''
      group by 1
    )
    select series.bucket, coalesce(c.views, 0), coalesce(c.reached, 0), coalesce(c.whatsapp, 0)
    from generate_series(0, bins::integer - 1) i
    cross join lateral (select start_at + i * bin_size as bucket) series
    left join counts c on c.grouped_at = series.bucket
    order by series.bucket;
end;
$$;

create function public.funnel_since_reset_minutes(p_funnel_id uuid, p_ignore_reset boolean default false)
returns table(minutes integer, started_at timestamptz, mark_reached boolean,
  views bigint, reached_last_step bigint, whatsapp_clicks bigint)
language plpgsql stable set search_path = '' as $$
declare
  start_at timestamptz;
  last_step integer;
begin
  perform private.assert_stats_admin();
  select case when isfinite(ctx.reset_cutoff) then ctx.reset_cutoff else (
    select min(e.created_at) from public.events e where e.funnel_id = p_funnel_id and e.created_at < now()
  ) end, ctx.last_position into start_at, last_step
  from private.stats_context(p_funnel_id, p_ignore_reset) ctx;

  if start_at is null then return; end if;

  return query
    with first_by_session as materialized (
      select min(e.created_at) filter (where e.type = 'view' and e.step_position = 1) as viewed_at,
        min(e.created_at) filter (where e.type = 'view' and e.step_position = last_step) as reached_at,
        min(e.created_at) filter (where e.type = 'whatsapp_click') as clicked_at
      from public.events e
      where e.funnel_id = p_funnel_id and e.created_at >= start_at
        and e.created_at < least(now(), start_at + interval '168 hours')
        and e.type in ('view', 'whatsapp_click') and btrim(e.session_id) <> ''
      group by e.session_id
    ), marks as (
      select unnest(array[1,2,3,4,5,10,15,20,30,45,60]) as minute
      union all select hours * 60 from generate_series(2,24) hours
      union all select days * 1440 from generate_series(2,7) days
    )
    select m.minute, start_at, bound.mark_at <= now(), totals.views, totals.last_step, totals.whatsapp
    from marks m cross join lateral (select start_at + make_interval(mins => m.minute) as mark_at) bound
    cross join lateral (
      select count(*) filter (where s.viewed_at < bound.mark_at) as views,
        count(*) filter (where s.reached_at < bound.mark_at) as last_step,
        count(*) filter (where s.clicked_at < bound.mark_at) as whatsapp
      from first_by_session s
    ) totals order by m.minute;
end;
$$;

create function public.funnels_overview(p_from timestamptz, p_to timestamptz)
returns table(id uuid, name text, slug text, platform text, status text, views bigint,
  whatsapp_clicks bigint, has_active_reset boolean)
language plpgsql stable set search_path = '' as $$
begin
  perform private.assert_stats_admin();
  return query
    select f.id, f.name, f.slug, f.platform, f.status,
      count(*) filter (where e.type = 'view'), count(*) filter (where e.type = 'whatsapp_click'),
      f.stats_reset_at is not null
    from public.funnels f left join public.events e
      on e.funnel_id = f.id and e.created_at >= greatest(p_from, coalesce(f.stats_reset_at, '-infinity'))
      and e.created_at < p_to and e.type in ('view', 'whatsapp_click')
    group by f.id order by f.created_at desc, f.id;
end;
$$;

-- Elevate these two guarded functions only. Analytics reads use ordinary RLS.
create function public.reset_funnel_stats(p_funnel_id uuid, p_mode text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  previous timestamptz;
  cutoff timestamptz;
  deleted_count integer;
  actor uuid;
begin
  perform private.assert_stats_admin();
  if p_mode is null or p_mode not in ('soft', 'hard') or length(p_note) > 400 then
    raise sqlstate 'PT422' using message = 'Choose a reset mode and keep the note within 400 characters.';
  end if;

  -- NO KEY UPDATE lets inserts continue to take the foreign key lock on the funnel.
  select f.stats_reset_at into previous from public.funnels f where f.id = p_funnel_id for no key update;
  if not found then raise sqlstate 'PT404' using message = 'Funnel not found.'; end if;

  cutoff := clock_timestamp();
  actor := auth.uid();
  if p_mode = 'hard' then
    delete from public.events e where e.funnel_id = p_funnel_id and e.created_at < cutoff;
    get diagnostics deleted_count = row_count;
  end if;

  update public.funnels f set stats_reset_at = cutoff where f.id = p_funnel_id;
  insert into public.funnel_resets (funnel_id, reset_at, reset_by, reset_by_email, note, mode, previous_reset_at, events_deleted)
  values (p_funnel_id, cutoff, actor, (select u.email from auth.users u where u.id = actor),
    nullif(btrim(p_note), ''), p_mode, previous, deleted_count);
end;
$$;

create function public.undo_funnel_reset(p_funnel_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  audit public.funnel_resets%rowtype;
  active_cutoff timestamptz;
begin
  perform private.assert_stats_admin();
  select f.stats_reset_at into active_cutoff from public.funnels f where f.id = p_funnel_id for no key update;
  if not found then raise sqlstate 'PT404' using message = 'Funnel not found.'; end if;

  select * into audit from public.funnel_resets r where r.funnel_id = p_funnel_id order by r.id desc limit 1;
  if not found then raise sqlstate 'PT409' using message = 'There is no reset to undo.'; end if;
  if audit.mode = 'hard' then raise sqlstate 'PT409' using message = 'A permanent reset cannot be undone.'; end if;
  if audit.undone_at is not null then
    raise sqlstate 'PT409' using message = 'The latest reset was already undone.';
  end if;
  if active_cutoff is distinct from audit.reset_at then
    raise sqlstate 'PT409' using message = 'The latest reset is no longer active.';
  end if;

  update public.funnels f set stats_reset_at = audit.previous_reset_at where f.id = p_funnel_id;
  update public.funnel_resets r set undone_at = clock_timestamp() where r.id = audit.id;
end;
$$;

revoke execute on function public.funnel_summary(uuid,timestamptz,timestamptz,boolean),
  public.funnel_step_stats(uuid,timestamptz,timestamptz,boolean),
  public.funnel_utm_breakdown(uuid,timestamptz,timestamptz,boolean), public.funnel_windows(uuid,boolean),
  public.funnel_timeline(uuid,timestamptz,timestamptz,text,boolean), public.funnel_since_reset_minutes(uuid,boolean),
  public.funnels_overview(timestamptz,timestamptz), public.reset_funnel_stats(uuid,text,text),
  public.undo_funnel_reset(uuid) from public, anon;
grant execute on function public.funnel_summary(uuid,timestamptz,timestamptz,boolean),
  public.funnel_step_stats(uuid,timestamptz,timestamptz,boolean),
  public.funnel_utm_breakdown(uuid,timestamptz,timestamptz,boolean), public.funnel_windows(uuid,boolean),
  public.funnel_timeline(uuid,timestamptz,timestamptz,text,boolean), public.funnel_since_reset_minutes(uuid,boolean),
  public.funnels_overview(timestamptz,timestamptz), public.reset_funnel_stats(uuid,text,text),
  public.undo_funnel_reset(uuid) to authenticated;
