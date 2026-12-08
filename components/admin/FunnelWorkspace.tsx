"use client";

import Link from "next/link";
import { useId, useOptimistic, useRef, useState, useTransition, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { deleteEntry, saveFunnel, saveStep, setStatus } from "@/app/admin/(protected)/actions";
import { checkFunnelSlug, duplicateStep, saveStepImage, saveStepOrder, uploadFunnelImage } from "@/lib/admin/workspace-actions";
import { reorderSteps } from "@/lib/admin/order";
import { funnelTheme, safeFunnelImageUrl } from "@/lib/funnel/validation";
import { funnelMessages } from "@/lib/i18n";
import type { Contact, Funnel, FunnelStep } from "@/lib/types";
import { Icon } from "../Icon";
import { FunnelFrame } from "../funnel/FunnelFrame";
import { FunnelStepCard, StepActionLabel, funnelBackButton, funnelButtonTextColor, funnelNextButton } from "../funnel/FunnelStepCard";
import { StepGestures } from "../funnel/StepGestures";
import { AdminForm, notifyAdmin } from "./AdminForm";
import { Dropdown } from "./Dropdown";
import { funnelLanguages, funnelStatuses } from "./funnel-options";
import { WorkspaceContacts } from "./WorkspaceContacts";
import { PlatformSelect } from "./FunnelPlatform";
import { StepMedia } from "./FunnelSteps";
import { ShareFunnel } from "./ShareFunnel";
import { Menu, Modal, StatusBadge, Tabs } from "./WorkspaceUI";
import { button, dangerMenuItem, input, label, menuItem, panel, primaryButton } from "./styles";

const sections = ["Steps", "Design", "Contacts", "Settings"];
const swatches = ["#2563eb", "#0f766e", "#7c3aed", "#be185d", "#c2410c", "#0f172a"];
const colors = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const stepFields = [
  ["title", "Title", 200], ["button_label", "Button label", 100],
  ["link_url", "Link URL", 2048], ["link_label", "Link label", 100],
] as const;
type Step = Pick<FunnelStep, "title" | "body" | "button_label" | "link_url" | "link_label" | "audio_url" | "video_url" | "image_url" | "image_alt">;
const blank: Step = { title: "", body: "", button_label: "", link_url: null, link_label: null, audio_url: null, video_url: null, image_url: null, image_alt: null };
type Details = Pick<Funnel, "name" | "slug" | "platform" | "language" | "status"> & { primaryColor: string; logoUrl: string };
const stepView = (step: Step, draft: Partial<Step> | undefined): Step => ({ ...step, ...draft });

export function FunnelWorkspace({ funnel, contacts }: { funnel: Funnel & { funnel_steps: FunnelStep[] }; contacts: Contact[] }) {
  const id = useId();
  const router = useRouter();
  const startPoint = useRef<{ id: string; x: number } | null>(null);
  const dragged = useRef<string | null>(null);
  const [tab, setTab] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Partial<Step>>>({});
  const [detailsDraft, setDetailsDraft] = useState<Partial<Details>>({});
  const [previewOpen, setPreviewOpen] = useState(false);
  const [slugStatus, setSlugStatus] = useState("");
  const [uploading, uploadTransition] = useTransition();
  const [checking, checkTransition] = useTransition();
  const [ordering, orderTransition] = useTransition();
  const [steps, setOrder] = useOptimistic(funnel.funnel_steps);
  const theme = funnelTheme.parse(funnel.theme);
  const details: Details = { ...funnel, primaryColor: theme.primaryColor, logoUrl: theme.logoUrl ?? "", ...detailsDraft };
  const accent = colors.test(details.primaryColor) ? details.primaryColor : theme.primaryColor;
  const current = steps.find((step) => step.id === selected) ?? (selected === "new" ? undefined : steps[0]);
  const key = current?.id ?? "new";
  const draft = stepView(current ?? blank, drafts[key]);
  const dirty = Object.keys(detailsDraft).length > 0 || Object.keys(drafts).length > 0;
  const editorForm = tab === 0 ? id + "-step" : id + "-details";
  const editPath = "/admin/funnels/" + funnel.id;

  function editFirstStep() {
    setSelected("new");
    setTab(0);
    setPreviewOpen(false);
    requestAnimationFrame(() => document.getElementById(id + "-step-title")?.focus());
  }

  function setDetail<K extends keyof Details>(name: K, value: Details[K]) {
    setDetailsDraft((previous) => ({ ...previous, [name]: value }));
  }

  function clearStepDraft(stepId: string) {
    setDrafts(({ [stepId]: removed, ...others }) => { void removed; return others; });
  }

  function reorder(source: string, target: string) {
    if (ordering) return;
    const next = reorderSteps(steps, source, target);
    if (next === steps) return;
    orderTransition(async () => {
      setOrder([...next]);
      try {
        const result = await saveStepOrder(funnel.id, steps.map(({ id }) => id), next.map(({ id }) => id));
        notifyAdmin(result.ok ? "Steps reordered." : result.error, !result.ok);
      } catch { notifyAdmin("Could not reorder steps.", true); }
      router.refresh();
    });
  }

  const stepTabs = <div className="flex min-w-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
    <div role="group" aria-label="Funnel steps" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:thin]">
      {steps.map((step, index) => <div key={step.id} data-step-id={step.id} className="flex shrink-0 rounded-lg bg-white">
        <button type="button" draggable={!ordering}
          className={"min-h-11 w-28 shrink-0 rounded-lg border px-2 py-1 sm:min-h-9 sm:w-44 text-start focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 " +
            (current?.id === step.id ? "border-teal-700 bg-teal-50 text-teal-950" : "border-slate-200 bg-white text-slate-800")}
          aria-pressed={current?.id === step.id} onClick={() => setSelected(step.id)}
          onDragStart={(event) => { dragged.current = step.id; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", step.id); }}
          onDragEnd={() => { dragged.current = null; }}
          onDragOver={(event) => { if (dragged.current && !ordering) event.preventDefault(); }}
          onDrop={(event) => {
            event.preventDefault();
            const source = dragged.current; dragged.current = null;
            if (source) reorder(source, step.id);
          }}>
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold">
            <span className="shrink-0 tabular-nums text-slate-600">{index + 1}</span>
            <span className="truncate">{drafts[step.id]?.title || step.title}</span>
            {index + 1 === steps.length && <span className="shrink-0 rounded bg-slate-100 px-1 text-[10px] text-slate-600 sm:text-xs">Final</span>}
          </span>
        </button>
        <span aria-hidden="true" title="Drag to reorder" className="flex w-11 cursor-grab items-center justify-center rounded-e-lg border border-s-0 border-slate-200 text-base text-slate-600 [touch-action:none] sm:w-7"
          onPointerDown={(event) => {
            if (ordering || !event.isPrimary || event.button !== 0) return;
            startPoint.current = { id: step.id, x: event.clientX };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerCancel={() => { startPoint.current = null; }}
          onPointerUp={(event) => {
            const start = startPoint.current; startPoint.current = null;
            if (!start || Math.abs(start.x - event.clientX) < 12) return;
            const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-step-id]");
            if (target?.dataset.stepId) reorder(start.id, target.dataset.stepId);
          }}>⠿</span>
      </div>)}
    </div>
    <button type="button" className={button + " shrink-0 whitespace-nowrap"} onClick={() => setSelected("new")} aria-pressed={!current}>Add step</button>
    {current && <Menu label="More step actions">
      {[-1, 1].map((direction) => {
        const at = steps.findIndex((step) => step.id === current.id);
        const destination = steps[at + direction];
        return <button type="button" className={menuItem} disabled={ordering || !destination} key={direction}
          onClick={() => reorder(current.id, destination.id)}>{direction === -1 ? "Move earlier" : "Move later"}</button>;
      })}
        <AdminForm action={duplicateStep} successText="Step duplicated.">
          <input type="hidden" name="funnelId" value={funnel.id} /><input type="hidden" name="stepId" value={current.id} />
          <button className={menuItem} type="submit">Duplicate</button>
        </AdminForm>
        <AdminForm action={deleteEntry} successText="Step deleted." confirm={`Delete “${current.title}” and its unused media?`}
          onSuccess={() => { clearStepDraft(key); setSelected(null); }}>
          <input type="hidden" name="target" value="step" /><input type="hidden" name="funnelId" value={funnel.id} />
          <input type="hidden" name="stepId" value={current.id} /><button className={dangerMenuItem} type="submit">Delete</button>
        </AdminForm>
    </Menu>}
    <span aria-live="polite" className="sr-only">{ordering ? "Saving step order…" : ""}</span>
  </div>;

  return <div className="mx-auto max-w-5xl space-y-2.5" style={{ "--workspace-accent": accent } as CSSProperties}>
    <header className="sticky top-[calc(var(--admin-header-height)+1px+env(safe-area-inset-top))] z-20 space-y-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm sm:px-3">
      <div className="flex items-center justify-between gap-1.5 sm:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <h1 className="truncate text-base font-bold tracking-tight sm:text-lg" title={details.name || undefined}>{details.name || "Untitled funnel"}</h1>
          <span className="shrink-0"><StatusBadge status={funnel.status} /></span>
          {dirty && <span role="status" className="shrink-0 text-xs font-semibold text-amber-800">
            <span className="sr-only sm:not-sr-only">Unsaved changes</span>
            <span aria-hidden="true" className="sm:hidden">●</span>
          </span>}
        </div>
        <div role="group" aria-label="Funnel actions" className="flex shrink-0 gap-1">
          {tab !== 2 && <button className={primaryButton} type="submit" form={editorForm}>{tab === 0 && !current ? "Add step" : "Save"}</button>}
          <button className={button + " gap-1.5"} type="button" aria-haspopup="dialog" onClick={() => setPreviewOpen(true)}>
            <Icon name="preview" className="hidden size-4 sm:block" />Preview
          </button>
          <Menu label="More funnel actions">
            <ShareFunnel funnel={funnel} triggerClassName={menuItem} />
            {steps.length > 0 && <Link className={menuItem} href={editPath + "/preview/" + (current?.position ?? 1)} prefetch={false}><Icon name="preview" className="size-4" />Open full preview</Link>}
            <Link className={menuItem} href={editPath + "/stats"} prefetch={false}><Icon name="stats" className="size-4" />Stats</Link>
            <AdminForm action={setStatus} successText={funnel.status === "live" ? "Funnel paused." : "Funnel published."}>
              <input type="hidden" name="id" value={funnel.id} />
              <input type="hidden" name="status" value={funnel.status === "live" ? "paused" : "live"} />
              <button className={menuItem} type="submit">{funnel.status === "live" ? "Pause" : "Publish"}</button>
            </AdminForm>
          </Menu>
        </div>
      </div>
      <Tabs id={id} labels={sections} icons={[undefined, undefined, "whatsapp"]} value={tab} onChange={setTab} />
    </header>
    {previewOpen && <Modal title="Funnel preview" icon="preview" preview onClose={() => setPreviewOpen(false)}>
      <PhonePreview details={details} accent={accent} posterUrl={theme.posterUrl ?? undefined} step={draft} steps={steps}
        current={current} select={setSelected} onAddStep={editFirstStep} />
    </Modal>}

    {sections.map((section, index) => index === tab ? null : <div key={section} id={id + "-panel-" + index} role="tabpanel" aria-labelledby={id + "-tab-" + index} hidden />)}
    <div className="min-w-0">
        {tab === 0 && <section role="tabpanel" id={id + "-panel-0"} aria-labelledby={id + "-tab-0"} className="space-y-2.5">
          {steps.length > 0 && stepTabs}
          <AdminForm key={key} formId={editorForm} className={panel} action={saveStep}
            successText={current ? "Step saved." : "Step added."}
            onSuccess={() => { clearStepDraft(key); if (!current) setSelected(null); }}>
            <input type="hidden" name="funnelId" value={funnel.id} /><input type="hidden" name="stepId" value={current?.id ?? ""} />
            {(!current || steps.at(-1)?.id === current.id) && <input type="hidden" name="isLast" value="true" />}
            <h2 className="mb-2.5 text-base font-bold">{current ? "Step content" : "Add a step"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {stepFields.map(([field, caption, max]) => <label className={label} key={field}>{caption}
                <input id={field === "title" ? id + "-step-title" : undefined} className={input} required={field === "title"} type={field === "link_url" ? "url" : "text"}
                  name={field === "button_label" ? "buttonLabel" : field === "link_url" ? "linkUrl" : field === "link_label" ? "linkLabel" : "title"}
                  maxLength={max} value={draft[field] ?? ""} onChange={(event) => {
                    const value = event.target.value; setDrafts((old) => ({ ...old, [key]: { ...old[key], [field]: value } }));
                  }} />
              </label>)}
              <label className={label + " sm:col-span-2"}>Content
                <textarea className={input} name="body" rows={5} maxLength={20000} value={draft.body} onChange={(event) => {
                  const body = event.target.value; setDrafts((old) => ({ ...old, [key]: { ...old[key], body } }));
                }} />
              </label>
            </div>
          </AdminForm>
          {current && <div className="grid gap-3 sm:grid-cols-2">
            <StepMedia key={current.id + "-video"} step={current} kind="video" />
            <StepMedia key={current.id + "-audio"} step={current} kind="audio" />
            <StepImage key={current.id + "-image"} step={current} />
          </div>}
        </section>}
        {(tab === 1 || tab === 3) && <section role="tabpanel" id={id + "-panel-" + tab} aria-labelledby={id + "-tab-" + tab}>
          <AdminForm formId={editorForm} className={panel} action={saveFunnel} successText="Funnel saved." onSuccess={() => setDetailsDraft({})}>
            <input type="hidden" name="id" value={funnel.id} />
            <div className={tab === 3 ? "space-y-4" : "hidden"}>
              <h2 className="text-lg font-bold">Funnel settings</h2>
              <label className={label}>Name<input className={input} name="name" required={tab === 3} maxLength={160} value={details.name} onChange={(e) => setDetail("name", e.target.value)} /></label>
              <label className={label}>Slug<input className={input} name="slug" required={tab === 3} disabled={checking} pattern={tab === 3 ? "[a-z0-9\\x2d]{3,40}" : undefined} maxLength={40}
                autoCapitalize="none" spellCheck={false} value={details.slug} onChange={(e) => { setDetail("slug", e.target.value); setSlugStatus(""); }} /></label>
              <button className={button} type="button" disabled={checking} onClick={() => checkTransition(async () => {
                try { const result = await checkFunnelSlug(funnel.id, details.slug); setSlugStatus(result.ok ? "Slug available." : result.error); }
                catch { setSlugStatus("Could not check the slug."); }
              })}>{checking ? "Checking…" : "Check slug"}</button>
              {slugStatus && <p aria-live="polite" className="text-sm">{slugStatus}</p>}
              <PlatformSelect value={details.platform} onChange={(value) => setDetail("platform", value)} />
              <Dropdown label="Language" name="language" value={details.language} options={funnelLanguages}
                onChange={(value) => setDetail("language", value)} />
              <Dropdown label="Status" name="status" value={details.status} options={[funnelStatuses.draft, funnelStatuses.paused, funnelStatuses.live]}
                onChange={(value) => setDetail("status", value)} />
              {funnel.status === "live" && details.slug !== funnel.slug && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="confirmSlug" className="size-5" />I understand changing the slug breaks existing ad links.</label>}
            </div>
            <div className={tab === 1 ? "space-y-4" : "hidden"}>
              <h2 className="text-lg font-bold">Funnel design</h2>
              <label className={label}>Primary color<input className={input} name="primaryColor" required={tab === 1} value={details.primaryColor}
                maxLength={7} onChange={(e) => setDetail("primaryColor", e.target.value)} /></label>
              <div className="flex flex-wrap items-center gap-2">
                <input type="color" aria-label="Pick a primary color" className="h-11 w-12" value={accent.length === 4 ? "#" + accent.slice(1).split("").map((letter) => letter.repeat(2)).join("") : accent}
                  onChange={(e) => setDetail("primaryColor", e.target.value)} />
                {swatches.map((color) => <button key={color} className="size-11 rounded-full border-2 border-white shadow ring-1 ring-slate-300 focus-visible:outline focus-visible:outline-2"
                  style={{ backgroundColor: color }} type="button" aria-label={"Use " + color} aria-pressed={accent === color} onClick={() => setDetail("primaryColor", color)} />)}
              </div>
              <label className={label}>Logo URL<input className={input} name="logoUrl" value={details.logoUrl} onChange={(e) => setDetail("logoUrl", e.target.value)} /></label>
              <label className={label}>{uploading ? "Uploading logo…" : "Upload logo (up to 700 KB)"}
                <input className={input} type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const form = new FormData(); form.set("image", file);
                  uploadTransition(async () => {
                    try {
                      const result = await uploadFunnelImage(form);
                      if (result.ok) setDetail("logoUrl", result.url);
                      else notifyAdmin(result.error, true);
                    } catch { notifyAdmin("Could not upload the logo.", true); }
                  });
                }} />
              </label>
            </div>
          </AdminForm>
        </section>}
        {tab === 2 && <section role="tabpanel" id={id + "-panel-2"} aria-labelledby={id + "-tab-2"}>
          <WorkspaceContacts funnelId={funnel.id} contacts={contacts} />
        </section>}
    </div>
  </div>;
}

function PhonePreview({ details, accent, posterUrl, step, steps, current, select, onAddStep }: {
  details: Details; accent: string; posterUrl?: string; step: Step; steps: FunnelStep[]; current?: FunnelStep;
  select: (id: string) => void; onAddStep: () => void;
}) {
  const id = useId();
  const index = current ? steps.findIndex(({ id }) => id === current.id) : steps.length;
  const previous = steps[index - 1];
  const next = current?.is_last ? undefined : steps[index + 1];
  const locale = funnelMessages[details.language];
  const urdu = details.language === "ur";
  const sample = !steps.length && !Object.values(step).some((value) => value?.trim());
  const content = {
    ...step,
    title: step.title || (urdu ? "پہلا مرحلہ" : "Your first step"),
    body: step.body || (sample ? (urdu ? "اپنا مواد دیکھنے کے لیے پہلا مرحلہ شامل کریں۔" : "Add a step to see your content here.") : ""),
  };
  const style = { "--funnel-primary": accent, "--funnel-on-primary": funnelButtonTextColor(accent) } as CSSProperties;

  return <FunnelFrame language={details.language} style={style} embedded>
    <FunnelStepCard id={id} name={details.name} logoUrl={safeFunnelImageUrl(details.logoUrl)} posterUrl={posterUrl}
      language={details.language} position={index + 1} total={steps.length + Number(!current)} step={content} preview titleLevel="h3"
      actions={<>
        {previous && <button type="button" className={funnelBackButton} data-step-back onClick={() => select(previous.id)}>
          <StepActionLabel icon="back">{locale.back}</StepActionLabel>
        </button>}
        {next ? <button type="button" className={funnelNextButton} data-step-next onClick={() => select(next.id)}>
          <StepActionLabel icon="next">{step.button_label?.trim() || locale.next}</StepActionLabel>
        </button> : sample ? <button type="button" className={funnelNextButton} onClick={onAddStep}>
          <StepActionLabel icon="plus">{urdu ? "پہلا مرحلہ شامل کریں" : "Add first step"}</StepActionLabel>
        </button> : <button type="button" className={funnelNextButton} disabled>
          <StepActionLabel icon="whatsapp">{step.button_label?.trim() || locale.contact}</StepActionLabel>
        </button>}
      </>} />
    <StepGestures index={index} rtl={urdu} stepId={id} />
  </FunnelFrame>;
}

function StepImage({ step }: { step: FunnelStep }) {
  const [url, setUrl] = useState(step.image_url ?? "");
  const [pending, start] = useTransition();
  return <AdminForm action={saveStepImage} successText="Step image saved." className={panel + " sm:col-span-2"}>
    <input type="hidden" name="stepId" value={step.id} /><input type="hidden" name="funnelId" value={step.funnel_id} />
    <div className="grid gap-3">
      <h3 className="flex items-center gap-2 font-bold"><Icon name="image" />Step image</h3>
      {/* eslint-disable-next-line @next/next/no-img-element -- Step images can use a customer-managed HTTPS host. */}
      {safeFunnelImageUrl(url) && <img src={safeFunnelImageUrl(url)} alt="Step image preview" className="max-h-48 rounded-xl object-contain object-left" />}
      <label className={label}>{pending ? "Uploading image…" : "Upload image (up to 700 KB)"}
        <input type="file" className={input} accept="image/png,image/jpeg,image/webp" disabled={pending} onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const form = new FormData(); form.set("image", file);
          start(async () => {
            try {
              const result = await uploadFunnelImage(form);
              if (result.ok) setUrl(result.url);
              else notifyAdmin(result.error, true);
            } catch { notifyAdmin("Could not upload the image.", true); }
          });
        }} />
      </label>
      <label className={label}>Image URL<input className={input} inputMode="url" name="imageUrl" maxLength={2048} value={url} onChange={(event) => setUrl(event.target.value)} /></label>
      <label className={label}>Alternative text<input className={input} name="imageAlt" maxLength={250} defaultValue={step.image_alt ?? ""} /></label>
      <button className={button + " justify-self-start"} disabled={pending} type="submit">Save image</button>
    </div>
  </AdminForm>;
}
