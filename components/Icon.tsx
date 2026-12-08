import type { ReactNode } from "react";

const shapes = {
  close: <path d="m6 6 12 12M18 6 6 18" />,
  next: <path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <path d="M20 12H5m6-6-6 6 6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  more: <><circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none" /></>,
  edit: <><path d="m14.5 5.5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" /></>,
  stats: <path d="M4 4v16h16M9 16v-4m5 4V8m5 8V5" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  share: <><path d="M12 15V3m-4 4 4-4 4 4M6 11H5a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2h-1" /></>,
  preview: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
  link: <path d="M10 14l4-4m-5 6-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m0 6a3 3 0 0 0 4 0l4-4a3 3 0 0 0-4-4l-1 1" />,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m3 17 5-4 4 3 4-5 5 5" /></>,
  video: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3-5 3Z" fill="currentColor" strokeWidth="1" /></>,
  audio: <><path d="M3 9h4l5-4v14l-5-4H3Zm13 0a4 4 0 0 1 0 6m2.5-8.5a7 7 0 0 1 0 11" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></>,
  facebook: <path fill="currentColor" stroke="none" d="M22 12a10 10 0 1 0-11.56 9.88v-7H7.9V12h2.54V9.8c0-2.51 1.49-3.9 3.78-3.9 1.1 0 2.25.2 2.25.2v2.47H15.2c-1.25 0-1.64.78-1.64 1.57V12h2.8l-.45 2.88h-2.35v7A10 10 0 0 0 22 12Z" />,
  messenger: <path fill="currentColor" stroke="none" d="M12 2C6.3 2 2 6.2 2 11.7c0 2.9 1.2 5.4 3.3 7.1.2.2.3.4.3.7l.1 2.1c0 .3.3.5.6.4l2.4-1.1c.2-.1.5-.1.7 0 0 0 1.4.4 2.6.4 5.7 0 10-4.2 10-9.7S17.7 2 12 2Zm1.1 13.1-2.6-2.8a1 1 0 0 0-1.2-.2l-3 1.6 3.3-3.5a1 1 0 0 1 1.4 0l2.6 2.8a1 1 0 0 0 1.2.2l3-1.6-3.3 3.5a1 1 0 0 1-1.4 0Z" />,
  tiktok: <path fill="currentColor" stroke="none" d="M14.1 2h3.2c.2 2.2 1.6 3.8 3.7 4.1v3.1a7 7 0 0 1-3.7-1.2v7.6a6.1 6.1 0 1 1-6.1-6.1h.9v3.3a3 3 0 1 0 2 2.8Z" />,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.25" cy="6.75" r="1" fill="currentColor" stroke="none" /></>,
  whatsapp: <><path d="M20.7 8.1a9 9 0 0 1-12.8 11.8L3 21l1.2-4.7A9 9 0 1 1 20.7 8.1Z" /><path fill="currentColor" stroke="none" d="M8.5 7.4h.7c.2 0 .3.1.4.4l.8 1.8c.1.2 0 .4-.1.5l-.6.7c-.1.1-.1.2 0 .4a6.8 6.8 0 0 0 3.1 2.7c.2.1.3.1.4-.1l.8-1c.1-.2.3-.2.5-.1l1.9.9c.2.1.4.2.4.4 0 .5-.2 1.1-.6 1.4-.4.4-1 .6-1.7.5-1.1-.1-2.4-.7-3.7-1.7-1.7-1.3-3.3-3.2-3.3-4.9 0-.8.4-1.6.9-1.9Z" /></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof shapes;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
    {shapes[name]}
  </svg>;
}
