"use client";

import { useState } from "react";
import type { ReferenceLead } from "@/lib/types";
import { panel, primaryButton } from "./styles";

function csv(value: string) {
  const spreadsheetSafe = /^[\s]*[=+\-@]/.test(value) || /^[\t\r]/.test(value) ? "'" + value : value;
  return `"${spreadsheetSafe.replace(/"/g, '""')}"`;
}

export function ReferenceLeads({ leads, slug }: { leads: ReferenceLead[]; slug: string }) {
  const [error, setError] = useState("");
  function download() {
    try {
      const rows = [["Name", "WhatsApp number", "Consent", "Submitted at"], ...leads.map((lead) => [
        lead.full_name, "+" + lead.whatsapp_number, lead.consent ? "Yes" : "No", new Date(lead.created_at).toISOString(),
      ])];
      const content = "\uFEFF" + rows.map((row) => row.map(csv).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `leads-${slug}.csv`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError("");
    } catch {
      setError("The CSV could not be downloaded. Please try again.");
    }
  }

  return <section aria-labelledby="reference-leads-title" className={panel + " space-y-3"}>
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 id="reference-leads-title" className="text-lg font-bold">Submitted leads</h2><p className="text-sm text-slate-600">{leads.length} total</p></div>
      <button type="button" className={primaryButton} onClick={download} disabled={!leads.length}>Export CSV</button></div>
    {!leads.length ? <p className="text-sm text-slate-600">No one has submitted this form yet.</p> :
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs text-slate-600"><th className="px-2 py-2">Name</th><th className="px-2 py-2">WhatsApp</th><th className="px-2 py-2">Consent</th><th className="px-2 py-2">Submitted</th></tr></thead><tbody>
        {leads.map((lead) => <tr key={lead.id} className="border-b border-slate-100"><td className="px-2 py-2">{lead.full_name}</td><td className="px-2 py-2"><bdi>+{lead.whatsapp_number}</bdi></td><td className="px-2 py-2">{lead.consent ? "Yes" : "No"}</td><td className="px-2 py-2">{new Date(lead.created_at).toLocaleString()}</td></tr>)}
      </tbody></table></div>}
    {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
  </section>;
}
