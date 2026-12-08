"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { createTemplateFunnel } from "@/lib/admin/template-actions";
import { funnelTemplates, signalTemplates, type FunnelTemplate } from "@/lib/admin/funnel-templates";
import type { FunnelLanguage } from "@/lib/types";
import { Icon } from "../Icon";
import { AdminForm } from "./AdminForm";
import { Dropdown } from "./Dropdown";
import { funnelLanguages } from "./funnel-options";
import { Modal, Tabs } from "./WorkspaceUI";
import { primaryButton } from "./styles";

const categories = ["Signal app templates", "Game templates"];

export function FunnelTemplateGallery() {
  const id = useId();
  const [category, setCategory] = useState(0);
  const [selected, setSelected] = useState<FunnelTemplate | null>(null);
  const templates = category === 0 ? signalTemplates : funnelTemplates;
  return (
    <section aria-label="Funnel templates" className="space-y-3">
      <Tabs id={id} labels={categories} value={category} onChange={setCategory} />
      <div id={id + "-panel-" + (1 - category)} role="tabpanel" aria-labelledby={id + "-tab-" + (1 - category)} hidden />
      <div role="tabpanel" id={id + "-panel-" + category} aria-labelledby={id + "-tab-" + category}>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template, index) => (
            <li key={template.id}>
              <button type="button" aria-haspopup="dialog" aria-label={`Preview ${template.brand} ${template.game} template`}
                onClick={() => setSelected(template)}
                className="group relative isolate flex h-32 min-w-0 w-full flex-col items-start justify-end overflow-hidden rounded-2xl border border-white/10 bg-slate-950 p-3 text-start text-white shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 sm:h-36">
                <Image src={template.cover} alt="" fill loading={index === 0 ? "eager" : "lazy"} sizes="(max-width: 639px) 95vw, (max-width: 1023px) 47vw, 365px"
                  className="-z-20 object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
                <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent" />
                <span className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: template.color }} aria-hidden="true" />
                <span className="text-sm font-semibold text-slate-200">{template.brand}</span>
                <span className="text-xl font-bold tracking-tight">{template.game}</span>
                <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-200"><Icon name="preview" className="size-4" />Preview template</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {selected && <TemplatePreview template={selected} close={() => setSelected(null)} />}
    </section>
  );
}

function TemplatePreview({ template, close }: { template: FunnelTemplate; close: () => void }) {
  const [language, setLanguage] = useState<FunnelLanguage>("en");
  return (
    <Modal title={template.brand + " · " + template.game} icon="preview" onClose={close}>
      <div className="relative mb-4 aspect-[2.35] overflow-hidden rounded-xl bg-slate-950">
        <Image src={template.cover} alt="" fill loading="eager" sizes="(max-width: 575px) 90vw, 520px" className="object-cover" />
      </div>
      <AdminForm action={createTemplateFunnel} successText="Template draft created.">
        <input type="hidden" name="template" value={template.id} />
        <div className="grid gap-4">
          <Dropdown label="Funnel language" name="language" value={language} onChange={setLanguage} options={funnelLanguages} />
          <ol lang={language} dir={language === "ur" ? "rtl" : "ltr"} className="grid gap-2">
            {template.steps[language].map((step, index) => (
              <li key={step.title} className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full border bg-white text-sm font-bold text-slate-800"
                  style={{ borderColor: template.color }}>{index + 1}</span>
                <div className="min-w-0">
                  <h3 className="font-bold [overflow-wrap:anywhere]">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm text-slate-600">The draft opens in the editor. Add a WhatsApp contact before publishing.</p>
          <button type="submit" className={primaryButton + " w-full"}>
            <span className="group-disabled:hidden">Create draft</span>
            <span className="hidden group-disabled:inline">Creating draft…</span>
          </button>
        </div>
      </AdminForm>
    </Modal>
  );
}
