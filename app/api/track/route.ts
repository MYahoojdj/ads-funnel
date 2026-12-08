import { isIP } from "node:net";
import { missingUtmTermColumn } from "@/lib/funnel/attribution";
import { trackingEvent } from "@/lib/funnel/validation";
import { createAnonServerClient } from "@/lib/supabase/server";

const windowMs = 60_000;
const limit = 60;
const maxTrackedIps = 10_000;
const requests = new Map<string, number>();
let resetAt = 0;

function allowRequest(request: Request) {
  // Best effort on serverless: each instance keeps its own counters.
  const now = Date.now();
  if (now >= resetAt) {
    requests.clear();
    resetAt = now + windowMs;
  }

  const forwarded = request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
  const ip = forwarded && isIP(forwarded) ? forwarded : "unknown";
  const count = requests.get(ip) ?? 0;
  if (count >= limit || (!count && requests.size >= maxTrackedIps)) return false;

  requests.set(ip, count + 1);
  return true;
}

export async function POST(request: Request) {
  if (!allowRequest(request)) {
    return new Response(null, { status: 429, headers: { "Retry-After": "60" } });
  }

  const payload: unknown = await request.json().catch(() => null);
  const parsed = trackingEvent.safeParse(payload);
  if (!parsed.success) return new Response(null, { status: 400 });

  const supabase = await createAnonServerClient();
  if (!supabase) return new Response(null, { status: 503 });

  const { funnel_slug, ...event } = parsed.data;
  const { data: funnel, error: lookupError } = await supabase.from("funnels").select("id")
    .eq("slug", funnel_slug).eq("status", "live").maybeSingle();
  if (lookupError) return new Response(null, { status: 503 });
  if (!funnel) return new Response(null, { status: 204 });

  const analytics = {
    ...event,
    funnel_id: funnel.id,
    user_agent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
  };
  let { error } = await supabase.from("events").insert(analytics);
  if (analytics.utm_term && missingUtmTermColumn(error)) {
    delete analytics.utm_term;
    ({ error } = await supabase.from("events").insert(analytics));
  }

  // The funnel may have been paused or deleted since lookup.
  const insertedOrHidden = !error || error.code === "42501" || error.code === "23503";
  return new Response(null, { status: insertedOrHidden ? 204 : 503 });
}
