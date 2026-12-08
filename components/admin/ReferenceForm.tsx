"use client";

import { useState } from "react";
import type { ReferenceLink, ReferenceDestinationKind, ReferencePlatform } from "@/lib/types";
import { AdminForm } from "./AdminForm";
import { input, label, panel, primaryButton } from "./styles";
import { saveReference } from "@/app/admin/(protected)/references-actions";

const kinds: Record<ReferencePlatform, { value: ReferenceDestinationKind; label: string }[]> = {
  whatsapp: [{ value: "number", label: "WhatsApp number" }, { value: "group", label: "Group invite link" }, { value: "channel", label: "Channel link" }],
  messenger: [{ value: "profile", label: "Messenger profile URL" }],
  custom: [{ value: "custom", label: "Custom URL" }],
};

export function ReferenceForm({ reference }: { reference?: ReferenceLink }) {
  const [platform, setPlatform] = useState<ReferencePlatform>(reference?.platform ?? "whatsapp");
  const [kind, setKind] = useState<ReferenceDestinationKind>(reference?.destination_kind ?? "number");
  const available = kinds[platform];
  const selectedKind = available.some((option) => option.value === kind) ? kind : available[0].value;
  const destinationLabel = selectedKind === "number" ? "WhatsApp number (include country code)"
    : selectedKind === "group" ? "WhatsApp group invite URL"
    : selectedKind === "channel" ? "WhatsApp channel URL"
    : selectedKind === "profile" ? "Messenger profile URL" : "Destination URL";
  const placeholder = selectedKind === "number" ? "+1 202 555 0142"
    : selectedKind === "group" ? "https://chat.whatsapp.com/..."
    : selectedKind === "channel" ? "https://whatsapp.com/channel/..." : "https://...";

  return <AdminForm action={saveReference} successText={reference ? "Reference updated." : "Reference created."} className={panel + " grid gap-4"}>
    <input type="hidden" name="id" value={reference?.id ?? ""} />
    <label className={label}>Name<input className={input} name="name" maxLength={160} defaultValue={reference?.name} required /></label>
    <label className={label}>Public slug<input className={input} name="slug" pattern="[a-z0-9-]{3,40}" maxLength={40} defaultValue={reference?.slug} placeholder="my-campaign" required /><span className="text-xs font-normal text-slate-600">Public page: /r/{reference?.slug || "your-slug"}</span></label>
    <label className={label}>Platform<select className={input} name="platform" value={platform} onChange={(event) => { const value = event.target.value as ReferencePlatform; setPlatform(value); setKind(kinds[value][0].value); }}>
      <option value="whatsapp">WhatsApp</option><option value="messenger">Facebook Messenger</option><option value="custom">Custom</option>
    </select></label>
    <label className={label}>Destination type<select className={input} name="destinationKind" value={selectedKind} onChange={(event) => setKind(event.target.value as ReferenceDestinationKind)}>
      {available.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select></label>
    <label className={label}>{destinationLabel}<input className={input} name="destination" defaultValue={reference?.destination_kind === "number" ? "+" + reference.destination : reference?.destination} placeholder={placeholder} type={selectedKind === "number" ? "tel" : "url"} required /></label>
    <label className={label}>Number of repeated icons<input className={input} name="iconCount" type="number" min={1} max={100} defaultValue={reference?.icon_count ?? 12} required /></label>
    <button className={primaryButton} type="submit">{reference ? "Save reference" : "Create reference"}</button>
  </AdminForm>;
}
