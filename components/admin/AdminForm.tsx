"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { CloseButton, ConfirmDialog } from "./WorkspaceUI";
import type { ActionResult, AdminAction } from "@/lib/admin/validation";

type Toast = { message: string; error: boolean };

export function notifyAdmin(message: string, error = false) {
  window.dispatchEvent(new CustomEvent<Toast>("ads-admin-toast", { detail: { message, error } }));
}

export function AdminForm({ action, children, successText, confirm, reset, returnTo, className, formId, onSuccess }: {
  action: AdminAction;
  children: ReactNode;
  successText: string;
  confirm?: string;
  reset?: boolean;
  returnTo?: string;
  className?: string;
  formId?: string;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmation, setConfirmation] = useState<HTMLFormElement | null>(null);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (confirm) { setConfirmation(event.currentTarget); return; }
    run(event.currentTarget);
  }

  function run(form: HTMLFormElement) {
    setError("");
    const data = new FormData(form);
    startTransition(async () => {
      let result: ActionResult;
      try {
        result = await action(data);
      } catch {
        result = { ok: false, error: "The request could not be completed. Check your admin session and try again." };
      }
      notifyAdmin(result.ok ? successText : result.error, !result.ok);
      if (result.ok && reset) form.reset();
      if (result.ok) onSuccess?.();
      else setError(result.error);
      if (result.ok) {
        const destination = result.redirectTo ?? returnTo;
        if (destination) router.push(destination);
      }
    });
  }

  return (
    <>
    <form id={formId} method="post" onSubmit={submit} aria-busy={pending} className={className}>
      <fieldset disabled={pending} className="min-w-0 group">
        {children}
        {error && <p role="alert" className="mt-2 rounded-xl bg-red-50 p-3 text-sm text-red-900">{error}</p>}
        {pending && <span role="status" className="sr-only">Saving changes</span>}
      </fieldset>
    </form>
    {confirmation && confirm && <ConfirmDialog detail={confirm} onCancel={() => setConfirmation(null)}
      onConfirm={() => { const form = confirmation; setConfirmation(null); run(form); }} />}
    </>
  );
}

export function AdminToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const receive = (event: Event) => {
      clearTimeout(timeout);
      const toast = (event as CustomEvent<Toast>).detail;
      setToast(toast);
      timeout = setTimeout(() => setToast(null), toast.error ? 8500 : 4500);
    };
    window.addEventListener("ads-admin-toast", receive);
    return () => {
      window.removeEventListener("ads-admin-toast", receive);
      clearTimeout(timeout);
    };
  }, []);

  if (!toast) return null;
  const message = (
    <aside role={toast.error ? "alert" : "status"}
      className={"fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-start justify-between gap-4 rounded-xl px-4 py-3 text-sm text-white shadow-lg " + (toast.error ? "bg-red-800" : "bg-slate-900")}>
      <p className="min-w-0 self-center [overflow-wrap:anywhere]">{toast.message}</p>
      <CloseButton onClick={() => setToast(null)} label="Dismiss notification" className="!text-white hover:!bg-white/15 focus-visible:!outline-white" />
    </aside>
  );
  const dialog = Array.from(document.querySelectorAll("dialog[open]")).at(-1);
  return dialog ? createPortal(message, dialog) : message;
}
