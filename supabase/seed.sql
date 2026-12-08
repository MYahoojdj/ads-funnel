with demo as (
  insert into public.funnels (slug, name, platform, status, theme)
  values ('demo', 'Demo funnel', 'other', 'live', '{"primaryColor":"#2563eb"}')
  on conflict (slug) do nothing
  returning id
), demo_steps as (
  insert into public.funnel_steps (
    funnel_id, position, title, body, audio_url, video_url, link_url, link_label,
    button_label, is_last
  )
  select demo.id, step.*
  from demo
  cross join (values
    (1, 'Welcome', 'Play the audio or watch the short video to try the demo.',
      'https://developer.mozilla.org/shared-assets/audio/t-rex-roar.mp3',
      'https://developer.mozilla.org/shared-assets/videos/flower.mp4',
      null, null, 'Next', false),
    (2, 'Explore', 'Open the sample link or continue to the contact step.',
      null, null, 'https://example.com', 'Open sample link', 'Next', false),
    (3, 'Get in touch', 'This demo uses a placeholder WhatsApp contact.',
      null, null, null, null, 'Open WhatsApp', true)
  ) as step (position, title, body, audio_url, video_url, link_url, link_label,
    button_label, is_last)
)
insert into public.contacts (funnel_id, label, whatsapp_number)
select id, 'Demo contact', '12025550142'
from demo;
