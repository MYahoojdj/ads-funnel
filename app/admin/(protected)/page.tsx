import { FunnelDashboard } from "@/components/admin/FunnelDashboard";
import { readFunnelList } from "@/lib/admin/data";

export default async function AdminPage() {
  return <FunnelDashboard funnels={await readFunnelList()} />;
}
