// Browser-side image handling for attachments: check, shrink and encode.
// Images are resized before upload so they're quick to send and store, and
// small enough for local vision models (which see ~1000px at most anyway).

export interface Attachment {
  id: string;
  name: string;
  /** JPEG data: URL, used both for the preview and the upload. */
  dataUrl: string;
}

export const MAX_ATTACHMENTS = 4;
const MAX_SIDE = 1280;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
const QUALITY = 0.85;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Can't open ${file.name}. Use a JPEG, PNG, WebP or GIF image.`));
    };
    img.src = url;
  });
}

/** Resize to at most `maxSide` px (default 1280) on the long side and encode as JPEG. */
export async function prepareImage(file: File, maxSide = MAX_SIDE): Promise<Attachment> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`${file.name} isn't an image.`);
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(`${file.name} is too large (max 25 MB).`);
  }
  const img = await loadImage(file);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't process images.");
  // JPEG has no transparency: put transparent PNGs on white.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return {
    id: crypto.randomUUID(),
    name: file.name,
    dataUrl: canvas.toDataURL("image/jpeg", QUALITY),
  };
}

/** Image files from a paste or drop event. */
export function imageFiles(list: FileList | DataTransferItemList | null | undefined): File[] {
  if (!list) return [];
  const files: File[] = [];
  const items: (File | DataTransferItem)[] = Array.from(list as ArrayLike<File | DataTransferItem>);
  for (const item of items) {
    const file = item instanceof File ? item : item.kind === "file" ? item.getAsFile() : null;
    if (file && file.type.startsWith("image/")) files.push(file);
  }
  return files;
}
