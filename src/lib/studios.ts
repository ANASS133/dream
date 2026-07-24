export type StudioNavItem = {
  label: string;
  href: string;
  icon: string;
  description?: string;
};

export type StudioDefinition = {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  homeHref: string;
  routePrefix: string;
  logo?: string;
  logoGlyph?: string;
  theme: {
    accent: string;
    accentSoft: string;
    secondary: string;
    surface: string;
    background: string;
  };
  navigation: readonly StudioNavItem[];
};

export const STUDIO_STORAGE_KEY = "studio-platform:selected-channel";

export const STUDIOS = [
  {
    id: "quran",
    name: "Quran Studio",
    shortName: "Quran",
    tagline: "Automation",
    homeHref: "/quran",
    routePrefix: "/quran",
    logo: "/branding/quran-studio-logo.png",
    theme: {
      accent: "#10b981",
      accentSoft: "rgba(16, 185, 129, 0.18)",
      secondary: "#22d3ee",
      surface: "#071a17",
      background: "#050505",
    },
    navigation: [
      { label: "Dashboard", href: "/quran", icon: "◫" },
      { label: "Trends", href: "/quran/trends", icon: "↗" },
      { label: "Create Reel", href: "/quran/create", icon: "+" },
      { label: "Reel Detector", href: "/quran/detector", icon: "◎" },
      { label: "Batch Generator", href: "/quran/batches", icon: "◦" },
      { label: "Calendar", href: "/quran/calendar", icon: "□" },
      { label: "Publications", href: "/quran/publications", icon: "▶" },
      { label: "Settings", href: "/quran/settings", icon: "⚙" },
    ],
  },
  {
    id: "football",
    name: "Football Studio",
    shortName: "Football",
    tagline: "Matchday creative",
    homeHref: "/football",
    routePrefix: "/football",
    logoGlyph: "⚽",
    theme: {
      accent: "#a3e635",
      accentSoft: "rgba(163, 230, 53, 0.16)",
      secondary: "#38bdf8",
      surface: "#14210b",
      background: "#060904",
    },
    navigation: [
      { label: "Clubhouse", href: "/football", icon: "⌂" },
      { label: "YouTube Trends", href: "/football/trends", icon: "↗", description: "Discover fast-growing football videos" },
      { label: "Match Center", href: "/football/matches", icon: "⚽", description: "Fixtures, scores, and match stories" },
      { label: "Create Content", href: "/football/create", icon: "+", description: "Build matchday posts and reels" },
      { label: "Media Library", href: "/football/library", icon: "▦", description: "Manage club assets and templates" },
      { label: "Calendar", href: "/football/calendar", icon: "□", description: "Plan the publishing schedule" },
      { label: "Settings", href: "/football/settings", icon: "⚙", description: "Configure teams and branding" },
    ],
  },
] as const satisfies readonly StudioDefinition[];

export type StudioId = (typeof STUDIOS)[number]["id"];

export function getStudio(id: string): StudioDefinition {
  return STUDIOS.find((studio) => studio.id === id) ?? STUDIOS[0];
}

export function getStudioForPath(pathname: string): StudioDefinition | null {
  return (
    [...STUDIOS]
      .sort((a, b) => b.routePrefix.length - a.routePrefix.length)
      .find(
        (studio) =>
          pathname === studio.routePrefix || pathname.startsWith(`${studio.routePrefix}/`),
      ) ?? null
  );
}

export function getNextStudio(currentId: string): StudioDefinition {
  const currentIndex = STUDIOS.findIndex((studio) => studio.id === currentId);
  return STUDIOS[(currentIndex + 1 + STUDIOS.length) % STUDIOS.length];
}

export function isStudioId(value: string | null): value is StudioId {
  return STUDIOS.some((studio) => studio.id === value);
}
