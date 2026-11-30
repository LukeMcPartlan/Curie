/**
 * Question images (graphs, tables, diagrams). Pure helpers: file-type sniffing,
 * size reading, and grouping images into the stem / choice slots.
 *
 * Only raster formats are accepted. SVG is rejected because it can carry script
 * and is served from our own origin.
 */

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const STEM_SLOT = 0;
export const CHOICE_SLOTS = [1, 2, 3, 4] as const;

export type ImageType = "image/png" | "image/jpeg" | "image/webp" | "image/gif";

/** Detect the image type from the file's first bytes (ignores the claimed type/extension). */
export function sniffImageType(b: Uint8Array): ImageType | null {
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return "image/webp";
  if (b.length >= 6 && (ascii(b, 0, 6) === "GIF87a" || ascii(b, 0, 6) === "GIF89a")) return "image/gif";
  return null;
}

function ascii(b: Uint8Array, from: number, to: number) {
  return String.fromCharCode(...b.subarray(from, to));
}

/** Width/height in pixels, when it can be read cheaply from the header. */
export function imageSize(b: Uint8Array, type: ImageType): { width: number; height: number } | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    if (type === "image/png") return { width: dv.getUint32(16), height: dv.getUint32(20) };
    if (type === "image/gif") return { width: dv.getUint16(6, true), height: dv.getUint16(8, true) };
    if (type === "image/jpeg") {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) return null;
        const marker = b[i + 1];
        const len = dv.getUint16(i + 2);
        // SOF0–SOF15 except DHT (C4), JPG (C8), DAC (CC) carry the frame size
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
          return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
        i += 2 + len;
      }
    }
    if (type === "image/webp" && ascii(b, 12, 16) === "VP8X")
      return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
  } catch {
    return null;
  }
  return null;
}

export type ValidatedImage = { mimeType: ImageType; width: number | null; height: number | null };

export function validateImage(bytes: Uint8Array): ValidatedImage | { error: string } {
  if (bytes.length === 0) return { error: "The file is empty." };
  if (bytes.length > MAX_IMAGE_BYTES) return { error: "Images must be 2 MB or smaller." };
  const mimeType = sniffImageType(bytes);
  if (!mimeType) return { error: "Use a PNG, JPEG, WebP, or GIF image." };
  const size = imageSize(bytes, mimeType);
  return { mimeType, width: size?.width ?? null, height: size?.height ?? null };
}

export interface PublicImage {
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
}

export interface SlottedImages {
  stem: PublicImage[];
  choices: PublicImage[][]; // index 0..3 = choice (1)..(4)
}

export function groupImages(
  images: { id: string; slot: number; position: number; alt: string; width: number | null; height: number | null }[],
): SlottedImages {
  const sorted = [...images].sort((a, b) => a.slot - b.slot || a.position - b.position);
  const toPublic = (i: (typeof sorted)[number]): PublicImage => ({
    url: `/api/question-images/${i.id}`,
    alt: i.alt,
    width: i.width,
    height: i.height,
  });
  return {
    stem: sorted.filter((i) => i.slot === STEM_SLOT).map(toPublic),
    choices: CHOICE_SLOTS.map((s) => sorted.filter((i) => i.slot === s).map(toPublic)),
  };
}

/** Prisma select for image metadata (never load the bytes when building pages). */
export const imageMetaSelect = {
  id: true,
  slot: true,
  position: true,
  alt: true,
  width: true,
  height: true,
} as const;
