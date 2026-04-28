/**
 * POST /api/fetch-page
 * Server-side fetches a URL, parses it with Cheerio, and returns
 * structured elements with CSS selectors for the mapping UI.
 */

import { NextRequest, NextResponse } from "next/server";
import { load } from "cheerio";
import * as fs from "fs";
import * as path from "path";

// #region agent log
function dbLog(data: Record<string, unknown>) {
  try {
    const logPath = path.join(process.cwd(), "..", "debug-81ead6.log");
    fs.appendFileSync(logPath, JSON.stringify({ sessionId: "81ead6", timestamp: Date.now(), ...data }) + "\n");
  } catch { /* ignore */ }
}
// #endregion

export type ExtractedFieldType = "Text" | "Media URL" | "HTML" | "Date" | "URL";

export interface ExtractedElement {
  id:            string;
  label:         string;
  componentName: string;
  selector:      string;   // CSS className / id selector
  fieldType:     ExtractedFieldType;
  content:       string;   // actual extracted content / preview
}

export interface FetchPageSuccess {
  ok:       true;
  url:      string;
  title:    string;
  elements: ExtractedElement[];
  metaTags: Record<string, string>;
}

export interface FetchPageError {
  ok:    false;
  error: string;
}

/** Build the best CSS selector for a Cheerio element */
function bestSelector(el: unknown, tag: string): string {
  const attribs = (el as { attribs?: Record<string, string> })?.attribs ?? {};
  const id  = attribs.id;
  const cls = attribs.class;
  if (id)  return `#${id}`;
  if (cls) {
    const first = cls.trim().split(/\s+/)[0];
    return first ? `${tag}.${first}` : tag;
  }
  return tag;
}

export async function POST(req: NextRequest) {
  let url: string;
  try {
    ({ url } = await req.json());
    if (!url || typeof url !== "string") throw new Error("url is required");
    new URL(url); // validate
  } catch {
    return NextResponse.json<FetchPageError>({ ok: false, error: "Invalid URL" }, { status: 400 });
  }

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 ContentStudio-Harvester/1.0",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(12_000),
      redirect: "follow",
    });

    if (!res.ok) {
      return NextResponse.json<FetchPageError>({ ok: false, error: `HTTP ${res.status} ${res.statusText}` });
    }

    const html = await res.text();
    const $    = load(html);

    const elements: ExtractedElement[] = [];
    let idx = 0;

    /* ── Page title (h1) ── */
    const h1El = $("h1").first();
    if (h1El.length) {
      elements.push({
        id: "page-title", label: "Page Title", componentName: "PageTitle",
        selector: bestSelector(h1El.get(0)!, "h1"),
        fieldType: "Text",
        content: h1El.text().trim().slice(0, 200),
      });
    }

    /* ── Sub-headings (h2) — up to 2 ── */
    $("h2").slice(0, 2).each((i, el) => {
      elements.push({
        id: `heading-${i}`, label: `Section Heading ${i + 1}`, componentName: `SectionHeading`,
        selector: bestSelector(el, "h2"),
        fieldType: "Text",
        content: $(el).text().trim().slice(0, 200),
      });
    });

    /* ── Author ── */
    const authorSel = [".author","[class*='author']","[itemprop='author']",".byline"].join(",");
    const authorEl  = $(authorSel).first();
    if (authorEl.length) {
      elements.push({
        id: "author", label: "Author", componentName: "AuthorMeta",
        selector: bestSelector(authorEl.get(0)!, authorEl.prop("tagName")?.toLowerCase() ?? "span"),
        fieldType: "Text",
        content: authorEl.text().trim().slice(0, 100),
      });
    }

    /* ── Published date ── */
    const dateSel = ["time","[class*='date']","[class*='published']","[itemprop='datePublished']"].join(",");
    const dateEl  = $(dateSel).first();
    if (dateEl.length) {
      const val = dateEl.attr("datetime") ?? dateEl.text().trim();
      elements.push({
        id: "pub-date", label: "Published Date", componentName: "PublishedDate",
        selector: bestSelector(dateEl.get(0)!, dateEl.prop("tagName")?.toLowerCase() ?? "time"),
        fieldType: "Date",
        content: val.slice(0, 100),
      });
    }

    /* ── Main body ── */
    const bodySel = ["article","[class*='content']","[class*='body']","main","[role='main']"].join(",");
    const bodyEl  = $(bodySel).not("header, footer, nav").first();
    if (bodyEl.length) {
      elements.push({
        id: "body-content", label: "Article Body", componentName: "ArticleBody",
        selector: bestSelector(bodyEl.get(0)!, bodyEl.prop("tagName")?.toLowerCase() ?? "article"),
        fieldType: "HTML",
        content: bodyEl.text().trim().replace(/\s+/g, " ").slice(0, 300),
      });
    }

    /* ── Images ── */
    idx = 0;
    $("img[src]").each((i, el) => {
      if (idx >= 3) return false;
      const src = $(el).attr("src") ?? "";
      const alt = $(el).attr("alt") ?? `Image ${i + 1}`;
      if (src.includes("data:") || src.length < 4) return;
      elements.push({
        id: `image-${idx}`,
        label: idx === 0 ? "Hero Image" : `Image — ${alt.slice(0, 30)}`,
        componentName: idx === 0 ? "HeroImage" : "ContentImage",
        selector: bestSelector(el, "img"),
        fieldType: "Media URL",
        content: src.startsWith("http") ? src : new URL(src, url).href,
      });
      idx++;
    });

    /* ── CTA / buttons ── */
    const ctaSel = ["a.btn","a[class*='cta']","a[class*='button']",".download-btn","button[type='submit']"].join(",");
    const ctaEl  = $(ctaSel).first();
    if (ctaEl.length) {
      elements.push({
        id: "cta", label: "CTA Button", componentName: "CTAButton",
        selector: bestSelector(ctaEl.get(0)!, ctaEl.prop("tagName")?.toLowerCase() ?? "a"),
        fieldType: "Text",
        content: ctaEl.text().trim().slice(0, 100),
      });
    }

    /* ── Meta tags ── */
    const metaTags: Record<string, string> = {};
    $("meta").each((_, el) => {
      const name    = $(el).attr("name") ?? $(el).attr("property") ?? "";
      const content = $(el).attr("content") ?? "";
      if (name && content) metaTags[name] = content.slice(0, 300);
    });

    const pageTitle = $("title").first().text().trim() || h1El.text().trim() || url;

    // #region agent log
    dbLog({ hypothesisId: "H-B/H-C", location: "fetch-page/route.ts:extract", message: "Extraction result", data: { url, elementsCount: elements.length, elementIds: elements.map(e => e.id), hasH1: h1El.length > 0, metaCount: Object.keys(metaTags).length, htmlLength: html.length, pageTitle } });
    // #endregion

    return NextResponse.json<FetchPageSuccess>({
      ok: true, url, title: pageTitle, elements, metaTags,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Fetch failed";
    // #region agent log
    dbLog({ hypothesisId: "H-B", location: "fetch-page/route.ts:catch", message: "Fetch threw error", data: { url, error: msg } });
    // #endregion
    return NextResponse.json<FetchPageError>({ ok: false, error: msg });
  }
}
