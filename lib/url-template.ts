/**
 * Template-oriented URL grouping: ignores leading locale segments (e.g. /en/, /fr-ca/)
 * and buckets URLs by inferred page template (blog, news, property, landing, etc.).
 */

/** BCP 47–style first segment: en, fr, en-us, zh-hans */
const LOCALE_FIRST_SEGMENT = /^(?:[a-z]{2}(?:-[a-z]{2,3})?)$/i;

export function stripLocaleSegments(parts: string[]): string[] {
  const out = [...parts];
  while (out.length > 0 && LOCALE_FIRST_SEGMENT.test(out[0])) {
    out.shift();
  }
  return out;
}

function pathnameParts(pathname: string): string[] {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return normalized.split("/").filter(Boolean);
}

/**
 * Stable filter token for a template group (used by URL pattern chips and matching).
 */
export function filterTokenFromGroupKey(groupKey: string): string {
  const detail = /^Detail \(([^)]+)\)$/i.exec(groupKey.trim());
  if (detail) {
    return detail[1].toLowerCase();
  }
  const table: Record<string, string> = {
    Blog: "blog",
    News: "news",
    Property: "property",
    Landing: "landing",
    Resources: "resources",
    About: "about",
    Utility: "utility",
    "Site root": "root",
    Other: "other",
  };
  return table[groupKey] ?? groupKey.replace(/\s+/g, "-").toLowerCase();
}

/**
 * Human-readable template bucket for tree grouping (one per URL).
 */
export function inferTemplateGroupKey(loc: string): string {
  let pathname: string;
  try {
    pathname = new URL(loc).pathname;
  } catch {
    return "Other";
  }

  const lower = loc.toLowerCase();
  if (lower.endsWith(".xml") || lower.includes("sitemap") || pathname.replace(/\/+$/, "") === "/robots.txt") {
    return "Utility";
  }

  const rawParts = pathnameParts(pathname);
  const parts = stripLocaleSegments(rawParts);

  if (parts.length === 0) {
    return "Site root";
  }

  const first = parts[0].toLowerCase();

  const blog = ["blog", "blogs", "articles", "insights"];
  const news = ["news", "press", "press-releases", "media-center", "media"];
  const property = [
    "property",
    "properties",
    "listings",
    "homes",
    "developments",
    "floor-plans",
    "floorplans",
    "products",
    "communities",
    "residences",
  ];
  const landing = [
    "lp",
    "landing",
    "landings",
    "campaign",
    "campaigns",
    "promo",
    "promotions",
    "go",
    "offer",
    "signup",
  ];
  const resources = ["resources", "downloads", "library", "guides"];
  const about = ["about", "company", "team", "contact"];

  if (blog.includes(first)) {
    return "Blog";
  }
  if (news.includes(first)) {
    return "News";
  }
  if (property.includes(first)) {
    return "Property";
  }
  if (landing.includes(first)) {
    return "Landing";
  }
  if (resources.includes(first)) {
    return "Resources";
  }
  if (about.includes(first)) {
    return "About";
  }

  const label = parts[0].replace(/[^\w-]+/g, "-").slice(0, 48) || "page";
  return `Detail (${label})`;
}

export function templateSlugForUrl(loc: string): string {
  return filterTokenFromGroupKey(inferTemplateGroupKey(loc));
}
