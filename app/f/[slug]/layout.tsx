import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requirePublicFunnel } from "@/lib/funnel/public";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function FunnelLayout({ children, params }: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Check visibility above the loading boundary so unknown funnels return a 404.
  await requirePublicFunnel(slug);
  return children;
}
