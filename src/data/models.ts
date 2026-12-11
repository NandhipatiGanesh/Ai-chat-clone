export type ModelProvider = "gpt" | "claude" | "gemini" | "ollama";

export interface AiModelOption {
  id: string;
  label: string;
  shortLabel: string;
  value: string;
  provider: ModelProvider;
}

export interface ChatToolOption {
  id: string;
  label: string;
  value: string;
  iconKey: "search" | "academic" | "news" | "dev";
}

export interface QuickActionOption {
  id: number;
  label: string;
  iconKey: "deep-search" | "create-images" | "latest-news" | "generate-video";
}

export const AI_MODELS: AiModelOption[] = [
  {
    id: "gpt-4o",
    label: "Gpt 4o",
    shortLabel: "4o",
    value: "GPT-4o",
    provider: "gpt",
  },
  {
    id: "gpt-4o-mini",
    label: "4o Mini",
    shortLabel: "4o Mini",
    value: "GPT-4o-mini",
    provider: "gpt",
  },
  {
    id: "claude-3-5-sonnet",
    label: "Claude 3.5",
    shortLabel: "Claude 3.5",
    value: "Claude-3.5-sonnet",
    provider: "claude",
  },
  {
    id: "gemini-1-5-pro",
    label: "Gemini Pro",
    shortLabel: "Gemini Pro",
    value: "Gemini-1-5-pro",
    provider: "gemini",
  },
  {
    id: "gemini-1-5-flash",
    label: "Gemini Flash",
    shortLabel: "Gemini Flash",
    value: "Gemini-1-5-flash",
    provider: "gemini",
  },
];

export const DEFAULT_MODEL_VALUE = "Claude-3.5-sonnet";

export const CHAT_TOOLS: ChatToolOption[] = [
  {
    id: "search",
    label: "Web Search",
    value: "web_search",
    iconKey: "search",
  },
  {
    id: "academic",
    label: "Academic",
    value: "academic",
    iconKey: "academic",
  },
  {
    id: "news",
    label: "News",
    value: "news",
    iconKey: "news",
  },
  {
    id: "dev",
    label: "Developer",
    value: "developer",
    iconKey: "dev",
  },
];

export const QUICK_ACTIONS: QuickActionOption[] = [
  {
    id: 1,
    label: "Deep Search",
    iconKey: "deep-search",
  },
  {
    id: 2,
    label: "Create Images",
    iconKey: "create-images",
  },
  {
    id: 3,
    label: "Latest News",
    iconKey: "latest-news",
  },
  {
    id: 4,
    label: "Generate Video",
    iconKey: "generate-video",
  },
];
