"use client";

import { useEffect, useRef } from "react";
import {
  maxReferrerLength, maxSessionIdLength, minSessionIdLength, readUtmParams, utmFields,
  type Attribution,
} from "@/lib/funnel/attribution";

const sessionKey = "ads-funnel-session";
const attributionKey = "ads-funnel-attribution";
let memorySessionId: string | undefined;
const memoryAttribution = new Map<string, Attribution>();

function getSessionId() {
  try {
    const stored = localStorage.getItem(sessionKey);
    if (stored && stored.length >= minSessionIdLength && stored.length <= maxSessionIdLength) {
      return stored;
    }
  } catch {
    // The module-level value survives navigation when storage is blocked.
  }

  memorySessionId ??= typeof crypto.randomUUID === "function" ? crypto.randomUUID() :
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  try {
    localStorage.setItem(sessionKey, memorySessionId);
  } catch {
    // Continue with the in-memory ID.
  }
  return memorySessionId;
}

function getAttribution(slug: string) {
  const known = memoryAttribution.get(slug);
  if (known) return known;
  const key = attributionKey + ":" + slug;

  let stored: string | null = null;
  try {
    stored = sessionStorage.getItem(key);
  } catch {
    // Use the current URL and referrer when storage is blocked.
  }

  const params = new URLSearchParams(stored ?? window.location.search);
  const referrer = (stored === null ? document.referrer : params.get("referrer"))?.slice(0, maxReferrerLength);
  const attribution = { ...readUtmParams(params), ...(referrer ? { referrer } : {}) };
  memoryAttribution.set(slug, attribution);

  if (stored === null) {
    try {
      sessionStorage.setItem(key, new URLSearchParams(attribution).toString());
    } catch {
      // Continue with the attribution already in memory.
    }
  }
  return attribution;
}

function sendEvent(event: Attribution & {
  funnel_slug: string;
  step_position: number;
  session_id: string;
  type: "view" | "click";
}) {
  const body = JSON.stringify(event);
  try {
    if (navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) return;
  } catch {
    // Fall back to fetch if the browser cannot queue a beacon.
  }
  void fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function Tracker({ slug, position }: { slug: string; position: number }) {
  const sentView = useRef(false);

  useEffect(() => {
    const step = document.getElementById("funnel-step");
    if (!step) return;

    const attribution = getAttribution(slug);
    const sessionId = getSessionId();
    const event = { ...attribution, funnel_slug: slug, step_position: position, session_id: sessionId };
    if (!sentView.current) {
      sentView.current = true;
      sendEvent({ ...event, type: "view" });
    }

    // Decorate the real link so keyboard activation and opening it in a new tab work too.
    const contact = step.querySelector<HTMLAnchorElement>("a[data-funnel-contact]");
    if (contact) {
      const url = new URL(contact.href);
      url.searchParams.set("sid", sessionId);
      for (const field of [...utmFields, "referrer"] as const) {
        const value = attribution[field];
        if (value) url.searchParams.set(field, value);
        else url.searchParams.delete(field);
      }
      contact.href = url.href;
    }

    const trackClick = (click: MouseEvent) => {
      if (click.type === "auxclick" && click.button !== 1) return;
      if (click.target instanceof Element && click.target.closest("a[data-funnel-click]")) {
        sendEvent({ ...event, type: "click" });
      }
    };
    step.addEventListener("click", trackClick);
    step.addEventListener("auxclick", trackClick);
    return () => {
      step.removeEventListener("click", trackClick);
      step.removeEventListener("auxclick", trackClick);
    };
  }, [slug, position]);

  return null;
}
