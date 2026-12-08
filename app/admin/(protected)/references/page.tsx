import { ReferenceDashboard } from "@/components/admin/ReferenceDashboard";
import { readReferences } from "@/lib/admin/data";

export default async function ReferencesPage() {
  return <ReferenceDashboard references={await readReferences()} />;
}
