import { BlankFunnelDrawer } from "@/components/admin/BlankFunnelDrawer";
import { FunnelDetailsForm } from "@/components/admin/FunnelDetailsForm";
import { FunnelTemplateGallery } from "@/components/admin/FunnelTemplateGallery";

export default function NewFunnelPage() {
  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Create funnel</h1>
        <BlankFunnelDrawer><FunnelDetailsForm /></BlankFunnelDrawer>
      </header>
      <FunnelTemplateGallery />
    </div>
  );
}
