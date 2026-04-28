import type { PageKind } from "./types";
import { templateSlugForUrl } from "./url-template";

/**
 * Classify URLs for harvest selection: detail (selectable), listing (excluded from harvest), utility.
 */
export function classifyUrl(loc: string): PageKind {
  let pathname: string;
  try {
    pathname = new URL(loc).pathname;
  } catch {
    return "utility";
  }

  const normalized = pathname.replace(/\/+$/, "") || "/";
  const lower = loc.toLowerCase();

  if (
    lower.endsWith(".xml") ||
    lower.includes("sitemap") ||
    normalized === "/robots.txt"
  ) {
    return "utility";
  }

  const parts = normalized.split("/").filter(Boolean);

  if (parts.length === 0) {
    return "listing";
  }

  const last = parts[parts.length - 1];
  if (/^(page-\d+|p\d+|index|list|archive)$/i.test(last)) {
    return "listing";
  }

  if (parts.length === 1) {
    return "listing";
  }

  return "detail";
}

/**
 * Path-based group key for the tree UI (e.g. `/blog/`, `/news/`).
 * Locale prefixes such as /en/, /fr-ca/ are stripped so /en/blog/post
 * and /blog/post both fall under /blog/.
 * Files like sitemap.xml return their full pathname (e.g. `/sitemap.xml`).
 */
export function groupKeyForUrl(loc: string): string {
  try {
    const pathname = new URL(loc).pathname;
    const normalized = pathname.replace(/\/+$/, "") || "/";

    // Files (contain a dot in the last segment) — return full path, no trailing slash
    const lastSeg = normalized.split("/").pop() ?? "";
    if (lastSeg.includes(".")) {
      return normalized;
    }

    const parts = normalized.split("/").filter(Boolean);
    const stripped = stripLocale(parts);

    if (stripped.length === 0) {
      return "/";
    }
    return `/${stripped[0]}/`;
  } catch {
    return "/other/";
  }
}

/** Strip leading BCP-47 locale segments like `en`, `fr`, `en-us`, `zh-hans`. */
function stripLocale(parts: string[]): string[] {
  const LOCALE = /^[a-z]{2}(-[a-z]{2,4})?$/i;
  const out = [...parts];
  while (out.length > 0 && LOCALE.test(out[0])) {
    out.shift();
  }
  return out;
}

export function urlMatchesFilter(loc: string, filter: string): boolean {
  const f = filter.replace(/^\/+|\/+$/g, "").toLowerCase();
  if (!f) {
    return true;
  }
  try {
    const path = new URL(loc).pathname.toLowerCase();
    if (path.includes(`/${f}/`) || path.endsWith(`/${f}`)) {
      return true;
    }
    return templateSlugForUrl(loc) === f;
  } catch {
    return false;
  }
}
