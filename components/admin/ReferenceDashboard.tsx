"use client";

import Link from "next/link";
import type { ReferenceListEntry } from "@/lib/admin/data";
import { setReferenceStatus, deleteReference } from "@/app/admin/(protected)/references-actions";
import { AdminForm } from "./AdminForm";
import { EmptyState, StatusBadge } from "./WorkspaceUI";
import { dangerButton, iconButton, panel, primaryButton } from "./styles";

const platformName = { whatsapp: "WhatsApp", messenger: "Facebook Messenger", custom: "Custom" } as const;

export function ReferenceDashboard({ references }: { references: ReferenceListEntry[] }) {
  const live = references.filter((reference) => reference.status === "live").length;
  return <div className="space-y-3">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div><h1 className="text-xl font-bold tracking-tight sm:text-2xl">References</h1><p className="mt-0.5 text-sm text-slate-600">{references.length} total · {live} live</p></div>
      <Link href="/admin/references/new" className={primaryButton}>＋ Create reference</Link>
    </header>
    {!references.length ? <EmptyState title="No references yet"><p className="mt-2 text-sm text-slate-600">Create a standalone WhatsApp, Messenger, or custom link page.</p></EmptyState> :
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {references.map((reference) => <li key={reference.id} className="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold"><Link href={`/admin/references/${reference.id}`} className="hover:underline">{reference.name}</Link></h2><StatusBadge status={reference.status} /></div>
            <p className="text-xs text-slate-600 [overflow-wrap:anywhere]">/r/{reference.slug} · {platformName[reference.platform]} · {reference.icon_count} icons</p></div>
          <dl className="grid grid-cols-2 gap-4 text-xs"><div><dt className="text-slate-600">Views · 7d</dt><dd className="font-semibold tabular-nums">{reference.views.toLocaleString()}</dd></div><div><dt className="text-slate-600">Clicks · 7d</dt><dd className="font-semibold tabular-nums">{reference.clicks.toLocaleString()}</dd></div></dl>
          <div className="flex justify-end gap-2">
            <Link href={`/r/${reference.slug}`} target="_blank" rel="noopener noreferrer" className={iconButton} aria-label={`Open ${reference.name} public page`}>↗</Link>
            <AdminForm action={setReferenceStatus} successText={reference.status === "live" ? "Reference paused." : "Reference published."}>
              <input type="hidden" name="id" value={reference.id} /><input type="hidden" name="status" value={reference.status === "live" ? "paused" : "live"} />
              <button className={primaryButton} type="submit">{reference.status === "live" ? "Pause" : "Publish"}</button>
            </AdminForm>
            <AdminForm action={deleteReference} successText="Reference deleted." confirm={`Delete “${reference.name}” and its activity?`}>
              <input type="hidden" name="id" value={reference.id} /><button className={dangerButton} type="submit">Delete</button>
            </AdminForm>
          </div>
        </li>)}
      </ul>}
  </div>;
}
