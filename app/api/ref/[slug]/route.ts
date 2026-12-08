import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { recordReferenceEvent, readPublicReference } from "@/lib/reference/public";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" };
const leadRate = new Map<string, { count: number; resetAt: number }>();
const leadFields = z.object({
  fullName: z.string().trim().min(1).max(160),
  whatsappNumber: z.string().transform((value) => value.replace(/\D/g, "")).pipe(z.string().regex(/^[1-9]\d{7,14}$/)),
  consent: z.literal(true),
});

function allowLead(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
  const key = forwarded && isIP(forwarded) ? forwarded : "unknown";
  const now = Date.now();
  if (leadRate.size > 5000) {
    for (const [ip, entry] of leadRate) if (entry.resetAt <= now) leadRate.delete(ip);
  }
  const recent = leadRate.get(key);
  if (!recent || recent.resetAt <= now) {
    leadRate.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (recent.count >= 10) return false;
  recent.count++;
  return true;
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const reference = await readPublicReference(slug);
  if (!reference) return new Response("Reference not found.", { status: 404, headers });
  if (reference.platform === "lead_form") return new Response("This reference collects details through its form.", { status: 405, headers });
  await recordReferenceEvent(reference.id, "click");

  let target: URL;
  if (reference.platform === "business_info" && reference.cta_platform === "whatsapp" && reference.cta_destination) {
    target = new URL(`https://wa.me/${reference.cta_destination}`);
  } else if (reference.platform === "business_info" && reference.cta_destination) {
    try { target = new URL(reference.cta_destination); }
    catch { return new Response("Reference destination is unavailable.", { status: 503, headers }); }
  } else if (reference.destination_kind === "number") target = new URL(`https://wa.me/${reference.destination}`);
  else {
    try { target = new URL(reference.destination ?? ""); }
    catch { return new Response("Reference destination is unavailable.", { status: 503, headers }); }
  }
  if (target.protocol !== "https:") return new Response("Reference destination is unavailable.", { status: 503, headers });
  return NextResponse.redirect(target, { status: 302, headers });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!allowLead(request)) return new Response("Too many attempts. Please try again later.", { status: 429, headers });
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 4096) return new Response("Request is too large.", { status: 413, headers });
  const parsed = leadFields.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response("Check the required fields and try again.", { status: 400, headers });

  const { slug } = await params;
  const reference = await readPublicReference(slug);
  if (!reference || reference.platform !== "lead_form" || !reference.privacy_url) {
    return new Response("Lead form is unavailable.", { status: 404, headers });
  }
  const supabase = createServiceRoleClient();
  if (!supabase) return new Response("Lead form is unavailable.", { status: 503, headers });
  const { error } = await supabase.from("reference_leads").insert({
    reference_id: reference.id,
    full_name: parsed.data.fullName,
    whatsapp_number: parsed.data.whatsappNumber,
    consent: true,
  });
  if (error) return new Response("Your details could not be saved. Please try again.", { status: 503, headers });
  await recordReferenceEvent(reference.id, "click");
  return new Response(null, { status: 204, headers });
}
