"use client";

/**
 * StepMapFields — Screen 3
 * - Reads all URLs loaded in Screen 1 / filtered in Screen 2 from context
 * - Lets user pick or manually edit a preview URL
 * - Fetches the page server-side via /api/fetch-page (real Cheerio extraction)
 * - Falls back to rich template mock when URL is not reachable
 * - "Map All Content" checkbox maps every extracted element at once
 * - Each mapped field carries selector (className / id) + componentName
 */

import * as React from "react";
import { useHarvester } from "./HarvesterContext";
import type { ExtractedElement, FetchPageSuccess } from "@/app/api/fetch-page/route";

/* ─────────────────────────────────────────────
   Domain types
───────────────────────────────────────────── */
type FieldType = "Text" | "Media URL" | "HTML" | "Date" | "URL";

interface MappedField {
  id:            string;
  name:          string;
  componentName: string;
  selector:      string;
  fieldType:     FieldType;
  previewValue:  string;
}

interface MetaField { key: string; label: string; enabled: boolean; }

/* ─────────────────────────────────────────────
   Static fallback mock data (used when fetch fails / sample mode)
───────────────────────────────────────────── */
interface MockTemplate {
  label:     string;
  sampleUrl: string;
  elements:  ExtractedElement[];
}

const MOCK: Record<string, MockTemplate> = {
  blog: {
    label: "Blog pages",
    sampleUrl: "https://www.example-cms.com/blog/how-to-qa-test-sitecore-migration",
    elements: [
      { id: "page-title",   label: "Article Title",   componentName: "ArticleTitle",   selector: "h1.article-title",    fieldType: "Text",      content: "How to QA test a Sitecore migration in 5 steps" },
      { id: "author-meta",  label: "Author & Date",   componentName: "AuthorMeta",     selector: ".author-meta",        fieldType: "Text",      content: "Jane Smith · 17 January 2025" },
      { id: "hero-image",   label: "Hero Image",      componentName: "HeroImage",      selector: ".hero-image img",     fieldType: "Media URL", content: "/images/blog/sitecore-qa-hero.jpg" },
      { id: "article-body", label: "Article Body",    componentName: "ArticleBody",    selector: "article.body",        fieldType: "HTML",      content: "When migrating a CMS platform, QA teams face a unique challenge…" },
      { id: "cta-button",   label: "CTA Button Text", componentName: "CTAButton",      selector: ".cta-button",         fieldType: "Text",      content: "Download the full checklist" },
      { id: "article-tags", label: "Tags",            componentName: "ArticleTags",    selector: ".article-tags span",  fieldType: "Text",      content: "Sitecore, QA Testing" },
    ],
  },
  news: {
    label: "News pages",
    sampleUrl: "https://www.example-cms.com/news/sitecore-cms-cloud-launch",
    elements: [
      { id: "news-title",   label: "Headline",        componentName: "NewsHeadline",   selector: "h1.news-headline",   fieldType: "Text",      content: "Sitecore launches cloud-native CMS for enterprise" },
      { id: "pub-date",     label: "Published Date",  componentName: "PublishedDate",  selector: "time[datetime]",     fieldType: "Date",      content: "15 March 2025" },
      { id: "hero-image",   label: "Hero Image",      componentName: "NewsHero",       selector: ".news-hero img",     fieldType: "Media URL", content: "/images/news/cloud-launch.jpg" },
      { id: "article-body", label: "Article Body",    componentName: "NewsBody",       selector: ".news-body",         fieldType: "HTML",      content: "Sitecore announced the general availability of its cloud-native platform…" },
      { id: "category-tag", label: "Category",        componentName: "CategoryBadge", selector: ".news-category",     fieldType: "Text",      content: "Product News" },
    ],
  },
  resources: {
    label: "Resources",
    sampleUrl: "https://www.example-cms.com/resources/qa-checklist-pdf",
    elements: [
      { id: "resource-title",label: "Resource Title", componentName: "ResourceTitle",  selector: "h1.resource-title",  fieldType: "Text",      content: "QA Checklist for CMS Migration" },
      { id: "resource-img",  label: "Thumbnail",      componentName: "ResourceThumb",  selector: ".resource-thumbnail img", fieldType: "Media URL", content: "/images/resources/checklist-thumb.jpg" },
      { id: "description",   label: "Description",    componentName: "ResourceDesc",   selector: ".resource-description",  fieldType: "HTML",      content: "A comprehensive checklist to validate your CMS migration…" },
      { id: "download-url",  label: "Download URL",   componentName: "DownloadButton", selector: "a.download-btn",     fieldType: "URL",       content: "/downloads/qa-checklist-2025.pdf" },
      { id: "file-type",     label: "File Type",      componentName: "FileBadge",      selector: ".file-type-badge",   fieldType: "Text",      content: "PDF" },
    ],
  },
};

const FIELD_TYPES: FieldType[] = ["Text", "Media URL", "HTML", "Date", "URL"];

