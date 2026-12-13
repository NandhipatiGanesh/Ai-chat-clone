export type SettingsTabId = "account" | "preference" | "memory" | "users" | "resources";

export interface ResourceItem {
  title: string;
  description: string;
  buttonText: string;
}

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
