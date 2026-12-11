// GET /api/models -> installed Ollama models
import { handle } from "@/lib/server/http";
import { listModels } from "@/lib/server/ollama";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => Response.json(await listModels()));
}