const DEFAULT_META: MetaField[] = [
  { key: "meta-title",  label: "Meta title",       enabled: true  },
  { key: "meta-desc",   label: "Meta description", enabled: true  },
  { key: "og-title",    label: "OG title",         enabled: true  },
  { key: "og-image",    label: "OG image",         enabled: true  },
  { key: "canonical",   label: "Canonical URL",    enabled: true  },
  { key: "robots",      label: "Robots",           enabled: false },
  { key: "schema-type", label: "Schema type",      enabled: false },
];

function toMapped(el: ExtractedElement): MappedField {
  return { id: el.id, name: el.label, componentName: el.componentName, selector: el.selector, fieldType: el.fieldType as FieldType, previewValue: el.content };
}

/* ─────────────────────────────────────────────
   Field-type badge
───────────────────────────────────────────── */
function FieldBadge({ ft }: { ft: FieldType }) {
  if (ft === "Media URL") return <span style={{ fontSize: 11, color: "#6b6b65" }}>Media URL</span>;
  if (ft === "HTML")      return <span style={{ fontSize: 11, color: "#6b6b65" }}>Preview — first 200 chars</span>;
  return <span style={{ fontSize: 11, fontWeight: 600, background: "#eff4ff", color: "#1d4ed8", padding: "2px 8px", borderRadius: 10, border: "1px solid #bfdbfe" }}>Full extract</span>;
}

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
export function StepMapFields() {
  const { setStep, treeGroups, urls } = useHarvester();

  /* derive template keys from real treeGroups */
  const templateKeys = React.useMemo<string[]>(() => {
    const found: string[] = [];
    for (const g of treeGroups) {
      const k = g.groupKey.replace(/\//g, "").toLowerCase();
      if (MOCK[k]) found.push(k);
    }
    return found.length > 0 ? [...new Set(found)] : Object.keys(MOCK);
  }, [treeGroups]);

  /* page count per template */
  const templateCount = React.useMemo<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    for (const g of treeGroups) {
      const k = g.groupKey.replace(/\//g, "").toLowerCase();
      if (MOCK[k]) m[k] = g.listingUrls.length + g.detailUrls.length + g.utilityUrls.length;
    }
    return m;
  }, [treeGroups]);

  const [activeTemplate, setActiveTemplate] = React.useState<string>(() => templateKeys[0] ?? "blog");
  const mock = MOCK[activeTemplate] ?? MOCK["blog"];

  /* URLs for active template from Screen 1 / 2 context */
  const contextUrls = React.useMemo(() => {
    const key = activeTemplate;
    return urls.filter((u) => {
      const p = (() => { try { return new URL(u.loc).pathname.toLowerCase(); } catch { return u.loc.toLowerCase(); } })();
      const gk = (u.groupKey ?? "").toLowerCase().replace(/\//g, "");
      return p.includes(`/${key}/`) || gk === key;
    });
  }, [urls, activeTemplate]);

  /* Selected preview URL */
  const [previewUrl,  setPreviewUrl]  = React.useState<string>(() => mock.sampleUrl);
  const [urlDraft,    setUrlDraft]    = React.useState<string>(() => mock.sampleUrl);
  const [editingUrl,  setEditingUrl]  = React.useState(false);
  const isSample = previewUrl === mock.sampleUrl || previewUrl.includes("example-cms.com");

  /* Reset when template changes */
  React.useEffect(() => {
    setPreviewUrl(mock.sampleUrl);
    setUrlDraft(mock.sampleUrl);
    setFetchState({ status: "idle", elements: [], metaTags: {}, title: "" });
  }, [activeTemplate, mock.sampleUrl]);

  /* Fetched page state */
  type FetchState = { status: "idle" | "loading" | "ok" | "error"; elements: ExtractedElement[]; metaTags: Record<string, string>; title: string; errorMsg?: string };
  const [fetchState, setFetchState] = React.useState<FetchState>({ status: "idle", elements: [], metaTags: {}, title: "" });

  /* Active elements: real fetched OR mock fallback */
  const activeElements: ExtractedElement[] = fetchState.status === "ok" && fetchState.elements.length > 0
    ? fetchState.elements
    : mock.elements;

  /* Fetch real page */
  const fetchPage = React.useCallback(async (url: string) => {
    if (url.includes("example-cms.com")) {
      setFetchState({ status: "idle", elements: [], metaTags: {}, title: "" });
      return;
    }
    setFetchState({ status: "loading", elements: [], metaTags: {}, title: "" });
    try {
      const res  = await fetch("/api/fetch-page", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const data = (await res.json()) as FetchPageSuccess | { ok: false; error: string };
      // #region agent log
      fetch('http://127.0.0.1:7811/ingest/05586635-4911-4471-a276-25767c95eaff',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'81ead6'},body:JSON.stringify({sessionId:'81ead6',hypothesisId:'H-A/H-B/H-C',location:'StepMapFields.tsx:fetchPage',message:'API response received',data:{ok:data.ok,elementsCount:(data as FetchPageSuccess).elements?.length??0,elementIds:(data as FetchPageSuccess).elements?.map(e=>e.id)??[],url},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      if (data.ok) {
        setFetchState({ status: "ok", elements: data.elements, metaTags: data.metaTags, title: data.title });
        /* Auto-populate meta tags from real page */
        if (Object.keys(data.metaTags).length > 0) {
          setMetaFields((prev) => {
            const known = new Set(prev.map((m) => m.key));
            const extras = Object.keys(data.metaTags)
              .filter((k) => !known.has(k) && ["description","og:title","og:image","twitter:title","twitter:image","canonical"].includes(k))
              .slice(0, 5)
              .map((k) => ({ key: k, label: k, enabled: true }));
            return extras.length > 0 ? [...prev, ...extras] : prev;
          });
        }
      } else {
        setFetchState({ status: "error", elements: [], metaTags: {}, title: "", errorMsg: (data as { ok: false; error: string }).error });
      }
    } catch (e) {
      setFetchState({ status: "error", elements: [], metaTags: {}, title: "", errorMsg: e instanceof Error ? e.message : "Network error" });
    }
  }, []);

  /* Mapped fields per template */
  const [allFields, setAllFields] = React.useState<Record<string, MappedField[]>>(() => ({
    blog: MOCK.blog.elements.map(toMapped),
    news: [], resources: [],
  }));

  /* Map-all toggle */
  const [mapAll, setMapAll] = React.useState(false);

  /* Meta fields */
  const [metaFields,      setMetaFields]      = React.useState<MetaField[]>(DEFAULT_META);
  const [showAllMeta,     setShowAllMeta]      = React.useState(false);
  const [customMetaInput, setCustomMetaInput]  = React.useState("");

  /* Preview hover */
  const [hovered, setHovered] = React.useState<string | null>(null);

  const currentFields: MappedField[] = allFields[activeTemplate] ?? [];
  const mappedIds    = new Set(currentFields.map((f) => f.id));
  const metaEnabled  = metaFields.filter((m) => m.enabled).length;
  const visibleMeta  = showAllMeta ? metaFields : metaFields.filter((m) => m.enabled);

  /* ── Actions ── */
  const mapElement = (el: ExtractedElement) => {
    if (mappedIds.has(el.id)) return;
    setAllFields((p) => ({ ...p, [activeTemplate]: [...(p[activeTemplate] ?? []), toMapped(el)] }));
  };

  const removeField = (id: string) =>
    setAllFields((p) => ({ ...p, [activeTemplate]: (p[activeTemplate] ?? []).filter((f) => f.id !== id) }));

  const updateFieldType = (id: string, ft: FieldType) =>
    setAllFields((p) => ({ ...p, [activeTemplate]: (p[activeTemplate] ?? []).map((f) => f.id === id ? { ...f, fieldType: ft } : f) }));

  const handleMapAll = (checked: boolean) => {
    setMapAll(checked);
    // #region agent log
    fetch('http://127.0.0.1:7811/ingest/05586635-4911-4471-a276-25767c95eaff',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'81ead6'},body:JSON.stringify({sessionId:'81ead6',hypothesisId:'H-D/H-A',location:'StepMapFields.tsx:handleMapAll',message:'Map All triggered',data:{checked,activeElementsCount:activeElements.length,fetchStatus:fetchState.status,activeTemplate},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    if (checked) {
      setAllFields((p) => ({ ...p, [activeTemplate]: activeElements.map(toMapped) }));
    }
  };

  const applyUrl = (url: string) => {
    // #region agent log
    fetch('http://127.0.0.1:7811/ingest/05586635-4911-4471-a276-25767c95eaff',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'81ead6'},body:JSON.stringify({sessionId:'81ead6',hypothesisId:'H-A/H-E',location:'StepMapFields.tsx:applyUrl',message:'applyUrl called — clearing fields',data:{url,activeTemplate,isSample:url.includes('example-cms.com')},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    setPreviewUrl(url);
    setUrlDraft(url);
    setEditingUrl(false);
    setMapAll(false);
    /* clear mapped fields for re-mapping */
    setAllFields((p) => ({ ...p, [activeTemplate]: [] }));
    void fetchPage(url);
  };

  const toggleMeta = (key: string) => setMetaFields((p) => p.map((m) => m.key === key ? { ...m, enabled: !m.enabled } : m));

  const addCustomMeta = () => {
    const v = customMetaInput.trim(); if (!v) return;
    const key = v.toLowerCase().replace(/\s+/g, "-");
    if (!metaFields.some((m) => m.key === key))
      setMetaFields((p) => [...p, { key, label: v, enabled: true }]);
    setCustomMetaInput("");
  };

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        .mf-el { transition: outline 0.1s, background 0.1s; }
        .mf-el:hover { outline: 2px solid #1d4ed8 !important; cursor: pointer; }
        @media (max-width: 860px) { .map-grid { grid-template-columns: 1fr !important; } }
      `}</style>

      {/* ── Header ── */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: "#1a1a18" }}>Map fields</h1>
          <span style={{ fontSize: 11, fontWeight: 500, padding: "2px 9px", borderRadius: 20, background: "#fffbeb", color: "#92400e", border: "1px solid #fde68a" }}>⚠ Sample data</span>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "#6b6b65" }}>
          Click any element on the page preview to map it as a field. Mapped fields and meta fields are shown on the right.
        </p>
      </div>

      {/* ── Template tabs ── */}
      <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid #e0e0da", marginBottom: 14 }}>
        <span style={{ fontSize: 11, color: "#9f9f97", marginRight: 14, paddingBottom: 10, whiteSpace: "nowrap" }}>Mapping template</span>
        {templateKeys.map((key) => {
          const t = MOCK[key]; const cnt = templateCount[key] ?? 0; const active = key === activeTemplate;
          return (
            <button key={key} type="button" onClick={() => setActiveTemplate(key)} style={{ background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: active ? 600 : 400, color: active ? "#1d4ed8" : "#6b6b65", padding: "0 14px 10px", borderBottom: active ? "2px solid #1d4ed8" : "2px solid transparent", marginBottom: -1, whiteSpace: "nowrap" }}>
              {t.label} {cnt > 0 && <span style={{ fontSize: 11, color: active ? "#1d4ed8" : "#9f9f97" }}>({cnt})</span>}
            </button>
          );
        })}
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: "#9f9f97", paddingBottom: 10, whiteSpace: "nowrap" }}>Each template saved independently</span>
      </div>

      {/* ── URL picker bar ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap", background: "#fafaf8", border: "1px solid #e0e0da", borderRadius: 8, padding: "10px 14px" }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: "#4a4a45", whiteSpace: "nowrap" }}>Preview URL</span>

        {/* Dropdown — real URLs from Screen 1/2 */}
        <select
          value={previewUrl}
          onChange={(e) => applyUrl(e.target.value)}
          style={{ fontSize: 12, padding: "5px 8px", border: "1px solid #d0d0ca", borderRadius: 7, background: "#fff", color: "#1a1a18", fontFamily: "'DM Mono', ui-monospace, monospace", maxWidth: 340, cursor: "pointer", flex: "1 1 200px" }}
        >
          <option value={mock.sampleUrl}>⬡ Sample / demo page</option>
          {contextUrls.length > 0 && (
            <optgroup label={`From sitemap (${contextUrls.length} URLs)`}>
              {contextUrls.slice(0, 40).map((u) => (
                <option key={u.loc} value={u.loc}>
                  {(() => { try { return new URL(u.loc).pathname; } catch { return u.loc; } })()}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        {/* Manual edit */}
        {editingUrl ? (
          <>
            <input value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") applyUrl(urlDraft); if (e.key === "Escape") setEditingUrl(false); }} autoFocus placeholder="Paste any URL…" style={{ flex: "2 1 240px", fontSize: 12, padding: "5px 8px", border: "1px solid #1d4ed8", borderRadius: 7, outline: "none", fontFamily: "'DM Mono', ui-monospace, monospace", minWidth: 160 }} />
            <button type="button" onClick={() => applyUrl(urlDraft)} style={smBtn("#1d4ed8", "#fff")}>Load</button>
            <button type="button" onClick={() => setEditingUrl(false)} style={smBtn("#fff", "#1a1a18", "#d0d0ca")}>Cancel</button>
          </>
        ) : (
          <button type="button" onClick={() => setEditingUrl(true)} style={smBtn("#fff", "#6b6b65", "#d0d0ca")}>✏ Edit</button>
        )}

        {/* Fetch status */}
        {fetchState.status === "loading" && <span style={{ fontSize: 11, color: "#6b6b65" }}>⏳ Fetching page…</span>}
        {fetchState.status === "ok"      && <span style={{ fontSize: 11, color: "#15803d" }}>✓ Fetched: {fetchState.title.slice(0, 40) || previewUrl}</span>}
        {fetchState.status === "error"   && <span style={{ fontSize: 11, color: "#b91c1c" }}>⚠ {fetchState.errorMsg?.slice(0, 60)} — using mock</span>}

        <div style={{ flex: 1 }} />

        {/* Map All Content */}
        <label style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer", fontSize: 12, color: "#1a1a18", whiteSpace: "nowrap" }}>
          <Checkbox checked={mapAll} onChange={handleMapAll} />
          Map All Content
        </label>
      </div>

      {/* ── 2-col grid ── */}
      <div className="map-grid" style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 16, alignItems: "start" }}>

        {/* ── LEFT: browser chrome + page preview ── */}
        <div style={{ background: "#fff", border: "1px solid #e0e0da", borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>

          {/* Browser chrome bar */}
          <div style={{ background: "#f5f5f3", borderBottom: "1px solid #e0e0da", padding: "8px 12px", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", gap: 5 }}>
              {["#ff5f57","#febc2e","#28c840"].map((c) => <span key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c, display: "inline-block" }} />)}
            </div>
            <div style={{ flex: 1, background: "#fff", border: "1px solid #e0e0da", borderRadius: 6, padding: "4px 10px", fontSize: 11, color: "#6b6b65", fontFamily: "'DM Mono', ui-monospace, monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {previewUrl}
            </div>
            <span style={{ fontSize: 10, fontWeight: 500, background: isSample ? "#f0fdf4" : "#eff4ff", color: isSample ? "#15803d" : "#1d4ed8", border: `1px solid ${isSample ? "#bbf7d0" : "#bfdbfe"}`, padding: "2px 8px", borderRadius: 10, whiteSpace: "nowrap" }}>
              {isSample ? "Sample page" : "Live page"}
            </span>
          </div>

          {/* Page content */}
          <div style={{ maxHeight: 460, overflowY: "auto", padding: "20px 28px", background: "#fff" }}>
            {fetchState.status === "loading" ? (
              <LoadingShimmer />
            ) : fetchState.status === "ok" && fetchState.elements.length > 0 ? (
              <FetchedPreview
                elements={fetchState.elements}
                metaTags={fetchState.metaTags}
                title={fetchState.title}
                mappedIds={mappedIds}
                hovered={hovered}
                setHovered={setHovered}
                onMap={mapElement}
              />
            ) : (
              <MockPreview
                templateKey={activeTemplate}
                elements={mock.elements}
                mappedIds={mappedIds}
                hovered={hovered}
                setHovered={setHovered}
                onMap={mapElement}
              />
            )}
          </div>

          <div style={{ borderTop: "1px solid #e0e0da", padding: "7px 14px", background: "#fafaf8", fontSize: 11, color: "#9f9f97" }}>
            💡 Hover a highlighted element and click to map it. Use <strong>Map All Content</strong> above to capture everything at once.
          </div>
        </div>

        {/* ── RIGHT: Mapped fields + Meta + Help ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          {/* Mapped fields */}
          <div style={{ background: "#fff", border: "1px solid #e0e0da", borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderBottom: "1px solid #e0e0da", background: "#fafaf8" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#1a1a18" }}>Mapped fields</span>
              <span style={{ fontSize: 11, fontWeight: 600, background: "#eff4ff", color: "#1d4ed8", padding: "2px 8px", borderRadius: 10, border: "1px solid #bfdbfe" }}>
                {currentFields.length} field{currentFields.length !== 1 ? "s" : ""}
              </span>
            </div>
            {currentFields.length === 0 ? (
              <div style={{ padding: "22px 14px", fontSize: 12, color: "#9f9f97", textAlign: "center" }}>
                No fields mapped yet.<br />Click an element or use Map All Content.
              </div>
            ) : (
              currentFields.map((f) => (
                <div key={f.id} style={{ padding: "10px 14px", borderBottom: "1px solid #f0f0ee" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 6 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1a18", marginBottom: 1 }}>{f.name}</div>
                      <div style={{ fontSize: 11, color: "#9f9f97", fontFamily: "'DM Mono', ui-monospace, monospace", marginBottom: 5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {f.selector}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <select value={f.fieldType} onChange={(e) => updateFieldType(f.id, e.target.value as FieldType)} style={{ fontSize: 11, padding: "2px 5px", border: "1px solid #d0d0ca", borderRadius: 5, background: "#fff", fontFamily: "inherit", cursor: "pointer" }}>
                          {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <FieldBadge ft={f.fieldType} />
                      </div>
                    </div>
                    <button type="button" onClick={() => removeField(f.id)} aria-label={`Remove ${f.name}`} style={{ background: "none", border: "none", cursor: "pointer", color: "#9f9f97", fontSize: 16, lineHeight: 1, padding: "2px 4px", flexShrink: 0 }}>×</button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Meta fields */}
          <div style={{ background: "#fff", border: "1px solid #e0e0da", borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderBottom: "1px solid #e0e0da", background: "#fafaf8" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#1a1a18" }}>Meta fields</span>
                <span style={{ fontSize: 10, color: "#9f9f97" }}>from: head</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button type="button" onClick={() => setShowAllMeta(!showAllMeta)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11, color: "#6b6b65", fontFamily: "inherit", padding: 0 }}>
                  {showAllMeta ? "Show selected" : "Show all"}
                </button>
                <span style={{ fontSize: 11, fontWeight: 600, background: "#eff4ff", color: "#1d4ed8", padding: "2px 8px", borderRadius: 10, border: "1px solid #bfdbfe" }}>{metaEnabled} selected</span>
              </div>
            </div>
            <div style={{ padding: "10px 14px" }}>
              {visibleMeta.map((m) => (
                <label key={m.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, cursor: "pointer" }}>
                  <Checkbox checked={m.enabled} onChange={() => toggleMeta(m.key)} />
                  <span style={{ fontSize: 12, color: "#1a1a18" }}>{m.label}</span>
                </label>
              ))}
              <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                <input value={customMetaInput} onChange={(e) => setCustomMetaInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomMeta(); } }} placeholder="Custom meta name e.g. twitter:site" style={{ flex: 1, padding: "6px 8px", border: "1px solid #d0d0ca", borderRadius: 6, fontSize: 11, fontFamily: "inherit", color: "#1a1a18", background: "#fff", outline: "none" }} />
                <button type="button" onClick={addCustomMeta} style={smBtn("#fff", "#1a1a18", "#d0d0ca")}>+ Add</button>
              </div>
            </div>
          </div>

          {/* Help */}
          <div style={{ background: "#f7f7f5", border: "1px solid #e0e0da", borderRadius: 10, padding: "12px 14px" }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#4a4a45", marginBottom: 4 }}>How to map fields</div>
            <p style={{ margin: 0, fontSize: 11, color: "#6b6b65", lineHeight: 1.65 }}>
              Click any highlighted element on the page preview to capture it as a field. You can also remove mapped fields using the × button.
            </p>
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <div style={{ marginTop: 24, borderTop: "1px solid #e8e8e4", paddingTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <button type="button" onClick={() => setStep(2)} style={secondaryBtn}>← Back</button>
        <button type="button" onClick={() => window.alert("Screen 4 — Verify — ships next iteration.")} style={primaryBtn}>Continue to Verify →</button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Reusable checkbox
───────────────────────────────────────────── */
function Checkbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div onClick={() => onChange(!checked)} style={{ width: 15, height: 15, borderRadius: 3, flexShrink: 0, background: checked ? "#1d4ed8" : "#fff", border: checked ? "none" : "1.5px solid #c8c8c2", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
      {checked && <span style={{ color: "#fff", fontSize: 9, fontWeight: 700 }}>✓</span>}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Loading shimmer
───────────────────────────────────────────── */
function LoadingShimmer() {
  return (
    <div>
      <style>{`@keyframes shimmer{0%{opacity:.4}50%{opacity:.8}100%{opacity:.4}}`}</style>
      {[80, 55, 40, 100, 70, 90, 60].map((w, i) => (
        <div key={i} style={{ height: i === 2 ? 140 : 14, width: `${w}%`, background: "#e8e8e4", borderRadius: 6, marginBottom: 12, animation: "shimmer 1.4s ease-in-out infinite" }} />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Fetched page preview (real content)
───────────────────────────────────────────── */
function FetchedPreview({ elements, metaTags, title, mappedIds, hovered, setHovered, onMap }: {
  elements: ExtractedElement[]; metaTags: Record<string, string>; title: string;
  mappedIds: Set<string>; hovered: string | null; setHovered: (id: string | null) => void; onMap: (el: ExtractedElement) => void;
}) {
  const hl = (id: string): React.CSSProperties => {
    const mapped = mappedIds.has(id); const isHov = hovered === id;
    if (mapped) return { background: "#fef9c3", outline: "2px solid #ca8a04", borderRadius: 4, padding: "2px 4px" };
    if (isHov)  return { background: "#dbeafe", outline: "2px solid #1d4ed8", borderRadius: 4, padding: "2px 4px", cursor: "pointer" };
    return { outline: "1.5px dashed #93c5fd", borderRadius: 4, padding: "2px 4px", cursor: "pointer", background: "rgba(219,234,254,0.2)" };
  };

  const imgEls = elements.filter((e) => e.fieldType === "Media URL");
  const textEls = elements.filter((e) => e.fieldType !== "Media URL");
  const titleEl = textEls.find((e) => e.id === "page-title");
  const bodyEl  = textEls.find((e) => e.fieldType === "HTML");
  const rest     = elements.filter((e) => e.id !== "page-title" && e.fieldType !== "HTML" && e.fieldType !== "Media URL");

  return (
    <div>
      {/* Page title */}
      {titleEl && (
        <h1 onClick={() => !mappedIds.has(titleEl.id) && onMap(titleEl)}
          onMouseEnter={() => !mappedIds.has(titleEl.id) && setHovered(titleEl.id)}
          onMouseLeave={() => setHovered(null)}
          className="mf-el"
          title={`${titleEl.selector} — click to map`}
          style={{ ...hl(titleEl.id), fontSize: 20, fontWeight: 700, color: "#1a1a18", lineHeight: 1.3, marginBottom: 12 }}>
          {titleEl.content || title}
        </h1>
      )}
      {/* Meta row */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        {rest.map((el) => (
          <span key={el.id}
            onClick={() => !mappedIds.has(el.id) && onMap(el)}
            onMouseEnter={() => !mappedIds.has(el.id) && setHovered(el.id)}
            onMouseLeave={() => setHovered(null)}
            className="mf-el"
            title={`${el.selector} — click to map`}
            style={{ ...hl(el.id), fontSize: 12, color: "#6b6b65" }}>
            {el.label}: <strong>{el.content.slice(0, 60)}</strong>
          </span>
        ))}
      </div>
      {/* Images */}
      {imgEls.map((el) => (
        <div key={el.id}
          onClick={() => !mappedIds.has(el.id) && onMap(el)}
          onMouseEnter={() => !mappedIds.has(el.id) && setHovered(el.id)}
          onMouseLeave={() => setHovered(null)}
          className="mf-el"
          title={`${el.selector} — click to map`}
          style={{ ...hl(el.id), marginBottom: 14, borderRadius: 6, overflow: "hidden", position: "relative" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={el.content} alt={el.label} loading="lazy"
            style={{ width: "100%", maxHeight: 160, objectFit: "cover", display: "block" }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <div style={{ fontSize: 10, color: "#9f9f97", padding: "4px 0" }}>{el.selector} — {el.label}</div>
          {mappedIds.has(el.id) && <div style={{ position: "absolute", top: 6, right: 6, background: "#ca8a04", color: "#fff", fontSize: 10, padding: "2px 6px", borderRadius: 10 }}>✓ Mapped</div>}
        </div>
      ))}
      {/* Body text */}
      {bodyEl && (
        <div onClick={() => !mappedIds.has(bodyEl.id) && onMap(bodyEl)}
          onMouseEnter={() => !mappedIds.has(bodyEl.id) && setHovered(bodyEl.id)}
          onMouseLeave={() => setHovered(null)}
          className="mf-el"
          title={`${bodyEl.selector} — click to map`}
          style={{ ...hl(bodyEl.id), fontSize: 13, color: "#3a3a36", lineHeight: 1.7, marginBottom: 14 }}>
          {bodyEl.content}…
        </div>
      )}
      {/* OG meta preview */}
      {Object.keys(metaTags).length > 0 && (
        <div style={{ fontSize: 11, color: "#9f9f97", marginTop: 10, padding: "8px 10px", background: "#f7f7f5", borderRadius: 6 }}>
          <strong>Meta extracted:</strong> {Object.entries(metaTags).slice(0, 5).map(([k, v]) => `${k}: ${v.slice(0, 40)}`).join(" · ")}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Mock preview (sample / fallback)
───────────────────────────────────────────── */
function MockPreview({ templateKey, elements, mappedIds, hovered, setHovered, onMap }: {
  templateKey: string; elements: ExtractedElement[];
  mappedIds: Set<string>; hovered: string | null; setHovered: (id: string | null) => void; onMap: (el: ExtractedElement) => void;
}) {
  const hl = (id: string): React.CSSProperties => {
    const mapped = mappedIds.has(id); const isHov = hovered === id;
    if (mapped) return { background: "#fef9c3", outline: "2px solid #ca8a04", borderRadius: 4 };
    if (isHov)  return { background: "#dbeafe", outline: "2px solid #1d4ed8", borderRadius: 4, cursor: "pointer" };
    return { outline: "1.5px dashed #93c5fd", borderRadius: 4, cursor: "pointer", background: "rgba(219,234,254,0.2)" };
  };

  const elMap = Object.fromEntries(elements.map((e) => [e.id, e]));
  type HP = { id: string } & React.HTMLAttributes<HTMLElement> & { style: React.CSSProperties };
  const mp = (id: string): HP => ({
    id, className: "mf-el",
    style: hl(id),
    onClick:      () => { if (!mappedIds.has(id) && elMap[id]) onMap(elMap[id]); },
    onMouseEnter: () => { if (!mappedIds.has(id)) setHovered(id); },
    onMouseLeave: () => setHovered(null),
    title: mappedIds.has(id) ? `✓ ${elMap[id]?.label} — mapped` : `Click to map "${elMap[id]?.label}" (${elMap[id]?.selector})`,
  });

  if (templateKey === "news")      return <NewsMock      mp={mp as (id:string)=>React.HTMLAttributes<HTMLElement>&{style:React.CSSProperties}} mappedIds={mappedIds} />;
  if (templateKey === "resources") return <ResourcesMock mp={mp as (id:string)=>React.HTMLAttributes<HTMLElement>&{style:React.CSSProperties}} mappedIds={mappedIds} />;
  return <BlogMock mp={mp as (id:string)=>React.HTMLAttributes<HTMLElement>&{style:React.CSSProperties}} mappedIds={mappedIds} />;
}

type MP = (id: string) => React.HTMLAttributes<HTMLElement> & { style: React.CSSProperties };

function BlogMock({ mp, mappedIds }: { mp: MP; mappedIds: Set<string> }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#9f9f97", marginBottom: 10 }}>Home / Blog / Testing</div>
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {["Sitecore","QA Testing"].map((t) => <span key={t} style={{ fontSize: 11, background: "#eff4ff", color: "#1d4ed8", padding: "2px 8px", borderRadius: 10, border: "1px solid #bfdbfe" }}>{t}</span>)}
      </div>
      <h1 {...mp("page-title") as React.HTMLAttributes<HTMLHeadingElement>} style={{ ...mp("page-title").style, fontSize: 22, fontWeight: 700, color: "#1a1a18", lineHeight: 1.3, marginBottom: 10 }}>
        How to QA test a Sitecore migration in 5 steps
      </h1>
      <div {...mp("author-meta") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("author-meta").style, display: "flex", alignItems: "center", gap: 8, marginBottom: 14, fontSize: 12, color: "#6b6b65" }}>
        <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#e0e7ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600, color: "#4f46e5", flexShrink: 0 }}>JS</div>
        Jane Smith · 17 January 2025 · 8 min read
      </div>
      <div {...mp("hero-image") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("hero-image").style, width: "100%", height: 150, display: "flex", alignItems: "center", justifyContent: "center", background: mappedIds.has("hero-image") ? "#fef9c3" : "#dbeafe", marginBottom: 14, borderRadius: 6, fontSize: 12, color: mappedIds.has("hero-image") ? "#92400e" : "#1d4ed8", fontWeight: 500 }}>
        {mappedIds.has("hero-image") ? "✓ Hero Image — mapped" : "[ Hero Image — click to map ]"}
      </div>
      <div {...mp("article-body") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("article-body").style, fontSize: 13, color: "#3a3a36", lineHeight: 1.7, marginBottom: 14, padding: "4px 2px" }}>
        When migrating a CMS platform, QA teams face a unique challenge: verifying that hundreds of pages have transitioned correctly without losing content, breaking layouts, or corrupting metadata.
      </div>
      <p style={{ fontSize: 13, color: "#3a3a36", lineHeight: 1.7, marginBottom: 14 }}>
        <strong>Step 5: Verify content parity</strong> — Begin by comparing page counts between source and destination environments. Use the Sitecore Content Editor to export a full item list.
      </p>
      <div {...mp("cta-button") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("cta-button").style, display: "inline-block", padding: "9px 18px", background: mappedIds.has("cta-button") ? "#ca8a04" : "#1d4ed8", color: "#fff", borderRadius: 7, fontSize: 13, fontWeight: 500 }}>
        Download the full checklist →
      </div>
    </div>
  );
}

function NewsMock({ mp, mappedIds }: { mp: MP; mappedIds: Set<string> }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#9f9f97", marginBottom: 10 }}>Home / News / Product News</div>
      <span {...mp("category-tag") as React.HTMLAttributes<HTMLSpanElement>} style={{ ...mp("category-tag").style, fontSize: 11, background: "#eff4ff", color: "#1d4ed8", padding: "2px 8px", borderRadius: 10, border: "1px solid #bfdbfe", display: "inline-block", marginBottom: 10 }}>Product News</span>
      <h1 {...mp("news-title") as React.HTMLAttributes<HTMLHeadingElement>} style={{ ...mp("news-title").style, fontSize: 20, fontWeight: 700, color: "#1a1a18", lineHeight: 1.3, marginBottom: 10 }}>Sitecore launches cloud-native CMS for enterprise</h1>
      <div {...mp("pub-date") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("pub-date").style, fontSize: 12, color: "#6b6b65", marginBottom: 14 }}>15 March 2025 · 3 min read</div>
      <div {...mp("hero-image") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("hero-image").style, width: "100%", height: 130, display: "flex", alignItems: "center", justifyContent: "center", background: mappedIds.has("hero-image") ? "#fef9c3" : "#dbeafe", marginBottom: 14, borderRadius: 6, fontSize: 12, color: mappedIds.has("hero-image") ? "#92400e" : "#1d4ed8", fontWeight: 500 }}>
        {mappedIds.has("hero-image") ? "✓ Hero Image — mapped" : "[ Hero Image — click to map ]"}
      </div>
      <div {...mp("article-body") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("article-body").style, fontSize: 13, color: "#3a3a36", lineHeight: 1.7, padding: "4px 2px" }}>
        Sitecore announced the general availability of its cloud-native platform today, offering enterprise customers a fully managed SaaS solution with improved scalability, security, and time-to-value.
      </div>
    </div>
  );
}

function ResourcesMock({ mp, mappedIds }: { mp: MP; mappedIds: Set<string> }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#9f9f97", marginBottom: 12 }}>Home / Resources / Guides</div>
      <div style={{ display: "flex", gap: 16, marginBottom: 16, alignItems: "flex-start" }}>
        <div {...mp("resource-img") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("resource-img").style, width: 88, height: 108, background: mappedIds.has("resource-img") ? "#fef9c3" : "#dbeafe", borderRadius: 6, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: mappedIds.has("resource-img") ? "#92400e" : "#1d4ed8", textAlign: "center" }}>
          {mappedIds.has("resource-img") ? "✓ Mapped" : "[ Thumb ]"}
        </div>
        <div style={{ flex: 1 }}>
          <span {...mp("file-type") as React.HTMLAttributes<HTMLSpanElement>} style={{ ...mp("file-type").style, fontSize: 11, background: "#f0fdf4", color: "#15803d", padding: "2px 8px", borderRadius: 10, border: "1px solid #bbf7d0", display: "inline-block", marginBottom: 8 }}>PDF</span>
          <h1 {...mp("resource-title") as React.HTMLAttributes<HTMLHeadingElement>} style={{ ...mp("resource-title").style, fontSize: 18, fontWeight: 700, color: "#1a1a18", marginBottom: 8 }}>QA Checklist for CMS Migration</h1>
          <p {...mp("description") as React.HTMLAttributes<HTMLParagraphElement>} style={{ ...mp("description").style, fontSize: 13, color: "#3a3a36", lineHeight: 1.6, margin: 0 }}>A comprehensive checklist to validate your CMS migration quality.</p>
        </div>
      </div>
      <div {...mp("download-url") as React.HTMLAttributes<HTMLDivElement>} style={{ ...mp("download-url").style, display: "inline-block", padding: "9px 18px", background: mappedIds.has("download-url") ? "#ca8a04" : "#1d4ed8", color: "#fff", borderRadius: 7, fontSize: 13, fontWeight: 500 }}>↓ Download PDF</div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Shared styles
───────────────────────────────────────────── */
const smBtn = (bg: string, color: string, border?: string): React.CSSProperties => ({
  padding: "5px 10px", background: bg, color, border: `1px solid ${border ?? bg}`,
  borderRadius: 7, fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
});
const primaryBtn:   React.CSSProperties = { padding: "9px 18px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" };
const secondaryBtn: React.CSSProperties = { padding: "9px 18px", background: "#fff", color: "#1a1a18", border: "1px solid #d0d0ca", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" };
