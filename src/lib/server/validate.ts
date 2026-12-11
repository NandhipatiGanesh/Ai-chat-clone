// Input checks for the API routes. Anything that fails is rejected with a
// 400 (bad input) or 404 (unknown id) before it reaches the database.
import "server-only";
import { HttpError, notFound } from "./http";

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
export function requiredText(value: unknown, field: string, max: number): string {
  if (typeof value !== "string") throw new HttpError(400, `${field} must be text`);
  const text = value.trim();
  if (!text) throw new HttpError(400, `${field} is required`);
  if (text.length > max) throw new HttpError(400, `${field} is too long (max ${max} characters)`);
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
  if (typeof value !== "string" || value.length > LIMITS.model || !MODEL_NAME.test(value)) {
    throw new HttpError(400, "model is not a valid model name");
  }
  return value;
}
