import * as cheerio from "cheerio";
import type { HarvestUrl } from "./types";
import { classifyUrl, groupKeyForUrl } from "./url-classifier";

const MAX_URLS = 8000;
const MAX_INDEX_DEPTH = 12;
const FETCH_TIMEOUT_MS = 25_000;

const UA =
  "Mozilla/5.0 (compatible; ContentStudioHarvester/0.1; +https://example.invalid)";

function extractLocs(xml: string): { locs: string[]; isIndex: boolean } {
  const $ = cheerio.load(xml, { xml: true });
  const sitemapLocs = $("sitemapindex > sitemap > loc")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);

  if (sitemapLocs.length > 0) {
    return { locs: sitemapLocs, isIndex: true };
  }

  const urlLocs = $("urlset > url > loc")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);

  return { locs: urlLocs, isIndex: false };
}

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/xml,text/xml,*/*" },
      signal: controller.signal,
      redirect: "follow",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    const text = await res.text();
    if (text.length > 12_000_000) {
      throw new Error("Response body too large");
    }
    return text;
  } finally {
    clearTimeout(id);
  }
}

export interface ParsedSitemap {
  urls: HarvestUrl[];
  maxDepthReached: number;
  warnings: string[];
}

/**
 * Recursively resolves sitemap indexes and urlsets into a deduped URL list with classification.
 */
export async function parseSitemapFromUrl(entryUrl: string): Promise<ParsedSitemap> {
  const seenSitemaps = new Set<string>();
  const allLocs = new Set<string>();
  const warnings: string[] = [];
  let maxDepth = 0;

  async function crawl(url: string, depth: number): Promise<void> {
    if (depth > MAX_INDEX_DEPTH) {
      warnings.push(`Stopped at sitemap index depth ${MAX_INDEX_DEPTH}`);
      return;
    }
    if (seenSitemaps.has(url)) {
      return;
    }
    seenSitemaps.add(url);
    maxDepth = Math.max(maxDepth, depth);

    const xml = await fetchText(url);
    const { locs, isIndex } = extractLocs(xml);

    if (isIndex) {
      for (const child of locs) {
        if (seenSitemaps.size > 200) {
          warnings.push("Too many sitemap index entries; stopping crawl.");
          return;
        }
        await crawl(child, depth + 1);
      }
      return;
    }

    for (const loc of locs) {
      allLocs.add(loc);
      if (allLocs.size >= MAX_URLS) {
        warnings.push(`URL cap reached (${MAX_URLS}); results truncated.`);
        return;
      }
    }
  }

  await crawl(entryUrl, 0);

  const urls: HarvestUrl[] = [...allLocs].sort().map((loc) => ({
    loc,
    kind: classifyUrl(loc),
    groupKey: groupKeyForUrl(loc),
  }));

  return { urls, maxDepthReached: maxDepth, warnings };
}

export function countPatterns(urls: HarvestUrl[]): number {
  const keys = new Set(urls.map((u) => u.groupKey));
  return keys.size;
}
