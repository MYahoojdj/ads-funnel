# Supabase setup

## Supabase CLI

For a local database, install the Supabase CLI and start Docker. From the repository root, run `supabase init` once if `supabase/config.toml` is missing, then run `supabase start`. Supabase applies the migrations and loads `seed.sql` on first startup. Use `supabase db reset` to rebuild the local database from scratch and reload the demo. A reset deletes the existing local data. [Supabase local development](https://supabase.com/docs/guides/local-development/database-migrations)

For a direct hosted connection, set `SUPABASE_DB_URL` to the session pooler URL and `SUPABASE_DB_PASSWORD` to the database password in `.env.local`. The migration command also understands a `# Db=` URL with a separate `Password` entry. Keep these values local. The command connects to the project identified by `NEXT_PUBLIC_SUPABASE_URL` and verifies the connection with Supabase’s TLS certificate.

Run `npm run db:migrate -- --dry-run` from the repository root to review pending migrations, then `npm run db:migrate` to apply them. Optional demo data is loaded only when you pass `-- --include-seed`. For a linked project without a direct database URL, authenticate with `npx supabase login` and run `npx supabase link --project-ref <project-ref>` before using the same npm command. [Supabase CLI reference](https://supabase.com/docs/reference/cli/supabase-db-push)

## SQL Editor

For a new hosted project, run `migrations/0001_init.sql`, `migrations/0002_storage.sql`, and `migrations/0003_stats.sql` in order in the Supabase dashboard's SQL Editor. To load the optional demo, run `seed.sql` afterward. If you switch to the CLI after applying migrations manually, record each applied migration with `supabase migration repair <version> --status applied` against the linked project before pushing further migrations. [Supabase migration repair](https://supabase.com/docs/reference/cli/supabase-migration-repair)

The seed creates a live funnel with slug `demo`, three steps, and a placeholder contact. Running it again leaves an existing `demo` funnel untouched.

## Verify the public funnel

Apply the migration and seed to a test project, configure `.env.local` as described in the [project README](../README.md), and start Next.js with `npm run dev`. In the Supabase SQL Editor, create a draft fixture.

```sql
insert into public.funnels (slug, name, platform)
values ('phase2-draft', 'Draft fixture', 'other')
on conflict (slug) do nothing;
```

Run these from a shell with `curl`. Keep redirects disabled to inspect the status and `Location` header.

```sh
curl -i http://localhost:3000/f/demo
curl -i http://localhost:3000/f/demo/2
curl -i http://localhost:3000/f/phase2-draft
curl -i 'http://localhost:3000/f/demo/99?utm_source=smoke'
curl -i http://localhost:3000/api/track \
  -H 'Content-Type: application/json' \
  -d '{"funnel_slug":"demo","step_position":1,"session_id":"phase2-smoke","type":"view","utm_source":"smoke"}'
curl -i 'http://localhost:3000/api/go/demo?sid=phase2-smoke&utm_source=smoke'
curl -fsS http://localhost:3000/f/demo/3 | grep -F '12025550142'
```

The first two pages show steps 1 and 2. The draft returns `404`. Step 99 redirects to `/f/demo?utm_source=smoke`. Tracking returns `204`, and the contact route returns `302` with a `wa.me` destination. The last command should print nothing. The number is visible in the redirect header only, and the seed number is a placeholder.

Confirm that the calls inserted analytics rows in the SQL Editor.

```sql
select type, step_position, session_id, utm_source
from public.events
where session_id = 'phase2-smoke'
order by created_at;
```

You should see a `view` and a `whatsapp_click`. To check Urdu, run `update public.funnels set language = 'ur' where slug = 'demo';` and reload the demo. The progress label uses Urdu and the page flows right to left. Configured titles, body text, and button labels stay as entered. Set `language = 'en'` to restore the English layout.

## Verify funnel management and Storage

Apply migration `0002_storage.sql` before opening the editor. In Supabase Storage settings, make sure the project-wide upload limit is at least 20 MB. The `funnel-media` bucket caps each file at 20 MB. Step audio supports MP3, M4A, and Ogg. Step video supports MP4 and WebM. The bucket also permits JPEG and PNG. The browser uploads directly to a signed path, and the admin action checks the stored file before linking it. [Supabase Storage limits](https://supabase.com/docs/guides/storage/uploads/file-limits)

1. Sign in as an admin. Create a draft and add three steps and an active contact with its country code, then publish. Verify `/f/<slug>` renders without a redeploy. Open **Preview** from the editor and verify its Next links stay in the preview and the final contact button is disabled. A preview visit should add no rows to `events`.
2. Upload an MP3 and an MP4 from the first step. Open its public page and play both files. Try selecting a 25 MB MP4 and confirm it is rejected. Replace or remove one test file and check the old object is removed in Storage.
3. Reorder the steps with **Up** or **Down**, then delete the middle step. Check that positions are contiguous from 1 and only the last step is marked final.
4. Pause the funnel and check its public page returns `404` on the next request. Deactivate its only contact, then use **Publish**. The error should ask for an active contact.
5. Duplicate the funnel. Verify the copy is a draft with copied steps, contacts, and media URLs, and its seven-day counts start at zero. Delete the source while the copy still references a file and check the file stays available. Delete the copy and check the file disappears. Changing a slug leaves existing Storage paths in place.
6. With a separate signed-in test viewer, verify the editor returns `403`. To exercise the action guard directly in a local test project, capture a harmless write request such as the publish action in browser DevTools and replay it using the viewer's session. Confirm the request fails and the funnel remains unchanged.
7. Using the project's public key with no session, query `funnels` for draft rows and try selecting from `contacts` and `events`. Draft rows should be absent, and both sensitive table reads should be denied.

## Verify analytics and resets

Use a local or staging database. Apply migration `0003_stats.sql` and run [`phase5_stats_fixture.sql`](phase5_stats_fixture.sql) once in the SQL Editor. Open **Stats** for `[TEST] Analytics fixture` and choose **All time**. The fixture creates its own draft so the permanent-reset test can run separately from your funnels.

- The summary should show **8** step 1 sessions, **3** reached-last-step sessions, **3** WhatsApp sessions, **37.5%** conversion, **27** total events, and **2** clicks without a session ID. The seven-day dashboard row should show **18** views and **6** WhatsApp clicks.
- Step view counts should be **8, 5, 3**, click-session counts **2, 1, 0**, and drop-offs **—, 37.5%, 40%**. UTM `social / spring` should show **4** sessions and **2** WhatsApp sessions. `search / brand` should show **2** sessions and **1** WhatsApp session.
- Immediately after loading, the **5m**, **10m**, and **30m** windows should show **2 / 1 / 1**, **4 / 1 / 1**, and **5 / 2 / 2** for views, final-step sessions, and WhatsApp sessions. These fixtures age as the clock runs. At five elapsed minutes from the first event, **First minutes** should show **2 / 1 / 1**.
- Select **Today** and check the start is **00:00** in Asia/Karachi. The bucket table shows zeros for empty intervals. Fine intervals are disabled when the selected range would produce over 400 buckets. The RPC also rejects oversized requests directly. A new funnel with no events shows zeros and an empty-state message.
- Apply a soft reset. The selected stats should drop to zero, **View all-time** should show the earlier activity, and the dashboard should show a reset badge. **Undo reset** should restore the earlier dashboard counts. Apply a permanent reset to the fixture, type `stats-fixture` exactly, and verify history reports **27** deleted events and the undo button disappears.
- Call the analytics and reset RPCs directly with a test viewer token and with the public key alone. Both should receive a permission error. Use `EXPLAIN (ANALYZE, BUFFERS)` on the event range scan, the type-filtered scan, and the session lookup or grouping used by the analytics queries. Tiny fixtures may favor a sequential scan, so check query plans on representative event volume. [PostgreSQL query plans](https://www.postgresql.org/docs/current/using-explain.html)

The fixture includes its cleanup statement. Deleting that dedicated draft also deletes its synthetic events and reset history.
