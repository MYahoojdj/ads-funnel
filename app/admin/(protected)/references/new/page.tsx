import Link from "next/link";
import { ReferenceCreator } from "@/components/admin/ReferenceCreator";
import { button } from "@/components/admin/styles";

export default function NewReferencePage() {
  return <div className="mx-auto max-w-2xl space-y-4">
    <header className="flex items-center justify-between border-b border-slate-200 pb-3"><div><Link href="/admin/references" className="text-sm text-slate-600 hover:underline">References</Link><h1 className="text-xl font-bold sm:text-2xl">Create reference</h1></div><Link href="/admin/references" className={button}>Back</Link></header>
    <ReferenceCreator />
  </div>;
}
