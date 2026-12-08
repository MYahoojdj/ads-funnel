import Link from "next/link";
import { AdminForm } from "@/components/admin/AdminForm";
import { Dropdown } from "@/components/admin/Dropdown";
import { ShareFunnel } from "@/components/admin/ShareFunnel";
import { ResetDialog } from "@/components/admin/ResetDialog";
import { StatsFirstMinutes, StatsHistory, StatsSteps, StatsSummary, StatsTimeline, StatsUtm, StatsWindows } from "@/components/admin/StatsPanels";
import { StatsLive } from "@/components/admin/StatsLive";
import { button, panel, primaryButton } from "@/components/admin/styles";
import { readFunnelStats } from "@/lib/admin/stats";
import { maxStatsBuckets, statsClock, statsDate, statsRanges, statsZone } from "@/lib/admin/stats-range";
import { requireAdmin } from "@/lib/auth/admin";
import { undoReset } from "./actions";

export default async function FunnelStatsPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const { id } = await params;
  const stats = await readFunnelStats(id, await searchParams);
  const { funnel, query, includeEarlier, period } = stats;
  const editPath = "/admin/funnels/" + funnel.id;
  const statsPath = editPath + "/stats";
  const latest = stats.resets[0];
  const canUndo = latest?.mode === "soft" && !latest.undone_at && latest.reset_at === funnel.stats_reset_at;
  const sinceLabel = funnel.stats_reset_at && !includeEarlier ? "Since reset" : "All time";
  const resetView = statsPath + "?" + new URLSearchParams({
    range: query.range, ...(query.bucket ? { bucket: query.bucket } : {}),
  });

  return (
    <div className="space-y-6">
      <Link href={editPath} className="text-sm font-semibold text-blue-700 underline">Back to editor</Link>
      <header className={panel + " flex flex-wrap items-center justify-between gap-3"}>
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight [overflow-wrap:anywhere]">{funnel.name} analytics</h1>
          <p className="mt-1 text-sm text-slate-600">{statsZone} · Updated <time dateTime={period.to.toISOString()}>{statsClock(period.to.toISOString())}</time></p>
        </div>
        <div className="flex flex-wrap items-center gap-3"><ShareFunnel funnel={funnel} /><StatsLive /><ResetDialog funnelId={funnel.id} slug={funnel.slug} /></div>
      </header>

      {funnel.stats_reset_at && (
        <section aria-label="Analytics reset" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
          <div>
            <p className="font-semibold">Stats counted since <time dateTime={funnel.stats_reset_at}>{statsDate(funnel.stats_reset_at)}</time></p>
            {includeEarlier && <p className="text-sm text-slate-700">Showing all retained events.</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link prefetch={false} href={statsPath + (includeEarlier ? "?range=since-reset" : "?range=since-reset&all=1")} className={button}>
              {includeEarlier ? "Respect reset" : "View all-time"}
            </Link>
            {canUndo && <AdminForm action={undoReset} successText="Analytics reset undone." returnTo={includeEarlier ? resetView : undefined}>
              <input name="funnelId" value={funnel.id} type="hidden" />
              <button type="submit" className={button}>Undo reset</button>
            </AdminForm>}
          </div>
        </section>
      )}

      <nav aria-label="Analytics date range" className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1">
        {Object.entries(statsRanges).map(([key, range]) => {
          const active = key === query.range;
          const url = new URLSearchParams({ range: key, ...(includeEarlier ? { all: "1" } : {}) });
          return (
            <Link key={key} href={statsPath + "?" + url} prefetch={false} aria-current={active ? "page" : undefined}
              className={(active ? primaryButton : button) + " shrink-0 whitespace-nowrap"}>
              {key === "since-reset" ? sinceLabel : range.label}
            </Link>
          );
        })}
      </nav>

      <StatsSummary summary={stats.summary} timeline={stats.timeline} />
      <StatsWindows windows={stats.windows} sinceLabel={sinceLabel} />
      <StatsSteps steps={stats.steps} stepOneViews={stats.summary.views} />

      <section aria-labelledby="timeline" className={panel}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="timeline" className="text-xl font-semibold">Timeline</h2>
            <p className="mt-1 text-sm text-slate-600">
              <time dateTime={period.start.toISOString()}>{statsDate(period.start)}</time> to <time dateTime={period.to.toISOString()}>{statsDate(period.to)}</time>
            </p>
          </div>
          <form method="get" action={statsPath} className="flex w-full items-end gap-2 sm:w-auto">
            <input type="hidden" name="range" value={query.range} />
            {includeEarlier && <input type="hidden" name="all" value="1" />}
            <Dropdown label="Bucket size" name="bucket" className="min-w-32 flex-1" defaultValue={stats.buckets.selected}
              key={stats.buckets.selected} disabled={!stats.buckets.selected}
              options={stats.buckets.choices.map((choice) => ({ value: choice.key, label: choice.label, disabled: !choice.allowed }))} />
            <button type="submit" className={button} disabled={!stats.buckets.selected}>Apply</button>
          </form>
        </div>
        {stats.timelineLimited ? <p className="text-sm text-slate-600">Choose a shorter range or a larger bucket size. The timeline supports up to {maxStatsBuckets} buckets.</p> :
          <StatsTimeline buckets={stats.timeline} />}
      </section>

      <StatsFirstMinutes marks={stats.marks} />
      <StatsUtm rows={stats.utm} />
      <StatsHistory rows={stats.resets} />
    </div>
  );
}
