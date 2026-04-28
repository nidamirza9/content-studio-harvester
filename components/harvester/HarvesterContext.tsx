"use client";

import * as React from "react";
import type { HarvestUrl } from "@/lib/types";
import { classifyUrl, groupKeyForUrl, urlMatchesFilter } from "@/lib/url-classifier";
import { buildUrlTree, suggestedFiltersFromTree } from "@/lib/url-tree";
import { buildSampleHarvestUrls, isSampleSitemapInput } from "@/lib/sample-sitemap";

export type WizardStep = 1 | 2 | 3;

type HarvesterContextValue = {
  step: WizardStep;
  setStep: (s: WizardStep) => void;
  aiAssist: boolean;
  setAiAssist: (v: boolean) => void;
  urls: HarvestUrl[];
  sourceLabel: string;
  loading: boolean;
  error: string | null;
  parseSitemapUrl: (url: string) => Promise<void>;
  loadSampleData: () => Promise<void>;
  addSinglePageUrl: (raw: string) => void;
  activeFilters: string[];
  addFilter: (pattern: string) => void;
  removeFilter: (pattern: string) => void;
  selectedLoc: ReadonlySet<string>;
  toggleSelected: (loc: string) => void;
  selectAllVisibleDetails: () => void;
  deselectAllDetails: () => void;
  detailSelectionCount: number;
  /** Detail URLs that match current filters (or all details if no filters). */
  visibleDetailUrls: HarvestUrl[];
  treeGroups: ReturnType<typeof buildUrlTree>;
  aiSuggestedFilters: string[];
  stats: { totalPages: number; patternCount: number; sitemapDepth: number };
  clearError: () => void;
};

const HarvesterContext = React.createContext<HarvesterContextValue | null>(null);

function normalizeHttpUrl(raw: string): string {
  const t = raw.trim();
  if (!t) {
    throw new Error("URL is empty");
  }
  if (!/^https?:\/\//i.test(t)) {
    return `https://${t}`;
  }
  return t;
}

