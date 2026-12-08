"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteEntry, duplicateFunnel, setStatus } from "@/app/admin/(protected)/actions";
import type { FunnelListEntry } from "@/lib/admin/data";
import { Icon } from "../Icon";
import { AdminForm } from "./AdminForm";
import { Dropdown } from "./Dropdown";
import { PlatformLabel } from "./FunnelPlatform";
import { funnelStatuses } from "./funnel-options";
import { ShareFunnel } from "./ShareFunnel";
import { dangerMenuItem, iconButton, input, menuItem, primaryButton } from "./styles";
import { EmptyState, Menu, StatusBadge } from "./WorkspaceUI";

export function FunnelDashboard({ funnels }: { funnels: FunnelListEntry[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatusFilter] = useState("all");
  const visible = funnels.filter((funnel) =>
    (status === "all" || funnel.status === status) &&
    (funnel.name + " " + funnel.slug).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const live = funnels.filter((funnel) => funnel.status === "live").length;

  return <div className="space-y-3">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Funnels</h1>
        <p className="mt-0.5 text-sm text-slate-600">{funnels.length} total · {live} live</p>
      </div>
      <Link href="/admin/funnels/new" className={primaryButton + " gap-1.5"}><Icon name="plus" className="size-4" />Create funnel</Link>
    </header>

    {funnels.length > 0 && <div role="group" aria-label="Filter funnels" className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2 sm:max-w-lg sm:grid-cols-[minmax(0,1fr)_10rem]">
      <input aria-label="Search funnels" className={input + " bg-white"} type="search" placeholder="Search name or slug"
        value={query} onChange={(event) => setQuery(event.target.value)} />
      <Dropdown label="Filter by status" hideLabel value={status} onChange={setStatusFilter}
        options={[{ value: "all", label: "All statuses" }, funnelStatuses.live, funnelStatuses.draft, funnelStatuses.paused]} />
    </div>}

    {!visible.length ? <EmptyState title={funnels.length ? "No matching funnels" : "No funnels yet"}>
      <p className="mt-2 text-sm text-slate-600">{funnels.length ? "Try a different search or status." : "Create a funnel to start adding steps and WhatsApp contacts."}</p>
    </EmptyState> :
      <section aria-labelledby="activity-period">
        <h2 id="activity-period" className="mb-1.5 text-sm font-medium text-slate-600">Activity in the last 7 days</h2>
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {visible.map((funnel) => <FunnelRow key={funnel.id} funnel={funnel} />)}
        </ul>
      </section>}
  </div>;
}

function FunnelRow({ funnel }: { funnel: FunnelListEntry }) {
  const href = "/admin/funnels/" + funnel.id;
  const active = funnel.status === "live";
  return (
    <li className="grid min-w-0 gap-2 px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,auto)_auto] sm:items-center sm:gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">
            <Link className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" href={href}>{funnel.name}</Link>
          </h3>
          <StatusBadge status={funnel.status} />
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-600 [overflow-wrap:anywhere]">
          <span className="min-w-0">/f/{funnel.slug}</span><span aria-hidden>·</span><PlatformLabel platform={funnel.platform} />
          {funnel.hasActiveReset && <span>· Stats reset active</span>}
        </p>
      </div>
      <dl className="grid min-w-0 grid-cols-2 gap-2 text-xs sm:gap-4">
        <div className="min-w-0"><dt className="text-slate-600">Views</dt><dd className="mt-0.5 font-semibold tabular-nums">{funnel.views.toLocaleString()}</dd></div>
        <div className="min-w-0"><dt className="flex items-center gap-1 text-slate-600"><Icon name="whatsapp" className="size-4 text-emerald-700" />WhatsApp clicks</dt><dd className="mt-0.5 font-semibold tabular-nums">{funnel.whatsappClicks.toLocaleString()}</dd></div>
      </dl>
      <div className="flex justify-end gap-1.5">
        <Link href={href} className={iconButton} aria-label={"Edit " + funnel.name} title="Edit funnel"><Icon name="edit" className="size-[18px]" /></Link>
        <Link href={href + "/stats"} className={iconButton} aria-label={"Stats for " + funnel.name} title="Funnel stats" prefetch={false}><Icon name="stats" className="size-[18px]" /></Link>
        <Menu label={"More actions for " + funnel.name}>
          <Link href={href + "/preview/1"} className={menuItem} prefetch={false}><Icon name="preview" className="size-4" />Preview</Link>
          <ShareFunnel funnel={funnel} triggerClassName={menuItem} />
          <AdminForm action={setStatus} successText={active ? "Funnel paused." : "Funnel published."}>
            <input type="hidden" name="id" value={funnel.id} /><input type="hidden" name="status" value={active ? "paused" : "live"} />
            <button className={menuItem} type="submit">{active ? "Pause" : "Publish"}</button>
          </AdminForm>
          <AdminForm action={duplicateFunnel} successText="Draft copy created.">
            <input type="hidden" name="id" value={funnel.id} /><button type="submit" className={menuItem}>Duplicate</button>
          </AdminForm>
          <AdminForm action={deleteEntry} successText="Funnel deleted." confirm={`Delete “${funnel.name}” and its steps, contacts, events, and unused media?`}>
            <input type="hidden" name="target" value="funnel" /><input type="hidden" name="funnelId" value={funnel.id} />
            <button type="submit" className={dangerMenuItem}>Delete</button>
          </AdminForm>
        </Menu>
      </div>
    </li>
  );
}
