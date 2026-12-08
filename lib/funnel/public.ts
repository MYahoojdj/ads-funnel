import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { createAnonServerClient } from "@/lib/supabase/server";
import type { Funnel, FunnelStep } from "@/lib/types";
import { funnelSlug, stepPosition } from "./validation";

export type PublicFunnel = Pick<Funnel, "id" | "slug" | "name" | "language" | "theme"> & {
  funnel_steps: Pick<FunnelStep,
    "position" | "title" | "body" | "audio_url" | "video_url" | "image_url" | "image_alt" | "link_url" | "link_label" | "button_label" | "is_last"
  >[];
};

export type FunnelPageProps = {
  params: Promise<{ slug: string; step?: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const readPublicFunnel = cache(async (slug: string) => {
  if (!funnelSlug.safeParse(slug).success) return { status: "missing" } as const;

  const supabase = await createAnonServerClient();
  if (!supabase) return { status: "unconfigured" } as const;

  const { data, error } = await supabase.from("funnels")
    .select("id, slug, name, language, theme, funnel_steps(*)")
    .eq("slug", slug)
    .eq("status", "live")
    .order("position", { referencedTable: "funnel_steps" })
    .maybeSingle<PublicFunnel>();

  if (error) return { status: "unavailable" } as const;
  if (!data) return { status: "missing" } as const;
  return { status: "ready", funnel: data } as const;
});

export async function requirePublicFunnel(slug: string) {
  const result = await readPublicFunnel(slug);
  if (result.status === "missing") notFound();
  return result;
}

export function findStepIndex(funnel: PublicFunnel, step?: string) {
  if (step === undefined) return funnel.funnel_steps.length ? 0 : -1;
  const position = stepPosition.safeParse(step);
  if (!position.success) return -1;
  return funnel.funnel_steps.findIndex((entry) => entry.position === position.data);
}

export async function funnelMetadata({ params }: Pick<FunnelPageProps, "params">): Promise<Metadata> {
  const { slug, step } = await params;
  const result = await readPublicFunnel(slug);
  let title = "Funnel";
  if (result.status === "ready") {
    const { funnel } = result;
    const entry = funnel.funnel_steps[findStepIndex(funnel, step)];
    title = entry ? `${entry.title} | ${funnel.name}` : funnel.name;
  }

  return { title, robots: { index: false, follow: false } };
}