export function HarvesterProvider({ children }: { children: React.ReactNode }) {
  const [step, setStep] = React.useState<WizardStep>(1);
  const [aiAssist, setAiAssist] = React.useState(false);
  const [urls, setUrls] = React.useState<HarvestUrl[]>([]);
  const [sourceLabel, setSourceLabel] = React.useState("");
  const [stats, setStats] = React.useState({ totalPages: 0, patternCount: 0, sitemapDepth: 0 });
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [activeFilters, setActiveFilters] = React.useState<string[]>([]);
  const [selectedLoc, setSelectedLoc] = React.useState<Set<string>>(() => new Set());

  const treeGroups = React.useMemo(() => buildUrlTree(urls), [urls]);

  const aiSuggestedFilters = React.useMemo(() => {
    const base = suggestedFiltersFromTree(treeGroups);
    return base.filter((f) => !activeFilters.includes(f));
  }, [treeGroups, activeFilters]);

  const visibleDetailUrls = React.useMemo(() => {
    const details = urls.filter((u) => u.kind === "detail");
    if (activeFilters.length === 0) {
      return details;
    }
    return details.filter((u) => activeFilters.some((f) => urlMatchesFilter(u.loc, f)));
  }, [urls, activeFilters]);

  const detailSelectionCount = React.useMemo(() => {
    return visibleDetailUrls.filter((u) => selectedLoc.has(u.loc)).length;
  }, [visibleDetailUrls, selectedLoc]);

  const reselectForFilters = React.useCallback(
    (nextFilters: string[], allUrls: HarvestUrl[]) => {
      const details = allUrls.filter((u) => u.kind === "detail");
      if (nextFilters.length === 0) {
        setSelectedLoc(new Set(details.map((d) => d.loc)));
        return;
      }
      const next = new Set<string>();
      for (const u of details) {
        if (nextFilters.some((f) => urlMatchesFilter(u.loc, f))) {
          next.add(u.loc);
        }
      }
      setSelectedLoc(next);
    },
    []
  );

  const ingestParsed = React.useCallback(
    (payload: {
      sourceLabel: string;
      urls: HarvestUrl[];
      stats: { totalPages: number; patternCount: number; sitemapDepth: number };
    }) => {
      setSourceLabel(payload.sourceLabel);
      setUrls(payload.urls);
      setStats({
        totalPages: payload.stats.totalPages,
        patternCount: payload.stats.patternCount,
        sitemapDepth: payload.stats.sitemapDepth,
      });
      setActiveFilters([]);
      reselectForFilters([], payload.urls);
    },
    [reselectForFilters]
  );

  /**
   * Load demo data entirely client-side — no API call, no cheerio compilation needed.
   * Also called by parseSitemapUrl when it detects a sample/demo URL.
   */
  const loadSampleData = React.useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      // Brief artificial delay so the loading shimmer is visible
      await new Promise<void>((resolve) => setTimeout(resolve, 600));
      const urls = buildSampleHarvestUrls();
      const patternCount = new Set(urls.map((u) => u.groupKey)).size;
      ingestParsed({
        sourceLabel: "example-cms.com/sitemap.xml",
        urls,
        stats: { totalPages: urls.length, patternCount, sitemapDepth: 2 },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sample data");
    } finally {
      setLoading(false);
    }
  }, [ingestParsed]);

  const parseSitemapUrl = React.useCallback(
    async (url: string) => {
      let normalized: string;
      try {
        normalized = normalizeHttpUrl(url);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Invalid URL");
        return;
      }

      // Short-circuit sample URLs — load client-side, no API needed
      if (isSampleSitemapInput(normalized)) {
        return loadSampleData();
      }

      setError(null);
      setLoading(true);
      try {
        const res = await fetch("/api/parse-sitemap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: normalized }),
        });
        const data = await res.json();
        if (!data.ok) {
          setError(data.error ?? "Request failed");
          return;
        }
        ingestParsed(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Network error");
      } finally {
        setLoading(false);
      }
    },
    [ingestParsed, loadSampleData]
  );

  const addSinglePageUrl = React.useCallback(
    (raw: string) => {
      setError(null);
      try {
        const loc = normalizeHttpUrl(raw);
        new URL(loc);
        const nu: HarvestUrl = {
          loc,
          kind: classifyUrl(loc),
          groupKey: groupKeyForUrl(loc),
        };
        setUrls((prev) => {
          if (prev.some((p) => p.loc === nu.loc)) {
            return prev;
          }
          const merged = [...prev, nu];
          setStats((s) => ({
            totalPages: merged.length,
            patternCount: new Set(merged.map((u) => u.groupKey)).size,
            sitemapDepth: Math.max(s.sitemapDepth, 1),
          }));
          if (!sourceLabel) {
            setSourceLabel("Manual URLs");
          }
          setSelectedLoc((sel) => {
            const n = new Set(sel);
            if (nu.kind === "detail") {
              n.add(nu.loc);
            }
            return n;
          });
          return merged;
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Invalid URL");
      }
    },
    [sourceLabel]
  );

  const addFilter = React.useCallback(
    (pattern: string) => {
      const normalized = pattern.replace(/^\/+|\/+$/g, "").trim().toLowerCase();
      if (!normalized) {
        return;
      }
      setActiveFilters((prev) => {
        if (prev.includes(normalized)) {
          return prev;
        }
        const next = [...prev, normalized];
        reselectForFilters(next, urls);
        return next;
      });
    },
    [reselectForFilters, urls]
  );

  const removeFilter = React.useCallback(
    (pattern: string) => {
      setActiveFilters((prev) => {
        const next = prev.filter((p) => p !== pattern);
        reselectForFilters(next, urls);
        return next;
      });
    },
    [reselectForFilters, urls]
  );

  const toggleSelected = React.useCallback((loc: string) => {
    setSelectedLoc((prev) => {
      const n = new Set(prev);
      if (n.has(loc)) {
        n.delete(loc);
      } else {
        n.add(loc);
      }
      return n;
    });
  }, []);

  const selectAllVisibleDetails = React.useCallback(() => {
    setSelectedLoc((prev) => {
      const n = new Set(prev);
      for (const u of visibleDetailUrls) {
        n.add(u.loc);
      }
      return n;
    });
  }, [visibleDetailUrls]);

  const deselectAllDetails = React.useCallback(() => {
    setSelectedLoc((prev) => {
      const n = new Set(prev);
      for (const u of visibleDetailUrls) {
        n.delete(u.loc);
      }
      return n;
    });
  }, [visibleDetailUrls]);

  const value = React.useMemo(
    (): HarvesterContextValue => ({
      step,
      setStep,
      aiAssist,
      setAiAssist,
      urls,
      sourceLabel,
      loading,
      error,
      parseSitemapUrl,
      loadSampleData,
      addSinglePageUrl,
      activeFilters,
      addFilter,
      removeFilter,
      selectedLoc,
      toggleSelected,
      selectAllVisibleDetails,
      deselectAllDetails,
      detailSelectionCount,
      visibleDetailUrls,
      treeGroups,
      aiSuggestedFilters,
      stats,
      clearError: () => setError(null),
    }),
    [
      step,
      aiAssist,
      urls,
      sourceLabel,
      loading,
      error,
      parseSitemapUrl,
      loadSampleData,
      addSinglePageUrl,
      activeFilters,
      addFilter,
      removeFilter,
      selectedLoc,
      toggleSelected,
      selectAllVisibleDetails,
      deselectAllDetails,
      detailSelectionCount,
      visibleDetailUrls,
      treeGroups,
      aiSuggestedFilters,
      stats,
    ]
  );

  return <HarvesterContext.Provider value={value}>{children}</HarvesterContext.Provider>;
}

export function useHarvester() {
  const ctx = React.useContext(HarvesterContext);
  if (!ctx) {
    throw new Error("useHarvester must be used within HarvesterProvider");
  }
  return ctx;
}
