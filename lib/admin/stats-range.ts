import { z } from "zod";

export const statsZone = "Asia/Karachi";
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
export const statsRanges = {
  "5m": { label: "Last 5 min", duration: 5 * minute, bucket: "1m" },
  "1h": { label: "Last hour", duration: hour, bucket: "1m" },
  "6h": { label: "Last 6 hours", duration: 6 * hour, bucket: "15m" },
  today: { label: "Today", duration: null, bucket: "1h" },
  "24h": { label: "Last 24 hours", duration: day, bucket: "1h" },
  "7d": { label: "Last 7 days", duration: 7 * day, bucket: "1d" },
  "30d": { label: "Last 30 days", duration: 30 * day, bucket: "1d" },
  "since-reset": { label: "Since reset", duration: null, bucket: null },
} as const;

export const statsBuckets = {
  "1m": { label: "1 minute", duration: minute },
  "5m": { label: "5 minutes", duration: 5 * minute },
  "15m": { label: "15 minutes", duration: 15 * minute },
  "1h": { label: "1 hour", duration: hour },
  "1d": { label: "1 day", duration: day },
} as const;

export const maxStatsBuckets = 400;
type StatsRange = keyof typeof statsRanges;
type StatsBucket = keyof typeof statsBuckets;
export const statsQuery = z.object({
  range: z.enum(statsRangesKeys()).catch("24h"),
  bucket: z.enum(statsBucketKeys()).optional().catch(undefined),
  all: z.literal("1").optional().catch(undefined),
});

function statsRangesKeys() {
  return Object.keys(statsRanges) as StatsRange[];
}
function statsBucketKeys() {
  return Object.keys(statsBuckets) as StatsBucket[];
}

const localDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: statsZone, year: "numeric", month: "2-digit", day: "2-digit", timeZoneName: "longOffset",
});
const displayDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeStyle: "short", timeZone: statsZone,
});
const displayClock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit", minute: "2-digit", timeZone: statsZone,
});

export function statsDate(value: string | Date) {
  return displayDate.format(new Date(value));
}
export function statsClock(value: string) {
  return displayClock.format(new Date(value));
}

export function karachiMidnight(now: Date) {
  const parts = Object.fromEntries(localDate.formatToParts(now).map(({ type, value }) => [type, value]));
  const midnight = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  const offset = /^GMT([+-])(\d{2}):(\d{2})$/.exec(parts.timeZoneName);
  const offsetMinutes = offset ? (offset[1] === "-" ? -1 : 1) * (Number(offset[2]) * 60 + Number(offset[3])) : 0;
  return new Date(midnight - offsetMinutes * minute);
}

export function statsPeriod(range: StatsRange, now: Date, origin: string | undefined, activeReset: string | null) {
  const spec = statsRanges[range];
  const fallback = now.getTime() - day;
  const from = range === "today" ? karachiMidnight(now).getTime()
    : spec.duration !== null ? now.getTime() - spec.duration
      : origin ? new Date(origin).getTime() : fallback;
  const start = Math.max(from, activeReset ? new Date(activeReset).getTime() : from);
  return { from: new Date(from), start: new Date(start), to: now };
}

export function timelineOptions(range: StatsRange, start: Date, to: Date, requested?: StatsBucket) {
  const duration = Math.max(0, to.getTime() - start.getTime());
  const choices = statsBucketKeys().map((key) => ({
    key, label: statsBuckets[key].label, allowed: Math.ceil(duration / statsBuckets[key].duration) <= maxStatsBuckets,
  }));
  const allowed = (key: StatsBucket | undefined | null) => choices.find((choice) => choice.key === key && choice.allowed)?.key;
  const preferred = statsRanges[range].bucket ?? (duration <= hour ? "1m" : duration <= 6 * hour ? "15m" : duration <= day ? "1h" : "1d");
  const selected = allowed(requested) ?? allowed(preferred) ?? choices.find((choice) => choice.allowed)?.key;
  return { choices, selected };
}
