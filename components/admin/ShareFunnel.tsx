"use client";

import { useState } from "react";
import { campaignUrl, presets } from "@/lib/admin/share";
import type { Funnel } from "@/lib/types";
import { Icon, type IconName } from "../Icon";
import { button } from "./styles";
import { Modal } from "./WorkspaceUI";

type ShareTarget = Pick<Funnel, "id" | "slug">;

const platforms = [
  { label: "Facebook", icon: "facebook", color: "text-blue-700", preset: presets.facebook },
  { label: "TikTok", icon: "tiktok", color: "text-slate-900", preset: presets.tiktok },
  { label: "Instagram", icon: "instagram", color: "text-pink-700", preset: presets.instagram },
] satisfies { label: string; icon: IconName; color: string; preset: readonly [string, string] }[];

export function ShareFunnel({ funnel, triggerClassName = button + " gap-1.5" }: { funnel: ShareTarget; triggerClassName?: string }) {
  const [open, setOpen] = useState(false);

  return <>
    <button type="button" className={triggerClassName} aria-haspopup="dialog" onClick={() => setOpen(true)}><Icon name="share" className="size-4" />Share</button>
    {open && <ShareDialog funnel={funnel} onClose={() => setOpen(false)} />}
  </>;
}

function ShareDialog({ funnel, onClose }: { funnel: ShareTarget; onClose: () => void }) {
  const [copied, setCopied] = useState("");
  const [copyError, setCopyError] = useState(false);
  const origin = window.location.origin;
  const publicUrl = `${origin}/f/${encodeURIComponent(funnel.slug)}`;
  const links: { label: string; icon: IconName; color: string; url: string }[] = platforms.map(({ label, icon, color, preset: [utm_source, utm_medium] }) => ({
    label, icon, color,
    url: campaignUrl(publicUrl, { utm_source, utm_medium }),
  }));
  links.push({ label: "Test", icon: "preview", color: "text-teal-700", url: `${origin}/admin/funnels/${encodeURIComponent(funnel.id)}/preview/1` });

  async function copyLink(label: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(label);
      setCopyError(false);
    } catch {
      setCopied("");
      setCopyError(true);
    }
  }

  return <Modal title="Share funnel" icon="share" onClose={onClose}>
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/75">
      {links.map(({ label, icon, color, url }) => <li key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5">
        <div className="min-w-0 space-y-0.5">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-950"><Icon name={icon} className={"size-4 " + color} />{label}</p>
          <a href={url} target="_blank" rel="noreferrer"
            className="block break-all rounded-sm text-xs leading-relaxed text-teal-800 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">{url}</a>
        </div>
        <button className={button + " min-w-[5.5rem] gap-1.5"} type="button" aria-label={`${copied === label ? "Copied" : "Copy"} ${label} link`}
          onClick={() => void copyLink(label, url)}>
          <Icon name={copied === label ? "check" : "copy"} className="size-4" />{copied === label ? "Copied" : "Copy"}
        </button>
      </li>)}
    </ul>
    <div role="status" className={copyError ? "mt-2 text-sm text-red-800" : "sr-only"}>
      {copyError ? "Clipboard unavailable. Select and copy the link manually." : copied && `${copied} link copied.`}
    </div>
  </Modal>;
}
