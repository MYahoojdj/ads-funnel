-- TEST FIXTURE ONLY. Run on local or staging after 0003_stats.sql.
-- Re-running this script leaves an existing stats-fixture slug untouched.
-- Cleanup (run as the SQL editor owner on the test database only):
-- delete from public.funnels where slug = 'stats-fixture' and name = '[TEST] Analytics fixture';

with fixture as (
  insert into public.funnels (slug, name, platform)
  values ('stats-fixture', '[TEST] Analytics fixture', 'other')
  on conflict (slug) do nothing
  returning id
), steps as (
  insert into public.funnel_steps (funnel_id, position, title, body, button_label, is_last)
  select fixture.id, draft.position, draft.title, 'Synthetic verification step', 'Next', draft.position = 3
  from fixture cross join (values (1, 'Introduction'), (2, 'Details'), (3, 'Contact')) draft(position,title)
), clock as (
  select now() as anchor, now() - interval '71 hours' as first_event
), sample (sid, event_type, position, source, campaign, seconds, from_first) as (
  values
    ('stats-test-01', 'view', 1, 'social', 'spring',     0, true),
    ('stats-test-01', 'view', 1, 'social', 'spring',    10, true),
    ('stats-test-01', 'click', 1, 'social', 'spring',   60, true),
    ('stats-test-01', 'view', 2, 'social', 'spring',   120, true),
    ('stats-test-01', 'view', 3, 'social', 'spring',   240, true),
    ('stats-test-01', 'whatsapp_click', null, 'social', 'spring', 270, true),
    ('stats-test-02', 'view', 1, 'search', 'brand',    150, true),
    ('stats-test-02', 'view', 2, 'search', 'brand',    480, true),
    ('stats-test-02', 'click', 2, 'search', 'brand',   540, true),
    ('stats-test-03', 'view', 1, 'social', 'spring', 57600, true),
    ('stats-test-04', 'view', 1, 'search', 'brand',  -1500, false),
    ('stats-test-04', 'view', 2, 'search', 'brand',  -1440, false),
    ('stats-test-04', 'view', 3, 'search', 'brand',  -1380, false),
    ('stats-test-04', 'whatsapp_click', null, 'search', 'brand', -1320, false),
    ('stats-test-05', 'view', 1, 'social', 'spring',  -540, false),
    ('stats-test-05', 'click', 1, 'social', 'spring', -510, false),
    ('stats-test-05', 'view', 2, 'social', 'spring',  -480, false),
    ('stats-test-06', 'view', 1, 'email', 'newsletter', -360, false),
    ('stats-test-07', 'view', 1, 'social', 'spring',  -240, false),
    ('stats-test-07', 'view', 2, 'social', 'spring',  -220, false),
    ('stats-test-07', 'view', 3, 'social', 'spring',  -180, false),
    ('stats-test-07', 'whatsapp_click', null, 'social', 'spring', -120, false),
    ('stats-test-07', 'whatsapp_click', null, 'social', 'spring',  -60, false),
    ('stats-test-08', 'view', 1, null, null,           -90, false),
    ('stats-test-08', 'view', 1, null, null,           -75, false),
    (null, 'whatsapp_click', null, null, null,        -55, false),
    ('', 'whatsapp_click', null, null, null,          -45, false)
)
insert into public.events (funnel_id, session_id, type, step_position, utm_source, utm_campaign, created_at)
select fixture.id, sample.sid, sample.event_type, sample.position, sample.source, sample.campaign,
  (case when sample.from_first then clock.first_event else clock.anchor end) + make_interval(secs => sample.seconds)
from fixture cross join clock cross join sample;
