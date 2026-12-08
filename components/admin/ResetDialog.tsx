"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { resetStats } from "@/app/admin/(protected)/funnels/[id]/stats/actions";
import { notifyAdmin } from "./AdminForm";
import { button, dangerButton, input, label, primaryButton } from "./styles";
import { CloseButton } from "./WorkspaceUI";

export function ResetDialog({ funnelId, slug }: { funnelId: string; slug: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [mode, setMode] = useState<"soft" | "hard">("soft");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function open() {
    form.current?.reset();
    setMode("soft");
    setConfirmation("");
    setError("");
    dialog.current?.showModal();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const hard = mode === "hard";
    setError("");
    startTransition(async () => {
      try {
        const result = await resetStats(data);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        dialog.current?.close();
        notifyAdmin(hard ? "Events permanently deleted. Analytics reset." : "Analytics reset.");
        const current = new URL(window.location.href);
        if (current.pathname.endsWith("/stats") && current.searchParams.has("all")) {
          current.searchParams.delete("all");
          router.replace(current.pathname + current.search, { scroll: false });
        }
      } catch {
        setError("Analytics could not be updated. Check your admin session and try again.");
      }
    });
  }

  return (
    <>
      <button className={button} type="button" onClick={open}>Reset analytics</button>
      <dialog ref={dialog} aria-labelledby="reset-analytics-title" className="m-auto w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-950 shadow-xl backdrop:bg-slate-950/50" onCancel={(event) => { if (pending) event.preventDefault(); }}>
        <header className="flex items-center justify-between gap-3">
          <h2 id="reset-analytics-title" className="text-xl font-semibold">Reset analytics</h2>
          <CloseButton disabled={pending} onClick={() => dialog.current?.close()} />
        </header>
        <form ref={form} method="post" onSubmit={submit} aria-busy={pending} className="mt-4">
          <input name="funnelId" value={funnelId} type="hidden" />
          <fieldset disabled={pending} className="space-y-4">
            <legend className="sr-only">Reset mode</legend>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
              <input type="radio" name="mode" value="soft" checked={mode === "soft"} onChange={() => setMode("soft")} className="mt-1" />
              <span><strong className="block text-sm">Soft reset (recommended)</strong>
                <span className="text-sm text-slate-600">Hide earlier events from analytics. You can undo this reset.</span></span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-red-200 p-3">
              <input type="radio" name="mode" value="hard" checked={mode === "hard"} onChange={() => setMode("hard")} className="mt-1" />
              <span><strong className="block text-sm text-red-900">Permanently delete events</strong>
                <span className="text-sm text-slate-600">Delete all earlier events for this funnel. This is irreversible.</span></span>
            </label>
            {mode === "hard" && (
              <label className={label}>Type <span className="font-mono">{slug}</span> to confirm
                <input className={input} name="confirmation" required value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
              </label>
            )}
            <label className={label}>Note (optional)
              <textarea maxLength={400} rows={2} className={input} name="note" placeholder="New ad creative" />
            </label>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900" role="alert">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button className={mode === "hard" ? dangerButton : primaryButton} type="submit" disabled={pending || (mode === "hard" && confirmation !== slug)}>
                {pending ? "Resetting…" : mode === "hard" ? "Delete events" : "Reset analytics"}
              </button>
            </div>
          </fieldset>
        </form>
      </dialog>
    </>
  );
}
