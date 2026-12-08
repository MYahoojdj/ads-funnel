import Link from "next/link";
import { redirect } from "next/navigation";
import { FunnelStepView } from "@/components/funnel/FunnelStepView";
import { readAdminFunnel } from "@/lib/admin/data";
import { findStepIndex } from "@/lib/funnel/public";

export default async function PreviewPage({ params }: { params: Promise<{ id: string; step: string }> }) {
  const { id, step } = await params;
  const funnel = await readAdminFunnel(id);
  const editPath = "/admin/funnels/" + funnel.id;
  const previewPath = editPath + "/preview";
  const index = findStepIndex(funnel, step);
  if (index < 0 && funnel.funnel_steps.length) redirect(previewPath + "/" + funnel.funnel_steps[0].position);

  return (
    <div className="flex min-h-56 flex-col gap-2 [height:calc(100dvh-var(--admin-header-height)-1px-env(safe-area-inset-top)-0.75rem-max(1.5rem,env(safe-area-inset-bottom)))]">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950 sm:text-sm">
        <span><strong>Preview</strong> · Tracking and the WhatsApp button are disabled.</span>
        <Link href={editPath} className="font-semibold underline" prefetch={false}>Back to editor</Link>
      </div>
      {index < 0 ? <p className="py-6 text-slate-700">Add a step to preview this funnel.</p> :
        <FunnelStepView funnel={funnel} index={index} previewPath={previewPath} />}
    </div>
  );
}
