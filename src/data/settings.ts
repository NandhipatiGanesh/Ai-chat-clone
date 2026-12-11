export type SettingsTabId = "account" | "preference" | "memory" | "plan" | "resources";

export interface UserProfile {
  name: string;
  sidebarDisplayName: string;
  email: string;
  accountEmail: string;
  plan: string;
  avatarUrl: string;
}

export interface ResourceItem {
  title: string;
  description: string;
  buttonText: string;
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: "Adam Wathon",
  sidebarDisplayName: "Adam wathon...",
  email: "adam@example.com",
  accountEmail: "adamwhaton@example.com",
  plan: "Free",
  avatarUrl: "/images/avatar/user.jpg",
};

export const FREE_PLAN_FEATURES: string[] = [
  "Access to basic AI chat model",
  "Standard response speed",
  "Limited messages per day (e.g., 20–50)",
  "Text-only responses",
  "Basic writing & editing help",
  "Simple brainstorming support",
  "General Q&A assistance",
  "Limited chat history",
];

export const RESOURCE_LINKS: ResourceItem[] = [
  {
    title: "Help Center",
    description: "Find answers and step-by-step guides.",
    buttonText: "Visit",
  },
  {
    title: "API Documentation",
    description: "Everything you need to integrate with our API.",
    buttonText: "Visit",
  },
  {
    title: "Blog",
    description: "Insights, updates, and product news.",
    buttonText: "Learn Now",
  },
  {
    title: "Product Updates",
    description: "Improvements, fixes, and new features.",
    buttonText: "Check it out",
  },
];

export const LANGUAGE_OPTIONS: string[] = [
  "English",
  "Español",
  "Français",
  "Deutsch",
];
