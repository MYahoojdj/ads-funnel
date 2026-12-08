import type { FunnelLanguage } from "./types";

export const funnelMessages = {
  en: {
    next: "Next",
    back: "Back",
    step: (position: number, total: number) => `Step ${position} of ${total}`,
    stepContent: "Step content",
    stepNavigation: "Step navigation",
    audio: "Audio",
    video: "Video",
    openLink: "Open link",
    contact: "Contact on WhatsApp",
    loading: "Loading funnel",
    unavailable: "Funnel unavailable",
    notFound: "This funnel is unavailable.",
    noSteps: "This funnel has no steps yet.",
    notConfigured: "Service not configured",
    tryLater: "Please try again later.",
    noContact: "No WhatsApp contact is available right now.",
  },
  ur: {
    next: "اگلا مرحلہ",
    back: "پچھلا مرحلہ",
    step: (position: number, total: number) => `مرحلہ ${position} از ${total}`,
    stepContent: "مرحلے کا مواد",
    stepNavigation: "مرحلے کی نیویگیشن",
    audio: "آڈیو",
    video: "ویڈیو",
    openLink: "لنک کھولیں",
    contact: "واٹس ایپ پر رابطہ کریں",
    loading: "صفحہ لوڈ ہو رہا ہے",
    unavailable: "صفحہ دستیاب نہیں",
    notFound: "یہ صفحہ دستیاب نہیں ہے۔",
    noSteps: "اس صفحے پر ابھی کوئی مرحلہ موجود نہیں ہے۔",
    notConfigured: "سروس ابھی ترتیب نہیں دی گئی",
    tryLater: "براہ کرم کچھ دیر بعد دوبارہ کوشش کریں۔",
    noContact: "اس وقت واٹس ایپ پر کوئی رابطہ دستیاب نہیں ہے۔",
  },
} satisfies Record<FunnelLanguage, Record<string, string | ((position: number, total: number) => string)>>;

export function funnelDirection(language: FunnelLanguage) {
  return language === "ur" ? "rtl" : "ltr";
}
