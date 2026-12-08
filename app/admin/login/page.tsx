import { AdminShell } from "@/components/admin/AdminShell";
import type { Metadata } from "next";
import { safeAdminPath } from "@/lib/auth/redirect";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Admin sign in" };

const inputClass = "min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/30";

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ next?: string | string[]; error?: string | string[] }>;
}) {
  const { next, error } = await searchParams;

  return (
    <AdminShell><section className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <h1 className="text-2xl font-semibold">Admin sign in</h1>
      <form action={signIn} className="mt-6 grid gap-4">
        <input type="hidden" name="next" value={safeAdminPath(next)} />
        {error === "1" && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">Invalid email or password</p>
        )}
        <label className="grid gap-1.5 text-sm font-medium">
          Email
          <input name="email" type="email" autoComplete="username" maxLength={254} required className={inputClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Password
          <input name="password" type="password" autoComplete="current-password" maxLength={1024} required className={inputClass} />
        </label>
        <button type="submit" className="min-h-12 rounded-xl bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
          Sign in
        </button>
      </form>
    </section></AdminShell>
  );
}
