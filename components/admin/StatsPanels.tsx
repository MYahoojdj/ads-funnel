import type { ReactNode } from "react";
import type {
  FunnelMark, FunnelStepStats, FunnelSummary, FunnelTimeline, FunnelUtm, FunnelWindow, ResetHistory, SessionCounts,
} from "@/lib/admin/stats";
import { statsDate } from "@/lib/admin/stats-range";
import { Icon } from "../Icon";
import { panel } from "./styles";

const integer = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const percentage = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 2 });
const number = (value: number) => integer.format(value);
const percent = (value: number | null) => value === null ? "—" : percentage.format(value / 100);
const windowLabels: Record<string, string> = {
  "5m": "5 min", "10m": "10 min", "15m": "15 min", "30m": "30 min", "60m": "60 min",
  "3h": "3 hours", "6h": "6 hours", "12h": "12 hours", "24h": "24 hours", "7d": "7 days", "30d": "30 days",
};
const tableHeader = "whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left font-semibold text-slate-700";
const cell = "px-3 py-2.5 align-top tabular-nums";
const tableRow = "border-b border-slate-100 last:border-0";

function MetricLabel({ text }: { text: string }) {
  return text.startsWith("WhatsApp")
    ? <span className="inline-flex items-center gap-1"><Icon name="whatsapp" className="size-4 text-emerald-700" />{text}</span>
    : text;
}

