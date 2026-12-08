import { FunnelMessage } from "@/components/funnel/FunnelFrame";
import { funnelMessages } from "@/lib/i18n";

export default function NotFound() {
  const messages = funnelMessages.en;
  return <FunnelMessage title={messages.unavailable} detail={messages.notFound} />;
}
