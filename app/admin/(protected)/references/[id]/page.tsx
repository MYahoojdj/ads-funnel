import Link from "next/link";
import { notFound } from "next/navigation";
import { ReferenceForm } from "@/components/admin/ReferenceForm";
import { ReferenceLeads } from "@/components/admin/ReferenceLeads";
import { button } from "@/components/admin/styles";
import { requireAdmin } from "@/lib/auth/admin";
import { readReferenceLeads } from "@/lib/admin/data";
import type { ReferenceLink } from "@/lib/types";

export default async function EditReferencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("reference_links").select("*").eq("id", id).maybeSingle<ReferenceLink>();
  if (error) throw new Error("Could not load the reference.");
  if (!data) notFound();
  return <div className="mx-auto max-w-2xl space-y-4">
    <header className="flex items-center justify-between border-b border-slate-200 pb-3"><div><Link href="/admin/references" className="text-sm text-slate-600 hover:underline">References</Link><h1 className="text-xl font-bold sm:text-2xl">Edit reference</h1></div><Link href="/admin/references" className={button}>Back</Link></header>
    <ReferenceForm reference={data} />
    {data.platform === "lead_form" && <ReferenceLeads leads={await readReferenceLeads(data.id)} slug={data.slug} />}
  </div>;
}
