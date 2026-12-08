import Link from "next/link";
import type { ReactNode } from "react";
import { LogoutButton } from "@/app/admin/LogoutButton";
import { button } from "./styles";

export function AdminShell({ children, signedIn = false }: { children: ReactNode; signedIn?: boolean }) {
  return (
    <div className="[--admin-header-height:3rem]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
        <nav aria-label="Admin navigation"
          className="safe-gutters mx-auto flex min-h-[var(--admin-header-height)] max-w-7xl items-center justify-between gap-2 [--page-gutter:0.75rem] sm:[--page-gutter:1rem]">
          <Link href="/admin" className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-bold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
            <span className="rounded-md bg-teal-950 px-2 py-1 leading-none text-white">Ads</span>
            <span>Admin</span>
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/admin" className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700 sm:min-h-9">Funnels</Link>
            {signedIn && <Link href="/admin/references" className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700 sm:min-h-9">References</Link>}
            {signedIn && <LogoutButton className={button} />}
          </div>
        </nav>
      </header>
      <main className="safe-gutters mx-auto max-w-7xl pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 [--page-gutter:0.75rem] sm:[--page-gutter:1rem]">
        {children}
      </main>
    </div>
  );
}
