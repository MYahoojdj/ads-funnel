"use client";

import { finishMediaUpload, signMediaUpload } from "@/app/admin/(protected)/actions";
import { acceptedMedia, mediaBucket, type MediaKind } from "@/lib/admin/media";
import { createPublicSupabaseClient } from "@/lib/supabase/client";
import { AdminForm } from "./AdminForm";
import { button, input, label } from "./styles";

async function upload(form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, error: "Choose a file to upload." } as const;

  form.delete("file");
  form.set("name", file.name);
  form.set("mime", file.type);
  form.set("size", String(file.size));

  const signed = await signMediaUpload(form);
  if (!signed.ok) return signed;

  const supabase = createPublicSupabaseClient(signed.config);
  const { error } = await supabase.storage.from(mediaBucket)
    .uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type, cacheControl: "3600" });
  if (error) return { ok: false, error: "The file could not be uploaded to Storage. Try again." } as const;

  form.set("path", signed.path);
  return finishMediaUpload(form);
}

export function MediaUpload({ funnelId, stepId, kind, confirmReplacement }: {
  funnelId: string; stepId: string; kind: MediaKind; confirmReplacement?: string;
}) {
  const accept = Object.keys(acceptedMedia[kind]).map((extension) => "." + extension).join(",");
  return (
    <AdminForm action={upload} reset confirm={confirmReplacement} successText={"The " + kind + " file was uploaded."}>
      <input name="funnelId" type="hidden" value={funnelId} />
      <input name="stepId" type="hidden" value={stepId} />
      <input name="kind" type="hidden" value={kind} />
      <label className={label}>Upload {kind}
        <input name="file" type="file" required accept={accept} className={input + " file:me-3 file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-sm"} />
      </label>
      <p className="mt-1 text-xs text-slate-600">Up to 20 MB. {accept.replaceAll(",", ", ")}</p>
      <button type="submit" className={button + " mt-2"}>
        <span className="group-disabled:hidden">Upload file</span>
        <span className="hidden group-disabled:inline">Uploading…</span>
      </button>
    </AdminForm>
  );
}
