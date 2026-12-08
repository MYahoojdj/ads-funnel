import type { FunnelPlatform } from "@/lib/types";
import { Icon, type IconName } from "../Icon";
import { Dropdown, type DropdownOption } from "./Dropdown";

const platforms = {
  facebook: { name: "Facebook", icon: "facebook", color: "text-blue-700" },
  tiktok: { name: "TikTok", icon: "tiktok", color: "text-slate-900" },
  other: { name: "Other", icon: "globe", color: "text-slate-600" },
} satisfies Record<FunnelPlatform, { name: string; icon: IconName; color: string }>;

export function PlatformLabel({ platform }: { platform: FunnelPlatform }) {
  const { name, icon, color } = platforms[platform];
  return <span className="inline-flex items-center gap-1"><Icon name={icon} className={"size-4 " + color} />{name}</span>;
}

export function PlatformSelect({ value, onChange }: { value: FunnelPlatform; onChange: (value: FunnelPlatform) => void }) {
  return <Dropdown label="Platform" name="platform" value={value} onChange={onChange} options={platformOptions} />;
}

const platformOptions: DropdownOption<FunnelPlatform>[] = (["facebook", "tiktok", "other"] as const).map((value) => ({
  value, label: platforms[value].name, icon: platforms[value].icon, iconClassName: platforms[value].color,
}));
