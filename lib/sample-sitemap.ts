import type { HarvestUrl } from "./types";
import { classifyUrl, groupKeyForUrl } from "./url-classifier";

const ORIGIN = "https://www.example-cms.com";

function u(path: string): string {
  return `${ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Demo dataset: 142 URLs, 6 path patterns, depth 2 — matches stakeholder screenshots.
 * Named URLs match the specific items visible in the UI prototype screenshots.
 */
export function buildSampleHarvestUrls(): HarvestUrl[] {
  const locs: string[] = [];

  // /blog/ — 47 URLs (1 listing + 46 detail)
  // First 8 named = visible rows in tree; 38 generic = hidden ("39 more" = 47 - 8)
  locs.push(u("/blog"));
  locs.push(u("/blog/sitecore-migration"));
  locs.push(u("/blog/optimizely-ab-tests"));
  locs.push(u("/blog/contentstack-setup"));
  locs.push(u("/blog/cms-comparison-2025"));
  locs.push(u("/blog/qa-automation-tips"));
  locs.push(u("/blog/headless-cms-guide"));
  locs.push(u("/blog/testing-personalisation"));
  locs.push(u("/blog/sitecore-xm-cloud-review"));
  for (let i = 1; i <= 38; i++) {
    locs.push(u(`/blog/post-${i}`));
  }

  // /news/ — 34 URLs (1 listing + 33 detail)
  // First 4 named = visible rows; 29 generic = hidden ("30 more" = 34 - 4)
  locs.push(u("/news"));
  locs.push(u("/news/sitecore-xm-cloud-launch"));
  locs.push(u("/news/optimizely-july-2025-update"));
  locs.push(u("/news/contentstack-funding-round"));
  locs.push(u("/news/cms-market-report-2025"));
  for (let i = 1; i <= 29; i++) {
    locs.push(u(`/news/article-${i}`));
  }

  // /resources/ — 21 URLs (1 listing + 20 detail)
  // First 3 named = visible rows; 17 generic = hidden ("18 more" = 21 - 3)
  locs.push(u("/resources"));
  locs.push(u("/resources/qa-checklist-pdf"));
  locs.push(u("/resources/migration-guide"));
  locs.push(u("/resources/testing-templates"));
  for (let i = 1; i <= 17; i++) {
    locs.push(u(`/resources/guide-${i}`));
  }

  // /about/ — 8 URLs (1 listing + 7 detail)
  locs.push(u("/about"));
  for (let i = 1; i <= 7; i++) {
    locs.push(u(`/about/section-${i}`));
  }

  // /products/ — 31 URLs (1 listing + 30 detail)
  locs.push(u("/products"));
  for (let i = 1; i <= 30; i++) {
    locs.push(u(`/products/item-${i}`));
  }

  // Utility — 1 URL
  locs.push(u("/sitemap.xml"));

  const unique = [...new Set(locs)];

  return unique.map((loc) => ({
    loc,
    kind: classifyUrl(loc),
    groupKey: groupKeyForUrl(loc),
  }));
}

export function isSampleSitemapInput(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return (
    lower.includes("example-cms.com") ||
    lower === "sample" ||
    lower === "demo"
  );
}
