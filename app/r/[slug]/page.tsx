import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { readPublicReference, recordReferenceEvent } from "@/lib/reference/public";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const reference = await readPublicReference(slug);
  return { title: reference?.name ?? "Reference", robots: { index: false, follow: false } };
}

export default async function PublicReferencePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const reference = await readPublicReference(slug);
  if (!reference) notFound();
  await recordReferenceEvent(reference.id, "view");
  const icon = reference.platform === "whatsapp" ? "whatsapp" : reference.platform === "messenger" ? "messenger" : "link";
  const color = reference.platform === "whatsapp" ? "text-emerald-700" : reference.platform === "messenger" ? "text-blue-700" : "text-slate-800";
  const label = reference.platform === "whatsapp" ? "Open WhatsApp" : reference.platform === "messenger" ? "Open Messenger" : "Open link";

  return <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_50%_0%,#e5f5ef,transparent_32rem)] bg-slate-50 px-4 py-8 text-slate-950">
    <section aria-labelledby="reference-title" className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-900/5 sm:p-9">
      <h1 id="reference-title" className="text-2xl font-bold tracking-tight sm:text-3xl">{reference.name}</h1>
      <p className="mt-2 text-sm text-slate-600">Tap an icon to continue</p>
      <div className="mt-7 grid grid-cols-4 gap-3 sm:grid-cols-5 sm:gap-4">
        {Array.from({ length: reference.icon_count }, (_, index) => <a key={index} href={`/api/ref/${encodeURIComponent(reference.slug)}`}
          aria-label={`${label} ${index + 1}`} title={label}
          className="grid aspect-square place-items-center rounded-2xl border border-slate-200 bg-slate-50 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
          <Icon name={icon} className={`size-9 ${color} sm:size-11`} />
        </a>)}
      </div>
      <p className="mt-6 text-xs text-slate-500">{reference.platform === "whatsapp" ? "Continue in WhatsApp" : reference.platform === "messenger" ? "Continue in Messenger" : "Continue to the destination"}</p>
    </section>
  </main>;
}
