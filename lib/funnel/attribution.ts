export const utmFields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export const maxUtmLength = 200;
export const maxReferrerLength = 500;
export const minSessionIdLength = 8;
export const maxSessionIdLength = 64;

export function missingUtmTermColumn(error: { code: string; message: string } | null) {
  return !!error && ["42703", "PGRST204"].includes(error.code) && error.message.includes("utm_term");
}

type SearchValues = Record<string, string | string[] | undefined>;
export type UtmAttribution = Partial<Record<(typeof utmFields)[number], string>>;
export type Attribution = UtmAttribution & { referrer?: string };

export function readUtmParams(params: URLSearchParams | SearchValues) {
  const attribution: UtmAttribution = {};
  for (const field of utmFields) {
    const value = params instanceof URLSearchParams ? params.get(field) : params[field];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) attribution[field] = first.slice(0, maxUtmLength);
  }
  return attribution;
}

export function withUtmParams(path: string, searchParams: SearchValues) {
  const params = new URLSearchParams(readUtmParams(searchParams));
  for (const field of ["fbclid", "gclid"]) {
    const value = searchParams[field];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) params.set(field, first.slice(0, maxUtmLength));
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
