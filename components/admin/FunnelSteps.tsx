import { deleteEntry, moveStep, saveStep, setMedia } from "@/app/admin/(protected)/actions";
import type { MediaKind } from "@/lib/admin/media";
import { safeMediaUrl } from "@/lib/funnel/validation";
import type { FunnelStep } from "@/lib/types";
import { Icon } from "../Icon";
import { AdminForm } from "./AdminForm";
import { MediaUpload } from "./MediaUpload";
import { button, dangerButton, disclosure, input, label, panel, primaryButton } from "./styles";

function StepForm({ funnelId, step }: { funnelId: string; step?: FunnelStep }) {
  return (
    <AdminForm action={saveStep} successText={step ? "Step saved." : "Step added."} reset={!step}>
      <input name="funnelId" type="hidden" value={funnelId} />
      <input name="stepId" type="hidden" value={step?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label + " sm:col-span-2"}>Title
          <input name="title" className={input} defaultValue={step?.title} maxLength={200} required />
        </label>
        <label className={label + " sm:col-span-2"}>Body
          <textarea name="body" rows={4} maxLength={20_000} className={input} defaultValue={step?.body} />
        </label>
        <label className={label}>Link URL
          <input name="linkUrl" type="url" className={input} defaultValue={step?.link_url ?? ""} />
        </label>
        <label className={label}>Link label
          <input name="linkLabel" className={input} defaultValue={step?.link_label ?? ""} maxLength={100} />
        </label>
        <label className={label}>Button label
          <input name="buttonLabel" className={input} defaultValue={step?.button_label ?? ""} maxLength={100} />
        </label>
        {step ? (
          <label className="self-center text-sm font-medium text-slate-800">
            <input key={String(step.is_last)} name="isLast" type="checkbox" defaultChecked={step.is_last} className="me-2 h-4 w-4" />
            Final step
          </label>
        ) : <input name="isLast" type="hidden" value="true" />}
      </div>
      <button className={primaryButton + " mt-4 w-full sm:w-auto"} type="submit">{step ? "Save step" : "Add step"}</button>
    </AdminForm>
  );
}

export function StepMedia({ step, kind }: { step: FunnelStep; kind: MediaKind }) {
  const url = kind === "audio" ? step.audio_url : step.video_url;
  const playableUrl = safeMediaUrl(url);
  const confirmReplacement = url ? "Replace the current " + kind + "? An unused file in this bucket will be deleted." : undefined;
  return (
    <div className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="flex items-center gap-2 font-semibold capitalize"><Icon name={kind} />{kind}</h3>
        {playableUrl && <a href={playableUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-blue-700 underline">Open current file</a>}
      </div>
      {playableUrl && (kind === "video"
        ? <video src={playableUrl} controls playsInline preload="none" className="aspect-video w-full rounded-xl bg-slate-950" />
        : <audio src={playableUrl} controls preload="none" className="w-full" />)}
      <MediaUpload funnelId={step.funnel_id} stepId={step.id} kind={kind} confirmReplacement={confirmReplacement} />
      <AdminForm action={setMedia} successText={"The " + kind + " URL was saved."} confirm={confirmReplacement} reset>
        <input name="funnelId" type="hidden" value={step.funnel_id} />
        <input name="stepId" type="hidden" value={step.id} />
        <input name="kind" type="hidden" value={kind} />
        <input name="intent" type="hidden" value="external" />
        <label className={label}>Or use an external HTTPS URL
          <input name="url" type="url" placeholder="https://" required className={input} />
        </label>
        <button className={button + " mt-2"} type="submit">Save URL</button>
      </AdminForm>
      {url && (
        <AdminForm action={setMedia} successText={"The " + kind + " was removed."} confirm={"Remove this " + kind + "?"}>
          <input name="funnelId" type="hidden" value={step.funnel_id} />
          <input name="stepId" type="hidden" value={step.id} />
          <input name="kind" type="hidden" value={kind} />
          <input name="intent" type="hidden" value="remove" />
          <button className={dangerButton} type="submit">Remove {kind}</button>
        </AdminForm>
      )}
    </div>
  );
}

export function FunnelSteps({ funnelId, steps }: { funnelId: string; steps: FunnelStep[] }) {
  return (
    <section className="space-y-3" aria-labelledby="steps">
      <h2 id="steps" className="scroll-mt-[calc(8rem+env(safe-area-inset-top))] text-xl font-bold tracking-tight">Steps</h2>
      <p className="text-sm text-slate-600">The last position is always the final step. Adding a step makes it the new final step.</p>
      <details open={steps.length === 0} className={panel}>
        <summary className={disclosure}>Add a step</summary>
        <div className="pt-4"><StepForm funnelId={funnelId} /></div>
      </details>
      {steps.map((step, index) => (
        <div key={step.id} className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="break-words font-semibold">{step.position}. {step.title}</h3>
              {step.is_last && <p className="text-sm text-slate-600">Final step</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {([-1, 1] as const).map((direction) => (
                <AdminForm key={direction} action={moveStep} successText="Step order updated.">
                  <input name="funnelId" type="hidden" value={funnelId} />
                  <input name="stepId" type="hidden" value={step.id} />
                  <input name="direction" type="hidden" value={direction} />
                  <button type="submit" className={button}
                    disabled={direction < 0 ? index === 0 : index === steps.length - 1}
                    aria-label={"Move " + step.title + (direction < 0 ? " up" : " down")}>
                    {direction < 0 ? "Up" : "Down"}
                  </button>
                </AdminForm>
              ))}
              <AdminForm action={deleteEntry} successText="Step deleted." confirm={"Delete “" + step.title + "” and its unused media?"}>
                <input name="target" type="hidden" value="step" />
                <input name="funnelId" type="hidden" value={funnelId} />
                <input name="stepId" type="hidden" value={step.id} />
                <button type="submit" className={dangerButton} aria-label={"Delete step " + step.title}>Delete</button>
              </AdminForm>
            </div>
          </div>
          <details className="mt-3">
            <summary className={disclosure}>Edit step and media</summary>
            <div className="space-y-5 pt-3">
              <StepForm funnelId={funnelId} step={step} />
              <div className="grid gap-3 sm:grid-cols-2">
                <StepMedia step={step} kind="audio" />
                <StepMedia step={step} kind="video" />
              </div>
            </div>
          </details>
        </div>
      ))}
    </section>
  );
}
