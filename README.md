# Ads

Next.js starter for the funnel platform, with TypeScript, Tailwind CSS, and a Supabase database schema.

Use Node.js 22. From this directory, run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The homepage runs without Supabase configuration.

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and either `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Use `createPublicSupabaseClient` from `lib/supabase/client.ts` for anonymous requests. Keep `SUPABASE_SERVICE_ROLE_KEY` server-side.

See the [Supabase setup guide](supabase/README.md) to apply the schema and optionally load the demo funnel. With the demo loaded, open `/f/demo` to start the public flow.

After applying `0002_storage.sql`, manage funnels at `/admin`. Add a step and an active WhatsApp contact before publishing. The [funnel management checks](supabase/README.md#verify-funnel-management-and-storage) cover publishing and media uploads.

## Create the first admin

1. In the Supabase dashboard, open **Authentication → Users → Add user**. Enter the user's email and password and mark the email confirmed.
2. In the SQL Editor, replace `you@example.com` with the user's email and run the following statement.

   ```sql
   insert into public.profiles (id, role)
   select id, 'admin' from auth.users where email = 'you@example.com'
   on conflict (id) do update set role = 'admin';
   ```

3. Turn off **Allow new users to sign up** in Supabase Auth settings so accounts must be created or invited by a project administrator. [Supabase Auth settings](https://supabase.com/docs/guides/auth/general-configuration)

Open `/admin/login` and sign in. Admin auth uses the public Supabase key and the signed-in user's session. Protect each admin Server Action with `requireAdmin()` before reading or changing data.

## Verify admin authentication

Use a test project with the migration applied and a confirmed admin account. Create a separate confirmed test user with role `viewer` or without a `profiles` row.

- In a signed-out browser, visit `/admin`. Expect `/admin/login?next=%2Fadmin`. With the Supabase URL or public key unset, expect `/admin/not-configured` instead.
- Submit a wrong password at `/admin/login`. The form shows **Invalid email or password**. Sign in with the admin account and confirm that `/admin` shows its email. While signed in, `/admin/login` redirects to `/admin`. Sign out and confirm `/admin` is protected again.
- Sign in as the second user. `/admin` returns HTTP `403` and shows **Access denied**. Use **Sign out** on that page to switch accounts.
- In separate signed-out sessions, visit `/admin/login?next=https%3A%2F%2Fevil.com` and `/admin/login?next=%2F%2Fevil.com`. Signing in from either URL should take you to `/admin` on the same site.
- Run the [public funnel checks](supabase/README.md#verify-the-public-funnel) while signed out. `/f/demo`, `/api/track`, and `/api/go/demo` are outside the auth proxy matcher. The WhatsApp redirect check requires the seed and the server-only service-role key.

## Operating guide

- **Launch a funnel.** In `/admin`, create a draft with a unique slug. Add its steps and at least one active WhatsApp contact. Check the sequence and final button in **Preview**, then publish. Use `/f/<slug>` on your deployed domain as the ad destination, with UTM parameters for attribution.
- **Rotate a WhatsApp number.** Add or activate the replacement in the funnel editor first. Test the public contact button, then deactivate the old number. If several contacts are active, their weights control how often each is selected.
- **Read analytics.** Use **Stats** to compare rolling windows, see when activity happened on the timeline, and compare elapsed performance in **First minutes**. The dashboard’s seven-day counts are raw events. The stats page uses distinct sessions. Conversion divides identified WhatsApp sessions by step 1 sessions in the selected period. Time and the **Today** boundary use Asia/Karachi.
- **Reset safely.** Use **Soft reset** for a new campaign or creative. The stats page shows the cutoff, the reset history, **View all-time**, and **Undo reset** when available. Use permanent deletion only when the earlier event records must be removed. Both modes keep the funnel live if it was already live.
- **Pause traffic.** Use **Pause** beside a funnel in the dashboard. To pause every live funnel at once, run this in the Supabase SQL Editor.

  ```sql
  update public.funnels set status = 'paused' where status = 'live';
  ```

## Funnel templates

Apply migrations `0005` through `0007` after `0004_funnel_workspace.sql`. From **Admin → Create funnel**, choose **Signal app templates** for Nex11 Signal, Signal 999, PulseNow’s Guess Game, or SUPP12 Signal. Each Android app displays an Aviator signal viewer. The **Game templates** tab offers Nex11 Tower Crash, Pulse999 Dragon Tiger, PulseNow Teen Patti, SUPP12 Aviator, and X111 SkyRise.

Select English or Urdu, then create a draft. The editor opens with the template’s three steps, cover, and colors. Add a WhatsApp contact, update the campaign copy if needed, and preview before publishing.

You can create more than one draft from the same template. The next draft receives a unique slug.

## Funnel workspace verification

Apply `0004_funnel_workspace.sql` before deploying this version. It adds optional step image fields and UTM term storage, as well as the private admin workflows for link presets, step order, and image uploads. Existing campaign data remains available.

- On **Funnels**, create a draft, search by name or slug, filter by status, and use the row actions to preview, publish, pause, duplicate, or delete a test funnel.
- In the **editor**, add steps, drag a step and use the Move up/down controls, then reload to verify the order and final-step badge. Edit text and check the live phone preview before saving. Try a step image, video, audio file, and external link. In Design, verify that the primary color and logo appear in the public preview.
- In **WhatsApp contacts**, use two active contacts with weights 1 and 3. Verify a 25%/75% split, then turn one off and verify that the remaining active contact takes 100%.
- Open **Share** from the dashboard, editor, and analytics. Copy the Facebook, TikTok, Instagram, and Test links. Verify the social links carry the matching UTM source and the Test link opens the signed-in preview with tracking disabled.
- Open a published funnel with all five UTM tags and one ad click identifier. Use a horizontal swipe, arrow keys, Next, and Back. Verify the final WhatsApp redirect and compare the campaign source and views with Analytics. Check the 5-minute, 24-hour, 7-day, and 30-day views and live refresh.
- Use browser responsive mode at 375, 768, and 1280 pixels. Run a Lighthouse accessibility audit on an authenticated editor page and a published viewer page. Check reduced-motion behavior in browser emulation.

Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`.

