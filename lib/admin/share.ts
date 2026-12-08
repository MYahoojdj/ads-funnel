export const campaignFields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type Campaign = Partial<Record<(typeof campaignFields)[number], string>>;

export const presets = {
  facebook: ["facebook", "paid-social"], instagram: ["instagram", "paid-social"],
  tiktok: ["tiktok", "paid-social"], google: ["google", "cpc"],
  whatsapp: ["whatsapp", "messaging"], email: ["email", "email"], custom: ["", ""],
} as const;

export function campaignValue(value: string) {
  return value.trim().toLowerCase().normalize("NFKC")
    .replace(/[^\p{L}\p{N}._~-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 200);
}

export function campaignValues(source: Campaign) {
  const campaign: Campaign = {};
  for (const field of campaignFields) {
    const value = campaignValue(source[field] ?? "");
    if (value) campaign[field] = value;
  }
  return campaign;
}

export function campaignUrl(base: string, campaign: Campaign) {
  try {
    const url = new URL(base.trim());
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return "";
    for (const field of campaignFields) {
      const value = campaignValue(campaign[field] ?? "");
      if (value) url.searchParams.set(field, value);
      else url.searchParams.delete(field);
    }
    return url.href;
  } catch {
    return "";
  }
}

export function escapeAttribute(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
