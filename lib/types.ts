export type PageKind = "detail" | "listing" | "utility";

export interface HarvestUrl {
  loc: string;
  kind: PageKind;
  /** Inferred template bucket for grouping (e.g. Blog, News, Property, Detail (careers)). */
  groupKey: string;
}

export interface ParseSitemapResponse {
  ok: true;
  sourceLabel: string;
  urls: HarvestUrl[];
  stats: {
    totalPages: number;
    patternCount: number;
    sitemapDepth: number;
  };
  warnings?: string[];
}

export interface ParseSitemapError {
  ok: false;
  error: string;
  code?: string;
}
