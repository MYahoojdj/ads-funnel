"use client";

import { useState } from "react";
import type { ReferenceLink, ReferenceDestinationKind, ReferencePlatform } from "@/lib/types";
import { AdminForm } from "./AdminForm";
import { input, label, panel, primaryButton } from "./styles";
import { saveReference } from "@/app/admin/(protected)/references-actions";
import type { ReferenceTemplateValues } from "@/lib/admin/reference-templates";

const kinds: Record<ReferencePlatform, { value: ReferenceDestinationKind; label: string }[]> = {
  whatsapp: [{ value: "number", label: "WhatsApp number" }, { value: "group", label: "Group invite link" }, { value: "channel", label: "Channel link" }],
  messenger: [{ value: "profile", label: "Messenger profile URL" }],
  custom: [{ value: "custom", label: "Custom URL" }],
  lead_form: [{ value: "lead_form", label: "Lead form" }],
  business_info: [{ value: "business_info", label: "Business information" }],
};

export function ReferenceForm({ reference, initialValues }: { reference?: ReferenceLink; initialValues?: ReferenceTemplateValues }) {
  const [platform, setPlatform] = useState<ReferencePlatform>(reference?.platform ?? initialValues?.platform ?? "whatsapp");
  const [kind, setKind] = useState<ReferenceDestinationKind>(reference?.destination_kind ?? initialValues?.destinationKind ?? "number");
  const [ctaPlatform, setCtaPlatform] = useState<"whatsapp" | "messenger">(reference?.cta_platform ?? (initialValues?.ctaPlatform || "whatsapp"));
  const available = kinds[platform];
  const classic = ["whatsapp", "messenger", "custom"].includes(platform);
  const selectedKind = available.some((option) => option.value === kind) ? kind : available[0].value;
  const destinationLabel = selectedKind === "number" ? "WhatsApp number (include country code)"
    : selectedKind === "group" ? "WhatsApp group invite URL"
    : selectedKind === "channel" ? "WhatsApp channel URL"
    : selectedKind === "profile" ? "Messenger profile URL" : "Destination URL";
  const placeholder = selectedKind === "number" ? "+1 202 555 0142"
    : selectedKind === "group" ? "https://chat.whatsapp.com/..."
    : selectedKind === "channel" ? "https://whatsapp.com/channel/..." : "https://...";
  const ctaPlaceholder = ctaPlatform === "whatsapp" ? "+1 202 555 0142" : "https://m.me/your-page";

  return <AdminForm action={saveReference} successText={reference ? "Reference updated." : "Reference created."} className={panel}>
    <div className="grid gap-5">
    <input type="hidden" name="id" value={reference?.id ?? ""} />
    <label className={label}>Name<input className={input} name="name" maxLength={160} defaultValue={reference?.name ?? initialValues?.name} required /></label>
    <label className={label}>Public slug<input className={input} name="slug" pattern="[a-z0-9-]{3,40}" maxLength={40} defaultValue={reference?.slug ?? initialValues?.slug} placeholder="my-campaign" required /><span className="text-xs font-normal text-slate-600">Public page: /r/{reference?.slug ?? initialValues?.slug ?? "your-slug"}</span></label>
    <label className={label}>Type<select className={input} name="platform" value={platform} onChange={(event) => { const value = event.target.value as ReferencePlatform; setPlatform(value); setKind(kinds[value][0].value); }}>
      <option value="whatsapp">WhatsApp</option><option value="messenger">Facebook Messenger</option><option value="custom">Custom</option>
      <option value="lead_form">Lead form</option><option value="business_info">Business information</option>
    </select></label>
    {classic ? <>
      <label className={label}>Destination type<select className={input} name="destinationKind" value={selectedKind} onChange={(event) => setKind(event.target.value as ReferenceDestinationKind)}>
        {available.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
      <label className={label}>{destinationLabel}<input key={selectedKind} className={input} name="destination" defaultValue={reference ? (reference.destination_kind === "number" ? "+" + reference.destination : reference.destination ?? "") : initialValues?.destination ?? ""} placeholder={placeholder} type={selectedKind === "number" ? "tel" : "url"} required /></label>
      <label className={label}>Number of repeated icons<input className={input} name="iconCount" type="number" min={1} max={100} defaultValue={reference?.icon_count ?? initialValues?.iconCount ?? 12} required /></label>
    </> : <>
      <input type="hidden" name="destinationKind" value={selectedKind} />
      <input type="hidden" name="destination" value="" />
      <input type="hidden" name="iconCount" value={reference?.icon_count ?? initialValues?.iconCount ?? 12} />
      <label className={label}>{platform === "lead_form" ? "What should people know before sharing their details?" : "Business / offer information"}
        <textarea className={input + " min-h-32 resize-y leading-6"} name="description" rows={5} minLength={40} maxLength={3000} defaultValue={reference?.description ?? initialValues?.description ?? ""} required /></label>
      {platform === "business_info" && <>
        <label className={label}>Message destination<select className={input} name="ctaPlatform" value={ctaPlatform} onChange={(event) => setCtaPlatform(event.target.value as "whatsapp" | "messenger")}>
          <option value="whatsapp">WhatsApp</option><option value="messenger">Facebook Messenger</option>
        </select></label>
        <label className={label}>{ctaPlatform === "whatsapp" ? "WhatsApp number (include country code)" : "Messenger profile URL"}
          <input key={ctaPlatform} className={input} name="ctaDestination" type={ctaPlatform === "whatsapp" ? "tel" : "url"}
            defaultValue={reference ? (reference.cta_platform === ctaPlatform ? reference.cta_destination ?? "" : "") : initialValues?.ctaPlatform === ctaPlatform ? initialValues.ctaDestination : ""} placeholder={ctaPlaceholder} required /></label>
        <label className={label}>Call-to-action button text<input className={input} name="ctaLabel" maxLength={80} defaultValue={reference?.cta_label ?? initialValues?.ctaLabel ?? "Message us"} required /></label>
        <input type="hidden" name="privacyUrl" value="" />
      </>}
      {platform === "lead_form" && <>
        <p className="text-sm text-slate-600">Submissions are stored in the admin reference editor and can be exported as CSV.</p>
        <label className={label}>Privacy policy URL<input className={input} name="privacyUrl" type="url" placeholder="https://example.com/privacy" defaultValue={reference?.privacy_url ?? initialValues?.privacyUrl ?? ""} required /></label>
        <input type="hidden" name="ctaPlatform" value="" /><input type="hidden" name="ctaDestination" value="" /><input type="hidden" name="ctaLabel" value="" />
      </>}
    </>}
      <button className={primaryButton + " w-full sm:w-auto"} type="submit">{reference ? "Save reference" : "Create reference"}</button>
    </div>
  </AdminForm>;
}