## References

Apply migrations `0008_references.sql` and `0009_reference_leads_info.sql` after `0001` through `0007`. In **Admin → References**, create WhatsApp (number, group invite, or channel), Facebook Messenger (profile URL), Custom (HTTPS URL), Lead form, or Business information references. The create screen includes a starter template for each type; template values are sample data and should be replaced before publishing. The first three render repeated platform icons. Lead forms collect a name and WhatsApp number with consent, require a privacy policy URL, and save submissions for admin review/export. Business information pages show the business description and a WhatsApp or Messenger CTA. The two information-focused pages provide more useful content than a repeated-icon gateway, but ad approval still depends on each platform's review; it cannot be guaranteed. Funnels and their contact rotation continue to work independently.

The Reference checks use a live reference and a configured `SUPABASE_SERVICE_ROLE_KEY`. Open `/r/<slug>` and confirm the chosen number of icons appears. Open an icon and check that it redirects to the configured destination. Confirm the References list counts the view and click.

## Deploy to Vercel

Apply the [Supabase migrations](supabase/README.md) and create the first admin. Import the repository into Vercel as a Next.js project, choose Node.js 22, and set `NEXT_PUBLIC_SUPABASE_URL`, a public Supabase key from `.env.example`, and `SUPABASE_SERVICE_ROLE_KEY` in the appropriate project environments. Deploy and test the public funnel and admin sign-in on the deployed domain. [Vercel Next.js setup](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Environment variables](https://vercel.com/docs/environment-variables)

Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` to verify changes.

## Deploy to Netlify

Import this Git repository in Netlify. The included `netlify.toml` sets `npm run build`, `.next`, and Node.js 22. Netlify automatically detects Next.js and supplies its OpenNext adapter for server rendering, route handlers, Server Actions, and image optimization; no adapter dependency is pinned in this repository. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), and `SUPABASE_SERVICE_ROLE_KEY` in the Netlify site environment variables. Apply the [Supabase migrations](supabase/README.md) and create the first admin before using the deployed app.