function StatsTable({ headings, rows }: { headings: string[]; rows: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full text-left text-sm">
        <thead><tr>{headings.map((heading) => <th scope="col" key={heading} className={tableHeader}><MetricLabel text={heading} /></th>)}</tr></thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

function WindowCard({ row, sinceLabel }: { row: FunnelWindow; sinceLabel: string }) {
  return (
    <li className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h3 className="font-semibold">{windowLabels[row.window_key] ?? sinceLabel}</h3>
      <dl className="mt-2 space-y-1 text-sm">
        {[
          ["Views", number(row.views)], ["Last step", number(row.reached_last_step)],
          ["WhatsApp", number(row.whatsapp_clicks)], ["Conversion", percent(row.conversion_rate)],
        ].map(([name, value]) => (
          <div key={name} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <dt className="text-slate-600"><MetricLabel text={name} /></dt><dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

export function StatsWindows({ windows, sinceLabel }: { windows: FunnelWindow[]; sinceLabel: string }) {
  const featured = ["5m", "10m", "30m", "60m"];
  return (
    <section aria-labelledby="live-windows" className="space-y-3">
      <h2 id="live-windows" className="text-xl font-semibold">Live windows</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {windows.filter((row) => featured.includes(row.window_key)).map((row) => (
          <WindowCard key={row.window_key} row={row} sinceLabel={sinceLabel} />
        ))}
      </ul>
      <ul aria-label="More rolling windows" className="flex gap-2 overflow-x-auto pb-2 [&>li]:min-w-40 [&>li]:flex-1">
        {windows.filter((row) => !featured.includes(row.window_key)).map((row) => (
          <WindowCard key={row.window_key} row={row} sinceLabel={sinceLabel} />
        ))}
      </ul>
    </section>
  );
}

export function StatsSummary({ summary, timeline = [] }: { summary: FunnelSummary; timeline?: FunnelTimeline[] }) {
  return (
    <section aria-labelledby="stats-summary" className="space-y-3">
      <h2 id="stats-summary" className="text-xl font-semibold">Summary</h2>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([
          ["Sessions", number(summary.views), timeline.map((point) => point.views)],
          ["Reached last step", number(summary.reached_last_step), timeline.map((point) => point.reached_last_step)],
          ["WhatsApp clicks", number(summary.whatsapp_clicks), timeline.map((point) => point.whatsapp_clicks)],
          ["Conversion rate", percent(summary.conversion_rate), timeline.map((point) => point.views ? Math.min(100, point.whatsapp_clicks / point.views * 100) : 0)],
        ] as const).map(([title, value, trend]) => (
          <div key={title} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <dt className="text-sm text-slate-700"><MetricLabel text={title} /></dt><dd className="mt-1 text-2xl font-bold tracking-tight tabular-nums [overflow-wrap:anywhere]">{value}</dd>
            <MetricTrend data={trend} />
          </div>
        ))}
      </dl>
      <p className="text-sm text-slate-600">{summary.total_events ? number(summary.total_events) + " total events in this range." : "No events in this range."}</p>
      {summary.clicks_without_session > 0 && <p className="text-sm text-slate-600">{number(summary.clicks_without_session)} WhatsApp clicks had no session ID and are excluded from the conversion rate.</p>}
    </section>
  );
}

function MetricTrend({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const size = Math.ceil(data.length / 20);
  const points = Array.from({ length: Math.ceil(data.length / size) }, (_, index) => Math.max(...data.slice(index * size, (index + 1) * size)));
  const max = Math.max(1, ...points);
  return <div className="mt-3 flex h-7 items-end gap-px" aria-hidden>{points.map((point, index) => <span key={index} className="min-w-0 flex-1 rounded-t-sm bg-teal-600/65" style={{ height: Math.max(6, point / max * 100) + "%" }} />)}</div>;
}

export function StatsSteps({ steps, stepOneViews }: { steps: FunnelStepStats[]; stepOneViews: number }) {
  return (
    <section aria-labelledby="step-stats" className={panel}>
      <h2 id="step-stats" className="mb-3 text-xl font-semibold">Step funnel</h2>
      {steps.length > 0 && <ol className="mb-5 space-y-3" aria-label="Step drop-off chart">
        {steps.map((step) => {
          const share = stepOneViews ? Math.min(100, step.views / stepOneViews * 100) : 0;
          return <li key={step.position} className="grid gap-1.5">
            <div className="flex justify-between gap-3 text-sm"><span className="font-semibold [overflow-wrap:anywhere]">{step.position}. {step.title}</span><span className="shrink-0 tabular-nums text-slate-700">{number(step.views)} sessions</span></div>
            <div aria-hidden className="h-2.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-700" style={{ width: share + "%" }} /></div>
          </li>;
        })}
      </ol>}
      {steps.length ? <StatsTable headings={["Step", "View sessions", "Click sessions", "Share of step 1", "Drop-off"]} rows={
        steps.map((step) => {
          const share = stepOneViews ? (step.views / stepOneViews) * 100 : null;
          return (
            <tr key={step.position} className={tableRow}>
              <th scope="row" className={cell + " min-w-32 text-left font-medium"}>{step.position}. {step.title}</th>
              <td className={cell}>{number(step.views)}</td><td className={cell}>{number(step.clicks)}</td>
              <td className={cell + " min-w-32"}>
                <span className="text-xs text-slate-600">{percent(share)}</span>
                <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: Math.min(share ?? 0, 100) + "%" }} />
                </div>
              </td>
              <td className={cell}>{percent(step.drop_off)}</td>
            </tr>
          );
        })
      } /> : <p className="text-sm text-slate-600">No steps have been added.</p>}
    </section>
  );
}

const chartSeries = [
  { key: "views", label: "Step 1", color: "bg-blue-600" },
  { key: "reached_last_step", label: "Last step", color: "bg-teal-600" },
  { key: "whatsapp_clicks", label: "WhatsApp", color: "bg-amber-500" },
] as const satisfies readonly { key: keyof SessionCounts; label: string; color: string }[];

export function StatsTimeline({ buckets }: { buckets: FunnelTimeline[] }) {
  if (!buckets.length) return <p className="text-sm text-slate-600">No timeline buckets yet.</p>;
  const scale = Math.max(1, ...buckets.flatMap((row) => chartSeries.map(({ key }) => row[key])));
  return (
    <>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-700">
        {chartSeries.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-1.5"><span className={"h-2.5 w-2.5 rounded-sm " + color} /><MetricLabel text={label} /></li>
        ))}
      </ul>
      <div className="overflow-x-auto" aria-hidden="true">
        <div className="grid h-32 items-end gap-1 border-b border-slate-300 bg-slate-50 px-1"
          style={{ gridTemplateColumns: "repeat(" + buckets.length + ", minmax(3px, 1fr))" }}>
          {buckets.map((row) => (
            <div key={row.bucket_at} className="flex h-full items-end gap-px" title={
              statsDate(row.bucket_at) + " · " + chartSeries.map(({ key, label }) => label + ": " + number(row[key])).join(" · ")
            }>
              {chartSeries.map(({ key, color }) => (
                <div key={key} className={"flex-1 rounded-t-sm " + color} style={{ height: (row[key] / scale) * 100 + "%" }} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between gap-2 text-xs text-slate-600">
        <time dateTime={buckets[0].bucket_at}>{statsDate(buckets[0].bucket_at)}</time>
        {buckets.length > 1 && <time dateTime={buckets[buckets.length - 1].bucket_at}>{statsDate(buckets[buckets.length - 1].bucket_at)}</time>}
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer py-2 text-sm font-semibold text-blue-700">View bucket counts</summary>
        <StatsTable headings={["Bucket start", "Step 1", "Last step", "WhatsApp"]} rows={
          buckets.map((row) => (
            <tr key={row.bucket_at} className={tableRow}>
              <th scope="row" className={cell + " whitespace-nowrap text-left font-medium"}><time dateTime={row.bucket_at}>{statsDate(row.bucket_at)}</time></th>
              {chartSeries.map(({ key }) => <td className={cell} key={key}>{number(row[key])}</td>)}
            </tr>
          ))
        } />
      </details>
    </>
  );
}

function markLabel(minutes: number) {
  if (minutes < 60) return minutes + " min";
  if (minutes >= 1440) return minutes === 1440 ? "1 day" : minutes / 1440 + " days";
  return minutes / 60 + " h";
}

export function StatsFirstMinutes({ marks }: { marks: FunnelMark[] }) {
  return (
    <section aria-labelledby="first-minutes" className={panel}>
      <h2 id="first-minutes" className="text-xl font-semibold">First minutes</h2>
      {marks.length ? <>
        <p className="my-3 text-sm text-slate-600">Cumulative from <time dateTime={marks[0].started_at}>{statsDate(marks[0].started_at)}</time>. Future marks show a dash.</p>
        <div className="max-h-80 overflow-auto">
          <StatsTable headings={["Elapsed", "Step 1", "Last step", "WhatsApp"]} rows={
            marks.map((row) => (
              <tr className={tableRow} key={row.minutes}>
                <th scope="row" className={cell + " text-left font-medium"}>{markLabel(row.minutes)}</th>
                {chartSeries.map(({ key }) => <td className={cell} key={key}>{row.mark_reached ? number(row[key]) : "—"}</td>)}
              </tr>
            ))
          } />
        </div>
      </> : <p className="mt-2 text-sm text-slate-600">This table starts with the first event or an analytics reset.</p>}
    </section>
  );
}

export function StatsUtm({ rows }: { rows: FunnelUtm[] }) {
  return (
    <section aria-labelledby="utm-stats" className={panel}>
      <h2 id="utm-stats" className="mb-3 text-xl font-semibold">UTM breakdown</h2>
      {rows.length ? <StatsTable headings={["Source", "Campaign", "Sessions", "WhatsApp", "Conversion"]} rows={
        rows.map((row) => (
          <tr key={JSON.stringify([row.utm_source, row.utm_campaign])} className={tableRow}>
            <th scope="row" className={cell + " max-w-48 break-words text-left font-medium"}>{row.utm_source}</th>
            <td className={cell + " max-w-48 break-words"}>{row.utm_campaign}</td>
            <td className={cell}>{number(row.sessions)}</td><td className={cell}>{number(row.whatsapp_clicks)}</td>
            <td className={cell}>{percent(row.conversion_rate)}</td>
          </tr>
        ))
      } /> : <p className="text-sm text-slate-600">No sessions in this range.</p>}
    </section>
  );
}

export function StatsHistory({ rows }: { rows: ResetHistory[] }) {
  return (
    <section aria-labelledby="reset-history" className={panel}>
      <h2 id="reset-history" className="mb-3 text-xl font-semibold">Reset history</h2>
      {rows.length ? <StatsTable headings={["Time", "Admin email", "Mode", "Note", "Events deleted"]} rows={
        rows.map((row) => (
          <tr key={row.id} className={tableRow}>
            <th scope="row" className={cell + " whitespace-nowrap text-left font-medium"}><time dateTime={row.reset_at}>{statsDate(row.reset_at)}</time></th>
            <td className={cell + " max-w-48 break-words"}>{row.reset_by_email ?? "—"}</td>
            <td className={cell + " whitespace-nowrap"}>{row.mode === "hard" ? "Permanent" : "Soft"}{row.undone_at && " · Undone"}</td>
            <td className={cell + " min-w-28 max-w-60 break-words"}>{row.note ?? "—"}</td>
            <td className={cell}>{row.events_deleted === null ? "—" : number(row.events_deleted)}</td>
          </tr>
        ))
      } /> : <p className="text-sm text-slate-600">No analytics resets yet.</p>}
    </section>
  );
}
