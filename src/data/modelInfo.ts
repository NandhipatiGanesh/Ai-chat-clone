// Friendly names and purposes for Ollama models, shown in the model picker.
// Matched by the model name before the ":" (e.g. "gemma3" in "gemma3:4b").
// Models not listed here still work; their purpose is guessed from what
// Ollama says they can do (see describeModel).

export type ModelSkill = "vision" | "reasoning" | "code" | "tools" | "fast";

export interface ModelInfo {
  label: string;
  maker: string;
  purpose: string;
  skills: ModelSkill[];
}

const CATALOGUE: Record<string, ModelInfo> = {
  "llama3.1": {
    label: "Llama 3.1",
    maker: "Meta",
    purpose: "Best all-round chat and writing. Good for web research.",
    skills: ["tools"],
  },
  "llama3.2": {
    label: "Llama 3.2",
    maker: "Meta",
    purpose: "Light, quick everyday chat.",
    skills: ["tools", "fast"],
  },
  gemma3: {
    label: "Gemma 3",
    maker: "Google",
    purpose: "Understands images. Use it to describe or read pictures.",
    skills: ["vision"],
  },
  "qwen2.5-coder": {
    label: "Qwen 2.5 Coder",
    maker: "Alibaba",
    purpose: "Writes, explains and fixes code.",
    skills: ["code", "tools"],
  },
  qwen3: {
    label: "Qwen 3",
    maker: "Alibaba",
    purpose: "Thinks step by step, then chats. Good reasoning.",
    skills: ["reasoning", "tools"],
  },
  "deepseek-r1": {
    label: "DeepSeek R1",
    maker: "DeepSeek",
    purpose: "Thinks before answering. Best for maths and logic puzzles.",
    skills: ["reasoning"],
  },
  "phi4-mini": {
    label: "Phi-4 Mini",
    maker: "Microsoft",
    purpose: "Maths and logic in a small model.",
    skills: ["reasoning", "fast"],
  },
  "granite3.2": {
    label: "Granite 3.2",
    maker: "IBM",
    purpose: "Business writing, summaries and documents.",
    skills: ["tools"],
  },
  smollm2: {
    label: "SmolLM2",
    maker: "Hugging Face",
    purpose: "Tiny and very fast, for simple questions.",
    skills: ["fast"],
  },
};

export const SKILL_LABELS: Record<ModelSkill, string> = {
  vision: "Images",
  reasoning: "Reasoning",
  code: "Code",
  tools: "Web search",
  fast: "Fast",
};

/**
 * Name, purpose and skills for a model. `capabilities` is Ollama's list
 * (e.g. ["completion", "vision", "tools", "thinking"]).
 */
export function describeModel(id: string, capabilities: string[] = []): ModelInfo {
  const family = id.split(":")[0].toLowerCase();
  const known = CATALOGUE[family];
  const skills = new Set<ModelSkill>(known?.skills ?? []);
  if (capabilities.includes("vision")) skills.add("vision");
  if (capabilities.includes("thinking")) skills.add("reasoning");
  if (capabilities.includes("tools")) skills.add("tools");
  if (known) return { ...known, skills: [...skills] };

  const purpose = skills.has("vision")
    ? "Can read images."
    : skills.has("reasoning")
      ? "Thinks before answering."
      : "General chat.";
  return { label: id.split(":")[0], maker: "", purpose, skills: [...skills] };
}

/** Does this model understand images? */
export const canSeeImages = (capabilities: string[] = []) => capabilities.includes("vision");
