import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { LeadCaptureForm } from "@/components/reference/LeadCaptureForm";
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
  if (reference.platform === "lead_form") {
    return <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_50%_0%,#e5f5ef,transparent_32rem)] bg-slate-50 px-4 py-8 text-slate-950">
      <section aria-labelledby="reference-title" className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
        <h1 id="reference-title" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">{reference.name}</h1>
        <p className="mt-3 whitespace-pre-line text-center text-sm leading-6 text-slate-700">{reference.description}</p>
        <LeadCaptureForm slug={reference.slug} privacyUrl={reference.privacy_url!} />
      </section>
    </main>;
  }
  if (reference.platform === "business_info") {
    return <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_50%_0%,#e5f5ef,transparent_32rem)] bg-slate-50 px-4 py-8 text-slate-950">
      <section aria-labelledby="reference-title" className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-800">About us</p>
        <h1 id="reference-title" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{reference.name}</h1>
        <p className="mt-5 whitespace-pre-line text-base leading-7 text-slate-700">{reference.description}</p>
        <a href={`/api/ref/${encodeURIComponent(reference.slug)}`} className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">{reference.cta_label || "Message us"}</a>
        {reference.privacy_url && <p className="mt-4 text-center text-xs text-slate-500"><a href={reference.privacy_url} className="underline">Privacy policy</a></p>}
      </section>
    </main>;
  }
  const image = reference.platform === "whatsapp" ? "/ref-1.webp" : reference.platform === "messenger" ? "/ref-2.png" : null;
  const label = reference.platform === "whatsapp" ? "Open WhatsApp" : reference.platform === "messenger" ? "Open Messenger" : "Open link";

  return <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_50%_0%,#e5f5ef,transparent_32rem)] bg-slate-50 px-4 py-8 text-slate-950">
    <section aria-labelledby="reference-title" className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-900/5 sm:p-9">
      <h1 id="reference-title" className="text-2xl font-bold tracking-tight sm:text-3xl">{reference.name}</h1>
      <p className="mt-2 text-sm text-slate-600">Tap an icon to continue</p>
      <div className="mt-7 grid grid-cols-4 gap-3 sm:grid-cols-5 sm:gap-4">
        {Array.from({ length: reference.icon_count }, (_, index) => <a key={index} href={`/api/ref/${encodeURIComponent(reference.slug)}`}
          aria-label={`${label} ${index + 1}`} title={label}
          className="grid aspect-square place-items-center rounded-2xl border border-slate-200 bg-slate-50 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
          {image ? <Image src={image} alt="" width={56} height={56} className="size-12 object-contain sm:size-14" />
            : <Icon name="link" className="size-9 text-slate-800 sm:size-11" />}
        </a>)}
      </div>
      <p className="mt-6 text-xs text-slate-500">{reference.platform === "whatsapp" ? "Continue in WhatsApp" : reference.platform === "messenger" ? "Continue in Messenger" : "Continue to the destination"}</p>
    </section>
  </main>;
}
