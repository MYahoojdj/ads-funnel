import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminForbidden() {
  return <AdminShell signedIn>
    <section className="mx-auto max-w-sm rounded-xl border border-slate-200 bg-white p-4">
      <h1 className="text-xl font-bold">Access denied</h1>
      <p className="mt-2 text-slate-700">This account needs admin access to use the dashboard.</p>
    </section>
  </AdminShell>;
}
