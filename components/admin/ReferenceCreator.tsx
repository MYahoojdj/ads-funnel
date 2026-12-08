"use client";

import { useState } from "react";
import { ReferenceForm } from "./ReferenceForm";
import { ReferenceTemplateGallery } from "./ReferenceTemplateGallery";
import type { ReferenceTemplate, ReferenceTemplateValues } from "@/lib/admin/reference-templates";
import { button } from "./styles";

type AppliedTemplate = ReferenceTemplate & { values: ReferenceTemplateValues };

export function ReferenceCreator() {
  const [selected, setSelected] = useState<AppliedTemplate | null>(null);

  function apply(template: ReferenceTemplate) {
    const suffix = crypto.randomUUID().slice(0, 6);
    setSelected({ ...template, values: { ...template.values, slug: `${template.values.slug}-${suffix}` } });
  }

  return <div className="space-y-5">
    <ReferenceTemplateGallery selectedId={selected?.id} onSelect={apply} />
    <section aria-labelledby="reference-details-title" className="mx-auto w-full max-w-2xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 id="reference-details-title" className="text-lg font-bold">{selected ? "Review and customize" : "Start blank"}</h2>
          <p className="mt-1 text-sm text-slate-600">{selected ? "Review and customize these starter values before saving your draft." : "Or create your reference without a template."}</p></div>
        {selected && <button type="button" className={button} onClick={() => setSelected(null)}>Clear template</button>}
      </div>
      <ReferenceForm key={selected ? selected.id + selected.values.slug : "blank-reference"} initialValues={selected?.values} />
    </section>
  </div>;
}
