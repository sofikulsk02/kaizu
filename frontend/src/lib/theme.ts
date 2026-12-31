export interface Theme {
  id: "quiet-mist" | "quiet-dark-pine";
  name: string;
  tagline: string;
  category: "light" | "dark";
  description: string;
  colors: string[];
  labels: string[];
}

export const THEMES: Theme[] = [
  {
    id: "quiet-mist",
    name: "Light Mist",
    tagline: "Airy · Calm · Morning Fog",
    category: "light",
    description:
      "Soft seafoam sky, crisp mist-white cards, deep pine typography, and warm coral accents.",
    colors: ["#2A5C4F", "#DCEBE5", "#F6FAF8", "#E46458"],
    labels: ["Pine", "Sky Mist", "Cards", "Coral"],
  },
  {
    id: "quiet-dark-pine",
    name: "Soft Dark Pine",
    tagline: "Quiet · Low Glare · Night",
    category: "dark",
    description:
      "Deep forest night canvas with gentle sage surfaces and muted coral highlights.",
    colors: ["#6FB5A0", "#111C1A", "#182623", "#E46E62"],
    labels: ["Sage", "Night Pine", "Cards", "Coral"],
  },
];

export const DEFAULT_THEME_ID = "quiet-mist";

export function getActiveThemeId(): Theme["id"] {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("kaizu_theme_id");
    if (saved === "quiet-mist" || saved === "quiet-dark-pine") {
      return saved;
    }
  }
  return DEFAULT_THEME_ID;
}

export function applyTheme(themeId: string) {
  if (typeof window !== "undefined") {
    const validTheme: Theme["id"] =
      themeId === "quiet-dark-pine" ? "quiet-dark-pine" : DEFAULT_THEME_ID;
    localStorage.setItem("kaizu_theme_id", validTheme);
    document.documentElement.setAttribute("data-theme", validTheme);
    document.body.setAttribute("data-theme", validTheme);
  }
}
