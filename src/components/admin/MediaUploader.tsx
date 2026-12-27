"use client";

import { useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { MediaAsset } from "@/types/database";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/x-icon",
];

interface MediaUploaderProps {
  label?: string;
  folder?: string;
  onUploaded: (publicUrl: string, asset?: MediaAsset) => void;
}

export function MediaUploader({
  label = "Upload Image",
  folder = "uploads",
  onUploaded,
}: MediaUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Unsupported file type. Use JPG, PNG, WebP, GIF, SVG, or ICO.");
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("File exceeds the 10 MB limit.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${folder}/${Date.now()}-${safeName}`;

      const { error: uploadErr } = await supabase.storage
        .from("portfolio-media")
        .upload(storagePath, file, { upsert: true, contentType: file.type });

      if (uploadErr) {
        setError(uploadErr.message);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("portfolio-media")
        .getPublicUrl(storagePath);

      const publicUrl = urlData.publicUrl;

      const { data: assetRow } = await supabase
        .from("media_assets")
        .insert({
          file_name: file.name,
          storage_path: storagePath,
          public_url: publicUrl,
          mime_type: file.type,
          size_bytes: file.size,
        })
        .select("*")
        .single();

      onUploaded(publicUrl, assetRow ?? undefined);
    } catch {
      setError("Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-elevated border border-line hover:border-accent/60 text-xs font-mono uppercase tracking-[0.12em] text-ink rounded-sm cursor-pointer transition-colors">
        {uploading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
        ) : (
          <Upload className="w-3.5 h-3.5 text-accent" />
        )}
        <span>{uploading ? "Uploading..." : label}</span>
        <input
          type="file"
          accept={ALLOWED_TYPES.join(",")}
          onChange={handleFileChange}
          disabled={uploading}
          className="hidden"
        />
      </label>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
