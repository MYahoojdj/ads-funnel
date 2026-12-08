import { NextResponse } from "next/server";
import { recordReferenceEvent, readPublicReference } from "@/lib/reference/public";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" };

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const reference = await readPublicReference(slug);
  if (!reference) return new Response("Reference not found.", { status: 404, headers });
  await recordReferenceEvent(reference.id, "click");

  let target: URL;
  if (reference.destination_kind === "number") target = new URL(`https://wa.me/${reference.destination}`);
  else {
    try { target = new URL(reference.destination); }
    catch { return new Response("Reference destination is unavailable.", { status: 503, headers }); }
  }
  if (target.protocol !== "https:") return new Response("Reference destination is unavailable.", { status: 503, headers });
  return NextResponse.redirect(target, { status: 302, headers });
}
