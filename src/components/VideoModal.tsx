"use client";

import { useEffect } from "react";
import { X, Calendar, Film, Layers } from "lucide-react";
import { parseVideoUrl } from "@/lib/video";
import type { Project } from "@/types/database";

interface VideoModalProps {
  project: Project | null;
  onClose: () => void;
}

export function VideoModal({ project, onClose }: VideoModalProps) {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const parsed = parseVideoUrl(project.video_url);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
    >
      <div
        className="relative w-full max-w-5xl bg-surface border border-line rounded-sm overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-line bg-elevated">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent px-2 py-0.5 border border-accent/30 rounded-sm">
              {project.category}
            </span>
            <h3 className="font-display text-sm md:text-base font-semibold text-ink truncate">
              {project.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-muted hover:text-ink transition-colors"
            aria-label="Close video player"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video player */}
        <div className="relative w-full aspect-video bg-black">
          {parsed.type === "direct" ? (
            <video
              src={parsed.src}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
              poster={project.thumbnail_url || undefined}
            />
          ) : (
            <iframe
              src={parsed.embedUrl}
              title={project.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          )}
        </div>

        {/* Project details */}
        <div className="p-5 md:p-6 overflow-y-auto space-y-4">
          {project.description && (
            <p className="text-sm md:text-base text-muted leading-relaxed">
              {project.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-line text-xs text-muted font-mono">
            {project.project_date && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-accent" />
                {project.project_date}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-accent" />
              {project.category}
            </span>
            {project.software_used.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-accent" />
                {project.software_used.join(" · ")}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
