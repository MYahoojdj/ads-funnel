export type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json };

export type FunnelPlatform = "facebook" | "tiktok" | "other";
export type FunnelStatus = "draft" | "live" | "paused";
export type FunnelLanguage = "en" | "ur";
export type FunnelEventType = "view" | "click" | "whatsapp_click";
export type ProfileRole = "admin" | "viewer";
export type ReferencePlatform = "whatsapp" | "messenger" | "custom";
export type ReferenceStatus = "draft" | "live" | "paused";
export type ReferenceDestinationKind = "number" | "group" | "channel" | "profile" | "custom";

export type ReferenceLink = {
  id: string;
  slug: string;
  name: string;
  platform: ReferencePlatform;
  destination_kind: ReferenceDestinationKind;
  destination: string;
  icon_count: number;
  status: ReferenceStatus;
  created_at: string;
  updated_at: string;
};

export type Funnel = {
  id: string;
  slug: string;
  name: string;
  platform: FunnelPlatform;
  status: FunnelStatus;
  language: FunnelLanguage;
  theme: Json;
  stats_reset_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FunnelStep = {
  id: string;
  funnel_id: string;
  position: number;
  title: string;
  body: string;
  audio_url: string | null;
  video_url: string | null;
  image_url: string | null;
  image_alt: string | null;
  link_url: string | null;
  link_label: string | null;
  button_label: string;
  is_last: boolean;
};

export type Contact = {
  id: string;
  funnel_id: string;
  label: string;
  whatsapp_number: string;
  active: boolean;
  weight: number;
  created_at: string;
};

export type FunnelEvent = {
  id: number;
  funnel_id: string;
  step_position: number | null;
  session_id: string | null;
  type: FunnelEventType;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  referrer: string | null;
  user_agent: string | null;
  created_at: string;
};

export type Profile = {
  id: string;
  role: ProfileRole;
};
