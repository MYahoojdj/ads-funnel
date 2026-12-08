import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import type { Funnel } from "@/lib/types";
import { id } from "./validation";
import { statsPeriod, statsQuery, timelineOptions } from "./stats-range";

// PostgREST normally sends JSON numbers. Accept numeric strings from database adapters too.
const metric = z.preprocess((value) => typeof value === "string" && value.trim() ? Number(value) : value, z.number());
const text = z.string();
const counts = z.object({ views: metric, reached_last_step: metric, whatsapp_clicks: metric });
const conversion = { conversion_rate: metric.nullable() };
const summaryRow = counts.extend({ ...conversion, total_events: metric, clicks_without_session: metric });
const windowRows = z.array(counts.extend({ ...conversion, window_key: text }));
const timelineRows = z.array(counts.extend({ bucket_at: text }));
const markRows = z.array(counts.extend({ minutes: metric, started_at: text, mark_reached: z.boolean() }));
const stepRows = z.array(z.object({ position: metric, title: text, views: metric, clicks: metric, drop_off: metric.nullable() }));
const utmRows = z.array(z.object({ ...conversion, utm_source: text, utm_campaign: text, sessions: metric, whatsapp_clicks: metric }));
const historyRows = z.array(z.object({
  id: metric, reset_at: text, reset_by_email: text.nullable(), note: text.nullable(),
  mode: z.enum(["soft", "hard"]), events_deleted: metric.nullable(), undone_at: text.nullable(),
}));
export const overviewRows = z.array(z.object({
  id, name: text, slug: text, platform: z.enum(["facebook", "tiktok", "other"]), status: z.enum(["draft", "live", "paused"]),
  views: metric, whatsapp_clicks: metric, has_active_reset: z.boolean(),
}));

export type SessionCounts = z.infer<typeof counts>;
export type FunnelSummary = z.infer<typeof summaryRow>;
export type FunnelWindow = z.infer<typeof windowRows>[number];
export type FunnelTimeline = z.infer<typeof timelineRows>[number];
export type FunnelMark = z.infer<typeof markRows>[number];
export type FunnelStepStats = z.infer<typeof stepRows>[number];
export type FunnelUtm = z.infer<typeof utmRows>[number];
export type ResetHistory = z.infer<typeof historyRows>[number];
type StatsFunnel = Pick<Funnel, "id" | "name" | "slug" | "status" | "platform" | "stats_reset_at">;

export async function readFunnelStats(funnelId: string, searchParams: unknown) {
  const { supabase } = await requireAdmin();
  if (!id.safeParse(funnelId).success) notFound();

  const funnelResult = await supabase.from("funnels").select("id,name,slug,status,platform,stats_reset_at")
    .eq("id", funnelId).maybeSingle<StatsFunnel>();
  if (funnelResult.error) throw new Error("Could not load this funnel.");
  if (!funnelResult.data) notFound();

  const funnel = funnelResult.data;
  const query = statsQuery.parse(searchParams);
  const includeEarlier = query.all === "1" && !!funnel.stats_reset_at;
  const now = new Date();
  const base = { p_funnel_id: funnel.id, p_ignore_reset: includeEarlier };
  const [marks, windows, resets] = await Promise.all([
    supabase.rpc("funnel_since_reset_minutes", base),
    supabase.rpc("funnel_windows", base),
    supabase.from("funnel_resets").select("id,reset_at,reset_by_email,note,mode,events_deleted,undone_at")
      .eq("funnel_id", funnel.id).order("id", { ascending: false }),
  ]);
  if (marks.error || windows.error || resets.error) throw new Error("Could not load analytics.");

  const firstMinutes = markRows.parse(marks.data);
  const period = statsPeriod(query.range, now, firstMinutes[0]?.started_at, includeEarlier ? null : funnel.stats_reset_at);
  const buckets = timelineOptions(query.range, period.start, period.to, query.bucket);
  const range = { ...base, p_from: period.from.toISOString(), p_to: period.to.toISOString() };
  const [summary, steps, utm, timeline] = await Promise.all([
    supabase.rpc("funnel_summary", range).single(),
    supabase.rpc("funnel_step_stats", range),
    supabase.rpc("funnel_utm_breakdown", range),
    buckets.selected
      ? supabase.rpc("funnel_timeline", { ...range, p_bucket: buckets.selected })
      : null,
  ]);
  if (summary.error || steps.error || utm.error || (timeline?.error && timeline.error.code !== "PT422")) {
    throw new Error("Could not load analytics for this range.");
  }

  return {
    funnel, query, includeEarlier, period, buckets, summary: summaryRow.parse(summary.data),
    steps: stepRows.parse(steps.data), utm: utmRows.parse(utm.data),
    timeline: timelineRows.parse(timeline?.data ?? []), timelineLimited: !buckets.selected || !!timeline?.error,
    windows: windowRows.parse(windows.data), marks: firstMinutes, resets: historyRows.parse(resets.data),
  };
}
