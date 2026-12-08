"use client";

import { useState, useTransition, type FormEvent } from "react";
import { input, label, primaryButton } from "@/components/admin/styles";

export function LeadCaptureForm({ slug, privacyUrl }: { slug: string; privacyUrl: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const payload = {
      fullName: String(values.get("fullName") ?? ""),
      whatsappNumber: String(values.get("whatsappNumber") ?? ""),
      consent: values.get("consent") === "on",
    };
    setMessage("");
    startTransition(async () => {
      try {
        const response = await fetch(`/api/ref/${encodeURIComponent(slug)}`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error("We could not save your details. Please try again.");
        form.reset();
        setError(false);
        setMessage("Thanks. Your details have been sent.");
      } catch {
        setError(true);
        setMessage("We could not save your details. Please check your connection and try again.");
      }
    });
  }

  return <form onSubmit={submit} aria-busy={pending} className="mt-6 grid gap-4 text-start">
    <label className={label}>Your name<input className={input} name="fullName" maxLength={160} autoComplete="name" required /></label>
    <label className={label}>WhatsApp number<input className={input} name="whatsappNumber" type="tel" inputMode="tel" autoComplete="tel" placeholder="+1 202 555 0142" required /></label>
    <label className="flex items-start gap-2 text-sm leading-5 text-slate-700"><input className="mt-1 size-4 shrink-0 accent-teal-700" type="checkbox" name="consent" required />
      <span>I agree to be contacted about my request and have read the <a className="font-semibold underline" href={privacyUrl} target="_blank" rel="noopener noreferrer">privacy policy</a>.</span></label>
    <button className={primaryButton} type="submit" disabled={pending}>{pending ? "Sending…" : "Send my details"}</button>
    {message && <p role={error ? "alert" : "status"} className={error ? "text-sm text-red-800" : "text-sm text-emerald-800"}>{message}</p>}
  </form>;
}
