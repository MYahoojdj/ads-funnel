export const mediaBucket = "funnel-media";
export const maxMediaBytes = 20 * 1024 * 1024;

export const acceptedMedia = {
  audio: { mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg" },
  video: { mp4: "video/mp4", webm: "video/webm" },
} as const;

export type MediaKind = keyof typeof acceptedMedia;

export function extensionFor(name: string, mime: string, kind: MediaKind) {
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot + 1).toLowerCase() : null;
  const types: Record<string, string> = acceptedMedia[kind];
  return extension && Object.hasOwn(types, extension) && types[extension] === mime ? extension : null;
}
