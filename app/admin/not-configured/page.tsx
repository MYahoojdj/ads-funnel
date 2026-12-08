import { AdminShell } from "@/components/admin/AdminShell";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin setup" };

export default function AdminNotConfigured() {
  return (
    <AdminShell><section className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <h1 className="text-2xl font-semibold">Service not configured</h1>
      <p className="mt-3 text-slate-700">Set the Supabase project URL and public key to enable admin sign-in.</p>
    </section></AdminShell>
  );
}
