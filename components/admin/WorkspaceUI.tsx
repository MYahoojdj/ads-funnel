"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { FunnelStatus } from "@/lib/types";
import { Icon, type IconName } from "../Icon";
import { DropdownPanel } from "./Dropdown";
import { dangerButton, iconButton, panel } from "./styles";

export function StatusBadge({ status }: { status: FunnelStatus }) {
  const tones = { draft: "bg-slate-100 text-slate-700", paused: "bg-amber-100 text-amber-900", live: "bg-emerald-100 text-emerald-900" };
  return <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold capitalize " + tones[status]}>
    <span aria-hidden className="size-1.5 rounded-full bg-current" />{status}
  </span>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return <div className={panel + " border-dashed py-8 text-center"}><h2 className="font-bold">{title}</h2>{children}</div>;
}

export function CloseButton({ onClick, label = "Close", className = "", disabled }: {
  onClick: () => void; label?: string; className?: string; disabled?: boolean;
}) {
  return <button type="button" aria-label={label} title={label} disabled={disabled}
    className={"inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50 sm:size-9 " + className}
    onClick={onClick}><Icon name="close" /></button>;
}

export function Modal({ title, icon, children, onClose, drawer = false, preview = false }: {
  title: string; icon?: IconName; children: ReactNode; onClose: () => void; drawer?: boolean; preview?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  function close() {
    ref.current?.close();
    onClose();
  }
  return <dialog ref={ref} aria-labelledby={label} onCancel={(event) => { event.preventDefault(); close(); }}
    className={drawer
      ? "me-0 ms-auto mt-0 h-dvh max-h-dvh w-full max-w-md overflow-y-auto bg-white p-5 text-slate-950 shadow-xl backdrop:bg-slate-950/60 sm:p-7"
      : `m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] rounded-2xl bg-white text-slate-950 shadow-2xl backdrop:bg-slate-950/60 ${preview
        ? "h-[min(46rem,calc(100dvh-1.5rem))] max-w-[30rem] flex-col overflow-hidden p-2 open:flex sm:p-3"
        : "max-w-xl overflow-y-auto p-4 sm:p-5"}`}>
    <header className={`flex shrink-0 items-center justify-between gap-3 ${preview ? "mb-1 ps-2" : "mb-3"}`}>
      <h2 id={label} className="flex min-w-0 items-center gap-2 text-lg font-bold tracking-tight">{icon && <Icon name={icon} />}{title}</h2>
      <CloseButton onClick={close} />
    </header>
    {children}
  </dialog>;
}

export function Menu({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const triggerId = id + "-trigger";
  return <div className="shrink-0" onKeyDown={(event) => {
    if (!open || event.key !== "Escape") return;
    if (event.target instanceof Element && event.target.closest("dialog") !== trigger.current?.closest("dialog")) return;
    event.preventDefault();
    event.stopPropagation();
    close();
    trigger.current?.focus({ preventScroll: true });
  }}>
    <button ref={trigger} id={triggerId} type="button" aria-label={label} title={label} aria-expanded={open}
      aria-controls={open ? id : undefined} className={iconButton} onClick={() => setOpen((wasOpen) => !wasOpen)}>
      <Icon name="more" />
    </button>
    {open && <DropdownPanel anchor={trigger} id={id} labelledBy={triggerId} role="group" minWidth={176}
      alignEnd focusFirst onDismiss={close}>{children}</DropdownPanel>}
  </div>;
}

export function ConfirmDialog({ detail, onCancel, onConfirm }: { detail: string; onCancel: () => void; onConfirm: () => void }) {
  return <Modal title="Confirm action" onClose={onCancel}>
    <p className="mb-5 [overflow-wrap:anywhere]">{detail}</p>
    <button className={dangerButton} type="button" onClick={onConfirm}>Confirm</button>
  </Modal>;
}

export function Tabs({ labels, icons, value, onChange, id }: {
  labels: readonly string[]; icons?: readonly (IconName | undefined)[]; value: number; onChange: (index: number) => void; id: string;
}) {
  return <div role="tablist" aria-label="Sections" className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100 p-1"
    onKeyDown={(event) => {
      const directions: Record<string, number> = { ArrowRight: (value + 1) % labels.length, ArrowLeft: (value + labels.length - 1) % labels.length, Home: 0, End: labels.length - 1 };
      const index = directions[event.key];
      if (index === undefined) return;
      event.preventDefault();
      onChange(index);
      document.getElementById(id + "-tab-" + index)?.focus();
    }}>
    {labels.map((label, index) => {
      const icon = icons?.[index];
      return <button key={label} type="button" role="tab" id={id + "-tab-" + index}
        aria-controls={id + "-panel-" + index} aria-selected={index === value} tabIndex={index === value ? 0 : -1}
        className={"inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold sm:min-h-9 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 " + (index === value ? "bg-white text-teal-900 shadow-sm" : "text-slate-700 hover:bg-white/70")}
        onClick={() => onChange(index)}>{icon && <Icon name={icon} className="size-4" />}{label}</button>;
    })}
  </div>;
}
