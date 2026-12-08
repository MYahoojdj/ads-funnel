"use client";

import { useState } from "react";
import { saveContact, toggleContact } from "@/app/admin/(protected)/actions";
import type { Contact } from "@/lib/types";
import { Icon } from "../Icon";
import { AdminForm } from "./AdminForm";
import { EmptyState, Modal } from "./WorkspaceUI";
import { button, input, label, panel, primaryButton } from "./styles";

export function WorkspaceContacts({ funnelId, contacts }: { funnelId: string; contacts: Contact[] }) {
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const activeWeight = contacts.reduce((sum, contact) => contact.active ? sum + contact.weight : sum, 0);
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Icon name="whatsapp" className="size-5 text-emerald-700" />WhatsApp contacts</h2>
      <button type="button" className={primaryButton + " gap-1.5"} onClick={() => setEditing("new")}><Icon name="plus" className="size-4" />Add contact</button>
    </div>
    {!contacts.length && <EmptyState title="No WhatsApp contacts yet"><p className="mt-2 text-sm text-slate-600">Add an active contact before publishing.</p></EmptyState>}
    {contacts.map((contact) => {
      const share = activeWeight && contact.active ? contact.weight / activeWeight : 0;
      return <article key={contact.id} className={panel + " space-y-3"}>
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-teal-100 font-bold text-teal-900">{Array.from(contact.label)[0]?.toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold [overflow-wrap:anywhere]">{contact.label}</h3>
            <p className="text-sm text-slate-600"><bdi>+{contact.whatsapp_number}</bdi> · {contact.active ? "Active" : "Inactive"}</p>
          </div>
          <button type="button" className={button} onClick={() => setEditing(contact)}>Edit</button>
        </div>
        <div className="space-y-1">
          <p className="flex justify-between gap-2 text-sm"><span>Traffic share</span><strong>{new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 }).format(share)}</strong></p>
          <progress aria-label={contact.label + " traffic share"} value={share} max={1} className="block h-2 w-full accent-teal-700" />
        </div>
        <AdminForm action={toggleContact} successText={contact.active ? "Contact deactivated." : "Contact activated."}>
          <input type="hidden" name="funnelId" value={funnelId} /><input type="hidden" name="contactId" value={contact.id} />
          <input type="hidden" name="active" value={String(!contact.active)} />
          <button type="submit" className={button} role="switch" aria-label={contact.label + " active"} aria-checked={contact.active}>{contact.active ? "Turn off" : "Turn on"}</button>
        </AdminForm>
      </article>;
    })}
    {editing && <ContactDrawer funnelId={funnelId} contact={editing === "new" ? undefined : editing} close={() => setEditing(null)} />}
  </div>;
}

function ContactDrawer({ funnelId, contact, close }: { funnelId: string; contact?: Contact; close: () => void }) {
  const [weight, setWeight] = useState(String(contact?.weight ?? 1));
  return <Modal title={contact ? "Edit WhatsApp contact" : "Add WhatsApp contact"} icon="whatsapp" onClose={close} drawer>
    <AdminForm action={saveContact} successText={contact ? "Contact saved." : "Contact added."} onSuccess={close}>
      <input type="hidden" name="funnelId" value={funnelId} /><input type="hidden" name="contactId" value={contact?.id ?? ""} />
      <div className="grid gap-4">
        <label className={label}>Label<input className={input} name="label" defaultValue={contact?.label} maxLength={100} required /></label>
        <label className={label}>WhatsApp number<input className={input} type="tel" name="number" required defaultValue={contact ? "+" + contact.whatsapp_number : ""} /></label>
        <label className={label}>Weight<input className={input} type="number" name="weight" min={1} max={2147483647} value={weight} onChange={(event) => setWeight(event.target.value)} required /></label>
        <input className="h-11 w-full accent-teal-700" type="range" aria-label="Adjust traffic weight" min={1}
          max={Math.max(100, contact?.weight ?? 0, Number(weight) || 0)} value={Number(weight) || 1} onChange={(event) => setWeight(event.target.value)} />
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="active" className="size-5" defaultChecked={contact?.active ?? true} /> Active</label>
        <button className={primaryButton} type="submit">Save contact</button>
      </div>
    </AdminForm>
  </Modal>;
}
