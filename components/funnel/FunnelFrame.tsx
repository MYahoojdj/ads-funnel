import "../mobile.css";
import type { CSSProperties, ReactNode } from "react";
import localFont from "next/font/local";
import { funnelDirection, funnelMessages } from "@/lib/i18n";
import type { FunnelLanguage } from "@/lib/types";

const urdu = localFont({
  src: "../../app/f/[slug]/fonts/noto-sans-arabic.woff2",
  weight: "400 700",
  preload: false,
  display: "swap",
});

export function FunnelFrame({ language, children, style, embedded = false, fit = false }: {
  language: FunnelLanguage;
  children: ReactNode;
  style?: CSSProperties;
  embedded?: boolean;
  fit?: boolean;
}) {
  const font = language === "ur" ? urdu.className : "";
  const Container = embedded ? "section" : "main";
  const layout = embedded
    ? "min-h-0 flex-1 rounded-2xl border border-slate-200 p-2 sm:p-3"
    : fit
      ? "funnel-viewport pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-[max(0.5rem,env(safe-area-inset-top))] [--page-gutter:0.5rem]"
      : "min-h-dvh pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] [--page-gutter:0.75rem] sm:py-12";
  return (
    <Container lang={language} dir={funnelDirection(language)} style={style}
      className={`funnel-surface safe-gutters flex justify-center text-slate-950 ${layout} ${font}`}>
      <div className="flex w-full min-w-0 max-w-[520px] flex-col">{children}</div>
    </Container>
  );
}

export function FunnelMessage({ title, detail, language = "en" }: {
  title: string;
  detail: string;
  language?: FunnelLanguage;
}) {
  return (
    <FunnelFrame language={language}>
      <section className="my-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold leading-snug">{title}</h1>
        <p className="mt-3 leading-relaxed text-slate-600">{detail}</p>
      </section>
    </FunnelFrame>
  );
}

export function FunnelServiceMessage({ status }: { status: "unconfigured" | "unavailable" }) {
  const messages = funnelMessages.en;
  const title = status === "unconfigured" ? messages.notConfigured : messages.unavailable;
  return <FunnelMessage title={title} detail={messages.tryLater} />;
}

export function FunnelLoading({ language = "en" }: { language?: FunnelLanguage }) {
  return (
    <FunnelFrame language={language}>
      <div role="status" className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm motion-safe:animate-pulse sm:p-8">
        <span className="sr-only">{funnelMessages[language].loading}</span>
        <div aria-hidden="true" className="h-4 w-20 rounded bg-slate-200" />
        <div aria-hidden="true" className="h-9 w-3/4 rounded-lg bg-slate-200" />
        <div aria-hidden="true" className="h-16 rounded-lg bg-slate-200" />
        <div aria-hidden="true" className="h-12 rounded-xl bg-slate-200" />
      </div>
    </FunnelFrame>
  );
}
