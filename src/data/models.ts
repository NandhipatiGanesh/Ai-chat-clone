import type { ChatMode } from "@/lib/api";

export type ModelProvider = "gpt" | "claude" | "gemini" | "ollama";

/** Ways to send a message, chosen from the Tools menu. */
export interface ChatModeOption {
  mode: Exclude<ChatMode, "chat">;
  label: string;
  hint: string;
  placeholder: string;
  iconKey: "code";
}

export const CHAT_MODES: ChatModeOption[] = [
  {
    mode: "code",
    label: "Code helper",
    hint: "Explain, write, review or fix code",
    placeholder: "Paste code or describe what you need…",
    iconKey: "code",
  },
];

/** Shortcut buttons under the message box on the start screen. */
export interface QuickAction {
  id: string;
  label: string;
  iconKey: "code" | "image";
  /** Turn on a mode, or open the image picker. */
  action: { mode: Exclude<ChatMode, "chat"> } | { pickImage: true };
}

export const QUICK_ACTIONS: QuickAction[] = [
  { id: "image", label: "Ask about an image", iconKey: "image", action: { pickImage: true } },
  { id: "code", label: "Help with code", iconKey: "code", action: { mode: "code" } },
];
