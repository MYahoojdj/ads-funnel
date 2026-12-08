import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminToast } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth/admin";

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <AdminShell signedIn>{children}<AdminToast /></AdminShell>;
}
