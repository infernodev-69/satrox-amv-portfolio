export type ParsedVideo =
  | { type: "youtube"; embedUrl: string; thumbnailUrl: string }
  | { type: "vimeo"; embedUrl: string }
  | { type: "direct"; src: string };

export function parseVideoUrl(rawUrl: string): ParsedVideo {
  const url = rawUrl.trim();

  // YouTube (watch, shorts, live, youtu.be, embed)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch?.[1]) {
    const id = ytMatch[1];
    return {
      type: "youtube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&autoplay=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      type: "vimeo",
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&title=0&byline=0&portrait=0`,
    };
  }

  // Direct MP4 / WebM / MOV / stream URL
  return {
    type: "direct",
    src: url,
  };
}

export function getAutoThumbnail(videoUrl: string, explicitThumbnail: string | null): string | null {
  if (explicitThumbnail && explicitThumbnail.trim().length > 0) {
    return explicitThumbnail;
  }
  const parsed = parseVideoUrl(videoUrl);
  if (parsed.type === "youtube") {
    return parsed.thumbnailUrl;
  }
  return null;
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `project-${Date.now()}`;
}
