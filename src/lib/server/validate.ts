// Input checks for the API routes. Anything that fails is rejected with a
// 400 (bad input) or 404 (unknown id) before it reaches the database.
import "server-only";
import { HttpError, notFound } from "./errors";

export const LIMITS = {
  projectName: 100,
  chatTitle: 200,
  message: 32_000,
  model: 100,
} as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Ollama model names look like "llama3.1:8b" or "library/model:tag".
const MODEL_NAME = /^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/;

/** A chat or project id from the URL. Unknown shapes are treated as "not found". */
export function uuidParam(value: string, what: string): string {
  if (!UUID.test(value)) throw notFound(what);
  return value.toLowerCase();
}

/** A message id from the URL. */
export function messageIdParam(value: string): number {
  if (!/^\d{1,10}$/.test(value)) throw notFound("message");
  return Number(value);
}

/** A required piece of text, trimmed, within a length limit. */
export function requiredText(
  value: unknown,
  field: string,
  max: number,
): string {
  if (typeof value !== "string")
    throw new HttpError(400, `${field} must be text`);
  const text = value.trim();
  if (!text) throw new HttpError(400, `${field} is required`);
  if (text.length > max)
    throw new HttpError(400, `${field} is too long (max ${max} characters)`);
  return text;
}

/** Optional project id in a body: a uuid, null, or missing. */
export function optionalProjectId(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string" || !UUID.test(value)) {
    throw new HttpError(400, "project_id must be a project id or null");
  }
  return value.toLowerCase();
}

/** Optional model name in a body. */
export function optionalModel(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (
    typeof value !== "string" ||
    value.length > LIMITS.model ||
    !MODEL_NAME.test(value)
  ) {
    throw new HttpError(400, "model is not a valid model name");
  }
  return value;
}

// ---- images ---------------------------------------------------------------------

export const IMAGE_LIMITS = {
  count: 4,
  /** Per image, after the browser has resized it. */
  bytes: 2_500_000,
} as const;

/** A whole message body with 4 images fits in this (base64 adds ~33%). */
export const MESSAGE_BODY_BYTES = 14_000_000;

export type ImageMime = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

export interface UploadedImage {
  mime: ImageMime;
  data: Buffer;
}

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/** What the first bytes say the file really is (never trust the file name). */
function sniffImage(data: Buffer): ImageMime | null {
  if (data.length < 12) return null;
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff)
    return "image/jpeg";
  if (
    data
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (
    data.toString("ascii", 0, 6) === "GIF87a" ||
    data.toString("ascii", 0, 6) === "GIF89a"
  ) {
    return "image/gif";
  }
  return null;
}

/**
 * Images in a message body: a list of base64 strings (optionally as
 * "data:image/...;base64,..." URLs). Each must really be a JPEG, PNG,
 * WebP or GIF (checked from its bytes) and within the size limit.
 */
export function optionalImages(value: unknown): UploadedImage[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new HttpError(400, "images must be a list");
  if (value.length > IMAGE_LIMITS.count) {
    throw new HttpError(
      400,
      `You can attach up to ${IMAGE_LIMITS.count} images`,
    );
  }
  return value.map((item, i) => {
    if (typeof item !== "string")
      throw new HttpError(400, `Image ${i + 1} is not valid`);
    const b64 = item.replace(/^data:image\/[a-z+]+;base64,/i, "");
    if (!BASE64.test(b64))
      throw new HttpError(400, `Image ${i + 1} is not valid`);
    const data = Buffer.from(b64, "base64");
    if (data.length > IMAGE_LIMITS.bytes) {
      throw new HttpError(400, `Image ${i + 1} is too large`);
    }
    const mime = sniffImage(data);
    if (!mime)
      throw new HttpError(
        400,
        `Image ${i + 1} must be a JPEG, PNG, WebP or GIF`,
      );
    return { mime, data };
  });
}

// ---- profile ---------------------------------------------------------------------

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

/** An email address, trimmed and lower-cased (it is how people sign in). */
export function requiredEmail(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length > 200 ||
    !EMAIL.test(value.trim())
  ) {
    throw new HttpError(400, "Enter a valid email address");
  }
  return value.trim().toLowerCase();
}

export const PASSWORD_MIN = 8;

/** A new password: 8 to 200 characters. */
export function newPassword(value: unknown): string {
  if (typeof value !== "string" || value.length < PASSWORD_MIN) {
    throw new HttpError(
      400,
      `Password must be at least ${PASSWORD_MIN} characters`,
    );
  }
  if (value.length > 200) throw new HttpError(400, "Password is too long");
  return value;
}

// ---- modes ----------------------------------------------------------------------

/** How a message is answered: plain chat, or as a coding helper. */
export const MODES = ["chat", "code"] as const;
export type ChatMode = (typeof MODES)[number];

export function optionalMode(value: unknown): ChatMode {
  if (value === undefined || value === null || value === "") return "chat";
  if (
    typeof value !== "string" ||
    !(MODES as readonly string[]).includes(value)
  ) {
    throw new HttpError(400, "mode must be one of: " + MODES.join(", "));
  }
  return value as ChatMode;
}

/** The mode a saved message was sent with; old modes (web search) count as chat. */
export const storedMode = (value: unknown): ChatMode =>
  (MODES as readonly unknown[]).includes(value) ? (value as ChatMode) : "chat";

/** Message text; may be empty only when images are attached. */
export function messageText(value: unknown, hasImages: boolean): string {
  if (hasImages && (value === undefined || value === null || value === ""))
    return "";
  if (hasImages && typeof value === "string" && !value.trim()) return "";
  return requiredText(value, "content", LIMITS.message);
}
