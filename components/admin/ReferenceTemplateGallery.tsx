"use client";

import Image from "next/image";
import { referenceTemplates, type ReferenceTemplate } from "@/lib/admin/reference-templates";
import { Icon } from "../Icon";

const platformName = {
  whatsapp: "WhatsApp",
  messenger: "Facebook Messenger",
  custom: "Custom",
  lead_form: "Lead form",
  business_info: "Business information",
} as const;

export function ReferenceTemplateGallery({ selectedId, onSelect }: {
  selectedId?: string;
  onSelect: (template: ReferenceTemplate) => void;
}) {
  return <section aria-labelledby="reference-templates-title" className="space-y-3">
    <div>
      <h2 id="reference-templates-title" className="text-lg font-bold">Start from a template</h2>
      <p className="mt-1 text-sm text-slate-600">Choose one of the five reference types. Templates prefill the form and always create drafts.</p>
    </div>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {referenceTemplates.map((template) => <li key={template.id}>
        <button type="button" aria-pressed={selectedId === template.id} onClick={() => onSelect(template)}
          className={`group flex h-full min-h-44 w-full flex-col items-start rounded-2xl border p-4 text-start shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${selectedId === template.id ? "border-teal-700 bg-teal-50 ring-2 ring-teal-700/20" : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-md"}`}>
          <div className="flex w-full items-center justify-between gap-3">
            <span className="grid size-12 place-items-center rounded-xl bg-slate-50" style={{ outline: `1px solid ${template.accent}33` }}>
              {template.values.platform === "whatsapp" ? <Image src="/ref-1.webp" alt="" width={44} height={44} className="size-10 object-contain" />
                : template.values.platform === "messenger" ? <Image src="/ref-2.png" alt="" width={44} height={44} className="size-10 object-contain" />
                : <Icon name={template.values.platform === "lead_form" ? "edit" : template.values.platform === "business_info" ? "globe" : "link"} className="size-6" />}
            </span>
            <span className="rounded-full px-2.5 py-1 text-xs font-semibold" style={{ color: template.accent, backgroundColor: `${template.accent}15` }}>{platformName[template.values.platform]}</span>
          </div>
          <span className="mt-4 text-base font-bold">{template.title}</span>
          <span className="mt-1 flex-1 text-sm leading-5 text-slate-600">{template.summary}</span>
          <span className={`mt-4 inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-semibold ${selectedId === template.id ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-800 group-hover:bg-slate-200"}`}>
            {selectedId === template.id ? "Selected" : "Use template"}
          </span>
        </button>
      </li>)}
    </ul>
    <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">Starter phone numbers, links, and privacy URLs are placeholders. Replace them and review your content before publishing.</p>
  </section>;
}
