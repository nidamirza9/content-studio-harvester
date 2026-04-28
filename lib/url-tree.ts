import type { HarvestUrl } from "./types";

export interface UrlTreeGroup {
  groupKey: string;
  listingUrls: HarvestUrl[];
  detailUrls: HarvestUrl[];
  utilityUrls: HarvestUrl[];
}

export function buildUrlTree(urls: HarvestUrl[]): UrlTreeGroup[] {
  const map = new Map<string, HarvestUrl[]>();
  for (const u of urls) {
    const list = map.get(u.groupKey) ?? [];
    list.push(u);
    map.set(u.groupKey, list);
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([groupKey, list]) => ({
      groupKey,
      listingUrls: list.filter((x) => x.kind === "listing"),
      detailUrls: list.filter((x) => x.kind === "detail"),
      utilityUrls: list.filter((x) => x.kind === "utility"),
    }));
}

/** Strip leading/trailing slashes to produce a plain filter token (e.g. `/blog/` → `blog`). */
export function suggestedFiltersFromTree(groups: UrlTreeGroup[]): string[] {
  return groups
    .filter((g) => g.detailUrls.length >= 3)
    .map((g) => g.groupKey.replace(/^\/|\/$/g, ""))
    .filter(Boolean);
}
