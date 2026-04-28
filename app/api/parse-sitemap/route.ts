import { NextResponse } from "next/server";
import { buildSampleHarvestUrls, isSampleSitemapInput } from "@/lib/sample-sitemap";
import { countPatterns, parseSitemapFromUrl } from "@/lib/sitemap-parser";
import type { ParseSitemapError, ParseSitemapResponse } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<NextResponse<ParseSitemapResponse | ParseSitemapError>> {
  let body: { url?: string; mode?: "sample" };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const raw = (body.url ?? "").trim();
  if (!raw && body.mode !== "sample") {
    return NextResponse.json({ ok: false, error: "Missing url" }, { status: 400 });
  }

  try {
    if (body.mode === "sample" || isSampleSitemapInput(raw)) {
      const urls = buildSampleHarvestUrls();
      const payload: ParseSitemapResponse = {
        ok: true,
        sourceLabel: "example-cms.com/sitemap.xml",
        urls,
        stats: {
          totalPages: urls.length,
          patternCount: countPatterns(urls),
          sitemapDepth: 2,
        },
        warnings: [],
      };
      return NextResponse.json(payload);
    }

    let target = raw;
    if (!/^https?:\/\//i.test(target)) {
      target = `https://${target}`;
    }
    new URL(target);

    const parsed = await parseSitemapFromUrl(target);
    const urls = parsed.urls;
    const host = (() => {
      try {
        return new URL(target).host;
      } catch {
        return target;
      }
    })();

    const payload: ParseSitemapResponse = {
      ok: true,
      sourceLabel: `${host}/sitemap.xml`,
      urls,
      stats: {
        totalPages: urls.length,
        patternCount: countPatterns(urls),
        sitemapDepth: Math.max(1, parsed.maxDepthReached),
      },
      warnings: parsed.warnings,
    };
    return NextResponse.json(payload);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Parse failed";
    return NextResponse.json(
      { ok: false, error: message, code: "PARSE_FAILED" },
      { status: 422 }
    );
  }
}
