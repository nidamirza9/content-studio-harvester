"use client";

import * as React from "react";
import { useHarvester } from "./HarvesterContext";

export function StepLoadSitemap() {
  const {
    parseSitemapUrl, loadSampleData, addSinglePageUrl,
    urls, stats, loading, error, treeGroups, clearError, setStep,
  } = useHarvester();

  const [sitemapInput, setSitemapInput] = React.useState("https://www.example-cms.com/sitemap.xml");
  const [singleInput, setSingleInput]   = React.useState("");
  const hasResults  = urls.length > 0;
  const canContinue = hasResults && !loading;

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>

      {/* ── Page header ── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 4 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: "#1a1a18" }}>Load your sitemap</h1>
          <button
            type="button"
            onClick={() => { clearError(); void loadSampleData(); }}
            style={{ fontSize: 11, fontWeight: 500, padding: "2px 9px", borderRadius: 20, background: "#fffbeb", color: "#92400e", border: "1px solid #fde68a", cursor: "pointer", fontFamily: "inherit" }}
          >
            ⚠ Sample data
          </button>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "#6b6b65" }}>
          Enter a single page URL or paste a <span style={{ color: "#1d4ed8" }}>sitemap.xml</span> link to discover all pages on your CMS site.
        </p>
      </div>

      {error && (
        <div role="alert" style={{ marginBottom: 16, borderRadius: 8, border: "1px solid #fecaca", background: "#fef2f2", padding: "10px 14px", fontSize: 13, color: "#b91c1c" }}>
          {error}
        </div>
      )}

      {/* ── 2-col: left source card | right preview card ── */}
      <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 20, alignItems: "start" }}>

        {/* ── Left: Sitemap source ── */}
        <div style={{ background: "#fff", border: "1px solid #e8e8e4", borderRadius: 10, padding: "18px 20px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>

          {/* Card title */}
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 14, fontSize: 13, fontWeight: 600, color: "#1a1a18" }}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="6" stroke="#1d4ed8" strokeWidth="1.5" />
              <path d="M7 4v3l2 1" stroke="#1d4ed8" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Sitemap source
          </div>

          {/* Sitemap XML URL */}
          <div style={{ fontSize: 12, fontWeight: 500, color: "#6b6b65", marginBottom: 5 }}>Sitemap XML URL</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <input
              value={sitemapInput}
              onChange={(e) => setSitemapInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void parseSitemapUrl(sitemapInput); }}
              placeholder="https://yoursite.com/sitemap.xml"
              spellCheck={false}
              style={{ flex: 1, padding: "8px 10px", border: "1px solid #d0d0ca", borderRadius: 7, fontSize: 13, fontFamily: "'DM Sans', system-ui, sans-serif", color: "#1a1a18", background: "#fff", outline: "none" }}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => void parseSitemapUrl(sitemapInput)}
              style={{ padding: "8px 16px", background: loading ? "#93b4fb" : "#1d4ed8", color: "#fff", border: "none", borderRadius: 7, fontSize: 13, fontWeight: 500, cursor: loading ? "not-allowed" : "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}
            >
              {loading ? "Parsing…" : "Parse"}
            </button>
          </div>

          {/* Divider */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, color: "#9f9f97", fontSize: 12 }}>
            <div style={{ flex: 1, height: 1, background: "#e8e8e4" }} />
            or add a single page URL
            <div style={{ flex: 1, height: 1, background: "#e8e8e4" }} />
          </div>

          {/* Single page URL */}
          <div style={{ fontSize: 12, fontWeight: 500, color: "#6b6b65", marginBottom: 5 }}>Single page URL</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <input
              value={singleInput}
              onChange={(e) => setSingleInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { addSinglePageUrl(singleInput); setSingleInput(""); }
              }}
              placeholder="https://yoursite.com/blog/article-name"
              spellCheck={false}
              style={{ flex: 1, padding: "8px 10px", border: "1px solid #d0d0ca", borderRadius: 7, fontSize: 13, fontFamily: "'DM Sans', system-ui, sans-serif", color: "#9f9f97", background: "#fff", outline: "none" }}
            />
            <button
              type="button"
              onClick={() => { addSinglePageUrl(singleInput); setSingleInput(""); }}
              style={{ padding: "8px 14px", background: "#fff", color: "#1a1a18", border: "1px solid #d0d0ca", borderRadius: 7, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}
            >
              Add
            </button>
          </div>

          {/* Info box */}
          <div style={{ background: "#eff4ff", border: "1px solid #bfdbfe", borderRadius: 7, padding: "10px 12px", fontSize: 12, color: "#1d4ed8", lineHeight: 1.65 }}>
            <strong>Supported formats:</strong> sitemap.xml, sitemap index files (nested sitemaps),
            and individual page URLs. Works with Sitecore, Optimizely, and Contentstack sites.
          </div>

          {/* Stat boxes — only when data is loaded */}
          {hasResults && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 14 }}>
              {[
                { v: stats.totalPages,   l: "Total pages found" },
                { v: stats.patternCount, l: "URL patterns detected" },
                { v: stats.sitemapDepth, l: "Sitemap depth" },
              ].map(({ v, l }) => (
                <div key={l} style={{ background: "#f7f7f5", border: "1px solid #e8e8e4", borderRadius: 7, padding: "10px 8px", textAlign: "center" }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1a18" }}>{v}</div>
                  <div style={{ fontSize: 10, color: "#9f9f97", marginTop: 2 }}>{l}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Right: Sitemap preview ── */}
        <div style={{ background: "#fff", border: "1px solid #e8e8e4", borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
          {/* Card head */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 16px", borderBottom: "1px solid #e8e8e4", background: "#fafafa" }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#6b6b65" }}>Sitemap preview</span>
            {hasResults ? (
              <span style={{ fontSize: 11, fontWeight: 500, background: "#f0fdf4", color: "#15803d", padding: "2px 9px", borderRadius: 20, border: "1px solid #bbf7d0" }}>
                {stats.totalPages} pages found
              </span>
            ) : (
              <span style={{ fontSize: 11, background: "#f7f7f5", color: "#9f9f97", padding: "2px 9px", borderRadius: 20, border: "1px solid #e8e8e4" }}>
                Waiting for URL…
              </span>
            )}
          </div>

          {/* Card body */}
          {loading ? (
            <Shimmer />
          ) : !hasResults ? (
            <div style={{ padding: "56px 24px", textAlign: "center", fontSize: 13, color: "#9f9f97" }}>
              Enter a sitemap URL above and click Parse to preview discovered pages.
            </div>
          ) : (
            <div style={{ padding: 16, maxHeight: 420, overflowY: "auto" }}>
              <div style={{ fontFamily: "'DM Mono', ui-monospace, monospace", fontSize: 11, marginBottom: 10, color: "#9f9f97", fontWeight: 600 }}>
                {sitemapInput.replace(/^https?:\/\//, "")} — {stats.totalPages} URLs found
              </div>
              {treeGroups.map((g) => {
                const allUrls = [...g.listingUrls, ...g.detailUrls, ...g.utilityUrls];
                const shown   = g.detailUrls.slice(0, 5);
                const rest    = g.detailUrls.length - shown.length;
                return (
                  <div key={g.groupKey} style={{ marginBottom: 14 }}>
                    <div style={{ fontFamily: "'DM Mono', ui-monospace, monospace", fontSize: 11 }}>
                      <span style={{ color: "#6b6b65", fontWeight: 500 }}>{g.groupKey}</span>
                      <span style={{ marginLeft: 6, background: "#eff4ff", color: "#1d4ed8", padding: "1px 5px", borderRadius: 4, fontSize: 10 }}>
                        {allUrls.length} pages
                      </span>
                    </div>
                    {shown.map((u) => (
                      <div key={u.loc} style={{ paddingLeft: 12, fontSize: 11, color: "#1d4ed8", lineHeight: 2.2, fontFamily: "'DM Mono', ui-monospace, monospace" }}>
                        {pathname(u.loc)}
                      </div>
                    ))}
                    {rest > 0 && (
                      <div style={{ paddingLeft: 12, fontSize: 11, color: "#9f9f97", fontStyle: "italic", fontFamily: "'DM Mono', ui-monospace, monospace" }}>
                        … {rest} more
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Footer ── */}
      <div style={{ marginTop: 28, borderTop: "1px solid #e8e8e4", paddingTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, color: "#9f9f97" }}>Step 1 of 5 — Discover pages</span>
        {canContinue && (
          <button
            type="button"
            onClick={() => setStep(2)}
            style={{ padding: "9px 18px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}
          >
            Continue to Filter Pages →
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Shimmer loading ── */
function Shimmer() {
  return (
    <div style={{ padding: 20, display: "flex", alignItems: "center", gap: 5 }}>
      {[0, 0.2, 0.4].map((d, i) => (
        <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#1d4ed8", animation: `shim 1.2s ${d}s ease-in-out infinite` }} />
      ))}
      <span style={{ marginLeft: 8, fontSize: 12, color: "#9f9f97" }}>Parsing sitemap…</span>
      <style>{`@keyframes shim{0%,80%,100%{opacity:.25}40%{opacity:1}}`}</style>
    </div>
  );
}

function pathname(loc: string): string {
  try { return new URL(loc).pathname || "/"; }
  catch { return loc; }
}
