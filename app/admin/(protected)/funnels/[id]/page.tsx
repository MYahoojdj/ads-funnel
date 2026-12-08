import { FunnelWorkspace } from "@/components/admin/FunnelWorkspace";
import { readAdminFunnel, readContacts } from "@/lib/admin/data";

export default async function EditFunnelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const funnel = await readAdminFunnel(id);
  const contacts = await readContacts(funnel.id);
  return <FunnelWorkspace key={id} funnel={funnel} contacts={contacts} />;
}
