import { z } from "zod";
import { missingUtmTermColumn, readUtmParams } from "@/lib/funnel/attribution";
import { funnelSlug, referrer, sessionId } from "@/lib/funnel/validation";
import { funnelDirection, funnelMessages } from "@/lib/i18n";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { Contact, Funnel, FunnelLanguage } from "@/lib/types";

const responseHeaders = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
const whatsappText = z.string().transform((text) => text.slice(0, 300));
type ContactDestination = Pick<Contact, "whatsapp_number" | "weight">;

function errorPage(language: FunnelLanguage, status: 404 | 503, reason: "notFound" | "notConfigured" | "noContact" | "tryLater") {
  const messages = funnelMessages[language];
  const title = reason === "notConfigured" ? messages.notConfigured : messages.unavailable;
  const detail = reason === "notConfigured" ? messages.tryLater : messages[reason];
  // Content comes from static translations only.
  return new Response(`<!doctype html>
<html lang="${language}" dir="${funnelDirection(language)}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>html{background:#f8fafc;color:#0f172a;font:1rem/1.6 system-ui,sans-serif}main{max-width:30rem;margin:3rem auto;padding:0 1rem}h1{font-size:1.5rem}</style>
</head><body><main><h1>${title}</h1><p>${detail}</p></main></body></html>`, {
    status,
    headers: { ...responseHeaders, "Content-Type": "text/html; charset=utf-8" },
  });
}

function pickContact(contacts: ContactDestination[]) {
  let draw = Math.random() * contacts.reduce((total, contact) => total + contact.weight, 0);
  for (const contact of contacts) {
    draw -= contact.weight;
    if (draw < 0) return contact;
  }
  return contacts.at(-1);
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!funnelSlug.safeParse(slug).success) return errorPage("en", 404, "notFound");

  const supabase = createServiceRoleClient();
  if (!supabase) return errorPage("en", 503, "notConfigured");

  const { data: funnel, error: funnelError } = await supabase.from("funnels")
    .select("id, language, status").eq("slug", slug).maybeSingle<Pick<Funnel, "id" | "language" | "status">>();
  if (funnelError) return errorPage("en", 503, "tryLater");
  if (!funnel || funnel.status !== "live") return errorPage(funnel?.language ?? "en", 404, "notFound");

  const { data: contacts, error: contactError } = await supabase.from("contacts")
    .select("whatsapp_number, weight").eq("funnel_id", funnel.id).eq("active", true);
  if (contactError) return errorPage(funnel.language, 503, "tryLater");

  const contact = pickContact(contacts);
  if (!contact) return errorPage(funnel.language, 503, "noContact");

  const query = new URL(request.url).searchParams;
  const sid = sessionId.safeParse(query.get("sid"));
  const firstReferrer = referrer.safeParse(query.get("referrer") ?? undefined);
  const destination = new URL(`https://wa.me/${contact.whatsapp_number}`);
  const text = whatsappText.safeParse(query.get("text"));
  if (text.success) destination.searchParams.set("text", text.data);

  try {
    const analytics = {
      ...readUtmParams(query),
      funnel_id: funnel.id,
      session_id: sid.success ? sid.data : null,
      type: "whatsapp_click",
      referrer: firstReferrer.success ? firstReferrer.data : undefined,
      user_agent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    };
    const signal = AbortSignal.timeout(1000);
    const { error } = await supabase.from("events").insert(analytics).abortSignal(signal);
    if (analytics.utm_term && missingUtmTermColumn(error)) {
      delete analytics.utm_term;
      await supabase.from("events").insert(analytics).abortSignal(signal);
    }
  } catch {
    // Analytics is best effort. The contact redirect still works if logging fails.
  }

  return new Response(null, { status: 302, headers: { ...responseHeaders, Location: destination.href } });
}
