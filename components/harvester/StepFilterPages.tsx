"use client";

import * as React from "react";
import type { HarvestUrl } from "@/lib/types";
import { useHarvester } from "./HarvesterContext";

const VISIBLE_ROWS = 8;

export function StepFilterPages() {
  const {
    setStep,
    activeFilters, addFilter, removeFilter,
    treeGroups, selectedLoc, toggleSelected,
    selectAllVisibleDetails, deselectAllDetails,
    detailSelectionCount,
  } = useHarvester();

  const [filterDraft, setFilterDraft] = React.useState("");
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    setExpanded((prev) => {
      const next = { ...prev };
      for (const g of treeGroups) {
        if (next[g.groupKey] === undefined) next[g.groupKey] = true;
      }
      return next;
    });
  }, [treeGroups]);

  const handleAdd = () => {
    if (filterDraft.trim()) { addFilter(filterDraft); setFilterDraft(""); }
  };

  const toggleGroup = (key: string) =>
    setExpanded((e) => ({ ...e, [key]: !e[key] }));

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @media (max-width: 700px) {
          .filter-grid { grid-template-columns: 1fr !important; }
          .tree-scroll  { max-height: 60vh !important; }
        }
      `}</style>

      {/* ── Page header ── */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: "#1a1a18" }}>Filter pages</h1>
          <span style={{ fontSize: 11, fontWeight: 500, padding: "2px 9px", borderRadius: 20, background: "#fffbeb", color: "#92400e", border: "1px solid #fde68a" }}>
            ⚠ Sample data
          </span>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "#6b6b65" }}>
          Use URL patterns to select which pages to harvest. The tree view groups pages by path segments.
        </p>
      </div>

      {/* ── Main layout: narrow left sidebar + wide right panel ── */}
      <div className="filter-grid" style={{ display: "grid", gridTemplateColumns: "clamp(200px, 26%, 260px) 1fr", gap: 20, alignItems: "start" }}>

        {/* ── Left sidebar — white card ── */}
        <div style={{ background: "#fff", border: "1px solid #e0e0da", borderRadius: 10, padding: "16px", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#4a4a45", marginBottom: 10 }}>
            URL pattern filter
          </div>

          {/* Filter input row */}
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <input
              value={filterDraft}
              onChange={(e) => setFilterDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
              placeholder="e.g. /blog/"
              style={{ flex: 1, padding: "7px 10px", border: "1px solid #d0d0ca", borderRadius: 7, fontSize: 13, fontFamily: "'DM Sans', system-ui, sans-serif", color: "#1a1a18", background: "#fff", outline: "none" }}
            />
            <button
              type="button"
              onClick={handleAdd}
              style={{ padding: "7px 10px", background: "#fff", border: "1px solid #d0d0ca", borderRadius: 7, fontSize: 12, fontWeight: 500, cursor: "pointer", color: "#1a1a18", fontFamily: "inherit", whiteSpace: "nowrap" }}
            >
              Add filter
            </button>
          </div>

          {/* Active filters label */}
          <div style={{ fontSize: 11, color: "#9f9f97", marginBottom: 6 }}>Active filters</div>

          {/* Active filter tags */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14, minHeight: 26 }}>
            {activeFilters.length === 0 ? (
              <span style={{ fontSize: 12, color: "#9f9f97" }}>No active filters</span>
            ) : (
              activeFilters.map((f) => (
                <span key={f} style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "#eff4ff", color: "#1d4ed8", border: "1px solid #bfdbfe", borderRadius: 20, fontSize: 12, padding: "3px 10px", cursor: "default" }}>
                  /{f}/
                  <span
                    role="button"
                    aria-label={`Remove ${f}`}
                    onClick={() => removeFilter(f)}
                    style={{ cursor: "pointer", fontSize: 14, lineHeight: 1, marginLeft: 2, fontWeight: 400 }}
                  >
                    ×
                  </span>
                </span>
              ))
            )}
          </div>

          {/* Selection summary — green box */}
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "11px 13px", fontSize: 12, color: "#15803d", lineHeight: 1.6 }}>
            <strong>{detailSelectionCount} child pages selected</strong> — listing/index pages excluded automatically. Ready to proceed.
          </div>
        </div>

        {/* ── Right: Tree panel ── */}
        <div style={{ background: "#fff", border: "1px solid #e0e0da", borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>

          {/* Panel header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", borderBottom: "1px solid #e8e8e4" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#1a1a18" }}>Matching pages — tree view</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={selectAllVisibleDetails} style={ghostBtn}>Select all</button>
              <button type="button" onClick={deselectAllDetails}      style={ghostBtn}>Deselect all</button>
            </div>
          </div>

          {/* Tree */}
          <div className="tree-scroll" style={{ maxHeight: "calc(100vh - 280px)", overflowY: "auto" }}>
            {treeGroups.length === 0 ? (
              <div style={{ padding: "40px 24px", textAlign: "center", fontSize: 13, color: "#9f9f97" }}>
                Load a sitemap on Step 1 to see pages here.
              </div>
            ) : (
              treeGroups.map((g) => (
                <TreeGroup
                  key={g.groupKey}
                  groupKey={g.groupKey}
                  listingUrls={g.listingUrls}
                  detailUrls={g.detailUrls}
                  utilityUrls={g.utilityUrls}
                  expanded={expanded[g.groupKey] !== false}
                  onToggle={() => toggleGroup(g.groupKey)}
                  selectedLoc={selectedLoc}
                  onToggleRow={toggleSelected}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <div style={{ marginTop: 28, borderTop: "1px solid #e8e8e4", paddingTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <button type="button" onClick={() => setStep(1)} style={secondaryBtn}>← Back</button>
        <button
          type="button"
          onClick={() => setStep(3)}
          style={primaryBtn}
        >
          Map Fields on Sample Page →
        </button>
      </div>
    </div>
  );
}

/* ─── Button styles ─── */
const primaryBtn: React.CSSProperties = { padding: "9px 18px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" };
const secondaryBtn: React.CSSProperties = { padding: "9px 18px", background: "#fff", color: "#1a1a18", border: "1px solid #d0d0ca", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" };
const ghostBtn: React.CSSProperties = { padding: "5px 10px", background: "transparent", color: "#6b6b65", border: "1px solid #d0d0ca", borderRadius: 6, fontSize: 12, cursor: "pointer", fontFamily: "inherit" };

/* ─── Tree group block ─── */
function TreeGroup({
  groupKey, listingUrls, detailUrls, utilityUrls,
  expanded, onToggle, selectedLoc, onToggleRow,
}: {
  groupKey: string; listingUrls: HarvestUrl[]; detailUrls: HarvestUrl[]; utilityUrls: HarvestUrl[];
  expanded: boolean; onToggle: () => void; selectedLoc: ReadonlySet<string>; onToggleRow: (loc: string) => void;
}) {
  const total       = listingUrls.length + detailUrls.length + utilityUrls.length;
  const shown       = detailUrls.slice(0, VISIBLE_ROWS);
  const hiddenCount = Math.max(0, detailUrls.length - VISIBLE_ROWS);
  const isListing   = listingUrls.length > 0;
  const isUtility   = utilityUrls.length > 0 && listingUrls.length === 0 && detailUrls.length === 0;

  return (
    <div style={{ borderBottom: "1px solid #e8e8e4" }}>

      {/* Group header row */}
      <div
        onClick={onToggle}
        style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", cursor: "pointer", background: "#fafafa", userSelect: "none" }}
      >
        {/* Toggle arrow */}
        <span style={{ fontSize: 9, color: "#9f9f97", width: 10, flexShrink: 0 }}>
          {expanded ? "▼" : "▶"}
        </span>

        {/* Path label */}
        <span style={{ flex: 1, fontFamily: "'DM Mono', ui-monospace, monospace", fontSize: 12, color: isUtility ? "#9f9f97" : "#3a3a36" }}>
          {groupKey}
        </span>

        {/* Badge */}
        {isListing && (
          <span style={{ fontSize: 10, fontWeight: 600, background: "#fef9c3", color: "#854d0e", padding: "2px 8px", borderRadius: 10, border: "1px solid #fde68a", flexShrink: 0 }}>
            Listing page — excluded
          </span>
        )}
        {isUtility && (
          <span style={{ fontSize: 10, fontWeight: 500, background: "#f5f5f3", color: "#9f9f97", padding: "2px 8px", borderRadius: 10, border: "1px solid #e0e0da", flexShrink: 0 }}>
            Utility — excluded
          </span>
        )}

        {/* Page count */}
        <span style={{ fontSize: 11, color: "#9f9f97", flexShrink: 0, marginLeft: 4 }}>
          {total} pages
        </span>
      </div>

      {/* Children */}
      {expanded && (
        <div>
          {/* Detail rows — selectable */}
          {shown.map((u) => {
            const checked = selectedLoc.has(u.loc);
            return (
              <div
                key={u.loc}
                onClick={() => onToggleRow(u.loc)}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 14px 7px 32px", borderTop: "1px solid #f0f0ee", cursor: "pointer", background: "#fff" }}
              >
                {/* Custom checkbox */}
                <div
                  style={{
                    width: 15, height: 15, borderRadius: 3, flexShrink: 0,
                    background: checked ? "#1d4ed8" : "#fff",
                    border: checked ? "none" : "1.5px solid #c8c8c2",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.12s",
                  }}
                >
                  {checked && <span style={{ color: "#fff", fontSize: 9, fontWeight: 700, lineHeight: 1 }}>✓</span>}
                </div>
                <span style={{ flex: 1, fontFamily: "'DM Mono', ui-monospace, monospace", fontSize: 12, color: "#5a5a56", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {shortPath(u.loc)}
                </span>
                <span style={{ fontSize: 10, fontWeight: 600, color: "#15803d", flexShrink: 0 }}>Detail</span>
              </div>
            );
          })}

          {/* Utility child rows */}
          {utilityUrls.map((u) => (
            <div key={u.loc} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 14px 7px 32px", borderTop: "1px solid #f0f0ee", background: "#fff" }}>
              <div style={{ width: 15, height: 15, borderRadius: 3, border: "1.5px solid #d0d0ca", background: "#f7f7f5", flexShrink: 0, opacity: 0.5 }} />
              <span style={{ flex: 1, fontFamily: "'DM Mono', ui-monospace, monospace", fontSize: 12, color: "#9f9f97", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {shortPath(u.loc)}
              </span>
              <span style={{ fontSize: 10, fontWeight: 500, color: "#9f9f97", flexShrink: 0 }}>Utility — excluded</span>
            </div>
          ))}

          {/* "… N more" row */}
          {hiddenCount > 0 && (
            <div style={{ padding: "6px 14px 6px 32px", borderTop: "1px solid #f0f0ee", fontSize: 11, color: "#9f9f97", fontStyle: "italic" }}>
              … {hiddenCount} more child pages
            </div>
          )}

          {detailUrls.length === 0 && utilityUrls.length === 0 && (
            <div style={{ padding: "8px 14px 8px 32px", fontSize: 12, color: "#9f9f97" }}>No URLs in this group.</div>
          )}
        </div>
      )}
    </div>
  );
}

function shortPath(loc: string): string {
  try { return new URL(loc).pathname; }
  catch { return loc; }
}
