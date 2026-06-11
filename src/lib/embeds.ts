export type LessonEmbed =
  | { kind: "iframe"; src: string }
  | { kind: "link"; href: string }
  | { kind: "none" };

export function isHttpUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const DRIVE_ID = /^[A-Za-z0-9_-]{10,}$/;

export function youtubeVideoId(raw: string): string | null {
  if (!isHttpUrl(raw)) return null;
  const url = new URL(raw);
  const host = url.hostname.replace(/^www\./, "");
  let candidate: string | null = null;
  if (host === "youtu.be") {
    candidate = url.pathname.slice(1).split("/")[0] ?? null;
  } else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") candidate = url.searchParams.get("v");
    else if (url.pathname.startsWith("/embed/") || url.pathname.startsWith("/shorts/") || url.pathname.startsWith("/live/")) {
      candidate = url.pathname.split("/")[2] ?? null;
    }
  }
  return candidate && YOUTUBE_ID.test(candidate) ? candidate : null;
}

export function driveFileId(raw: string): string | null {
  if (!isHttpUrl(raw)) return null;
  const url = new URL(raw);
  if (url.hostname !== "drive.google.com") return null;
  const byPath = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1];
  const byQuery = url.searchParams.get("id");
  const candidate = byPath ?? byQuery;
  return candidate && DRIVE_ID.test(candidate) ? candidate : null;
}

export function resolveLessonEmbed(
  contentType: string,
  recordingUrl: string | null,
): LessonEmbed {
  if (!recordingUrl) return { kind: "none" };

  if (contentType === "youtube") {
    const id = youtubeVideoId(recordingUrl);
    if (id) {
      return {
        kind: "iframe",
        src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
      };
    }
  }

  if (contentType === "google_drive") {
    const id = driveFileId(recordingUrl);
    if (id) {
      return {
        kind: "iframe",
        src: `https://drive.google.com/file/d/${id}/preview`,
      };
    }
  }

  return isHttpUrl(recordingUrl)
    ? { kind: "link", href: recordingUrl }
    : { kind: "none" };
}
