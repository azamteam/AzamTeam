export const MEDIA_KINDS = ["photo", "siteplan", "video", "document"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export const KIND_LABEL: Record<MediaKind, string> = {
  photo: "Foto", siteplan: "Siteplan", video: "Video", document: "Dokumen (privat)",
};

export const bucketFor = (kind: MediaKind) => (kind === "document" ? "media-private" : "media-public");

export const publicMediaUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media-public/${path}`;
