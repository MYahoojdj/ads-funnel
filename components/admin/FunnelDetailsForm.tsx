"use client";

import { useId, useState } from "react";
import { saveFunnel } from "@/app/admin/(protected)/actions";
import type { FunnelPlatform } from "@/lib/types";
import { AdminForm } from "./AdminForm";
import { Dropdown } from "./Dropdown";
import { PlatformSelect } from "./FunnelPlatform";
import { funnelLanguages, funnelStatuses } from "./funnel-options";
import { disclosure, input, label, primaryButton } from "./styles";

export function FunnelDetailsForm() {
  const slugHint = useId();
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState<FunnelPlatform>("other");
  const [customSlug, setCustomSlug] = useState<string | null>(null);
  const generatedSlug = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+/, "").slice(0, 40).replace(/-+$/, "");

  return (
    <AdminForm action={saveFunnel} successText="Funnel created." returnTo="/admin">
      <input type="hidden" name="id" value="" />
      <div className="grid gap-3">
        <label className={label}>Name
          <input name="name" className={input} value={name} onChange={(event) => setName(event.target.value)} required maxLength={160} />
        </label>
        <label className={label}>Public slug
          <input name="slug" className={input} value={customSlug ?? generatedSlug} onChange={(event) => setCustomSlug(event.target.value)}
            required minLength={3} maxLength={40} pattern="[a-z0-9\x2d]{3,40}" autoCapitalize="none" spellCheck={false} aria-describedby={slugHint} />
          <span id={slugHint} className="text-xs font-normal text-slate-600">3–40 lowercase letters, digits, or hyphens.</span>
        </label>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <PlatformSelect value={platform} onChange={setPlatform} />
          <Dropdown label="Language" name="language" defaultValue="en" options={funnelLanguages} />
        </div>
        <details>
          <summary className={disclosure}>Advanced settings</summary>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:gap-3">
            <Dropdown label="Status" name="status" defaultValue="draft" options={[funnelStatuses.draft, funnelStatuses.paused]} />
            <label className={label}>Primary color
              <input name="primaryColor" className={input} type="color" defaultValue="#2563eb" />
            </label>
            <label className={label + " col-span-2"}>Logo URL
              <input name="logoUrl" type="text" inputMode="url" className={input} placeholder="https://" />
            </label>
          </div>
        </details>
      </div>
      <div className="mt-3 flex justify-end border-t border-slate-200 pt-3">
        <button type="submit" className={primaryButton + " w-full sm:w-auto"}>
          <span className="group-disabled:hidden">Create funnel</span>
          <span className="hidden group-disabled:inline">Creating funnel…</span>
        </button>
      </div>
    </AdminForm>
  );
}
