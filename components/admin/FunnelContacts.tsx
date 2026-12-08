import { saveContact, toggleContact } from "@/app/admin/(protected)/actions";
import type { Contact } from "@/lib/types";
import { Icon } from "../Icon";
import { AdminForm } from "./AdminForm";
import { button, disclosure, input, label, panel, primaryButton } from "./styles";

function ContactForm({ funnelId, contact }: { funnelId: string; contact?: Contact }) {
  return (
    <AdminForm action={saveContact} successText={contact ? "Contact saved." : "Contact added."} reset={!contact}>
      <input name="funnelId" type="hidden" value={funnelId} />
      <input name="contactId" type="hidden" value={contact?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Label
          <input name="label" className={input} required maxLength={100} defaultValue={contact?.label} />
        </label>
        <label className={label}>WhatsApp number
          <input name="number" type="tel" className={input} required defaultValue={contact?.whatsapp_number}
            placeholder="+92 300 1234567" aria-describedby={contact?.id ?? "new-contact-hint"} />
          <span id={contact?.id ?? "new-contact-hint"} className="text-xs font-normal text-slate-600">Include the country code.</span>
        </label>
        <label className={label}>Weight
          <input name="weight" type="number" className={input} required min={1} max={2147483647} defaultValue={contact?.weight ?? 1} />
        </label>
        <label className="self-center text-sm font-medium text-slate-800">
          <input key={String(contact?.active)} name="active" type="checkbox" defaultChecked={contact?.active ?? true} className="me-2 h-4 w-4" />
          Active
        </label>
      </div>
      <button type="submit" className={primaryButton + " mt-4 w-full sm:w-auto"}>{contact ? "Save contact" : "Add contact"}</button>
    </AdminForm>
  );
}

export function FunnelContacts({ funnelId, contacts }: { funnelId: string; contacts: Contact[] }) {
  return (
    <section className="space-y-3" aria-labelledby="contacts">
      <h2 id="contacts" className="flex scroll-mt-[calc(8rem+env(safe-area-inset-top))] items-center gap-2 text-xl font-bold tracking-tight"><Icon name="whatsapp" className="size-5 text-emerald-700" />WhatsApp contacts</h2>
      <details open={contacts.length === 0} className={panel}>
        <summary className={disclosure}>Add a contact</summary>
        <div className="pt-4"><ContactForm funnelId={funnelId} /></div>
      </details>
      {contacts.map((contact) => (
        <div key={contact.id} className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="break-words font-semibold">{contact.label}</h3>
              <p className="text-sm text-slate-600">
                <bdi dir="ltr">+{contact.whatsapp_number}</bdi> · {contact.active ? "Active" : "Inactive"} · Weight {contact.weight}
              </p>
            </div>
            <AdminForm action={toggleContact} successText={contact.active ? "Contact deactivated." : "Contact activated."}>
              <input name="funnelId" type="hidden" value={funnelId} />
              <input name="contactId" type="hidden" value={contact.id} />
              <input name="active" type="hidden" value={String(!contact.active)} />
              <button type="submit" className={button}>{contact.active ? "Deactivate" : "Activate"}</button>
            </AdminForm>
          </div>
          <details className="mt-3">
            <summary className={disclosure}>Edit contact</summary>
            <div className="pt-3"><ContactForm key={contact.whatsapp_number} funnelId={funnelId} contact={contact} /></div>
          </details>
        </div>
      ))}
    </section>
  );
}
