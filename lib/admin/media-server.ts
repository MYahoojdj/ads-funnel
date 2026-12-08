import "server-only";
import { randomBytes } from "node:crypto";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";
import { mediaBucket } from "./media";

export function createMediaPath(slug: string, position: number, name: string, extension: string) {
  const stem = name.slice(0, name.lastIndexOf(".")).normalize("NFKD").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 60).replace(/^-+|-+$/g, "") || "media";
  return [slug, position, stem + "-" + randomBytes(4).toString("hex") + "." + extension].join("/");
}

export function bucketPath(value: string) {
  const config = getPublicSupabaseConfig();
  if (!config) return null;
  try {
    const url = new URL(value);
    const base = new URL(config.url);
    const prefix = base.pathname.replace(/\/$/, "") + "/storage/v1/object/public/" + mediaBucket + "/";
    const path = decodeURIComponent(url.pathname);
    if (url.origin !== base.origin || !path.startsWith(prefix)) return null;
    return path.slice(prefix.length) || null;
  } catch {
    return null;
  }
}
