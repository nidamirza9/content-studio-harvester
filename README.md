# Content Studio — Harvester (Next.js)

Working implementation of **Screen 1 — Load sitemap** and **Screen 2 — Filter pages**, aligned with the internal product spec and UI mockups.

## Run locally

```bash
cd content-studio-harvester
npm install
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** (or [http://127.0.0.1:3000](http://127.0.0.1:3000)).

### If you see a runtime / red error overlay

1. **Stop** any old dev server (terminal → **Ctrl+C**).
2. **Delete the build cache** (PowerShell, inside `content-studio-harvester`):

   ```powershell
   Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
   ```

3. Start again: `npm run dev` and reload **http://localhost:3000**.
4. **Port in use:** run `npx next dev -p 3001` and open **http://localhost:3001**.
5. Projects under **OneDrive** can hit file-lock issues; if errors persist, copy the folder to e.g. `C:\dev\content-studio-harvester` and run from there.

The app uses **`next.config.mjs`** (plain JavaScript) so Next does not need to transpile `next.config.ts` — that avoids a common Windows / OneDrive startup failure.

## What works

| Screen | Behaviour |
|--------|-----------|
| **1 · Load sitemap** | Parse any public `sitemap.xml` / sitemap index (server-side, recursive). **Sample data** loads the demo dataset (`example-cms.com`, **142 URLs**, **6 patterns**, depth **2**) without calling Claude. Single-page **Add** merges a URL into the list. Preview tree groups URLs by **inferred template** (Blog, News, Property, Landing, Resources, About, Utility, or `Detail (segment)`), skipping leading **locale** segments (`/en/`, `/fr-ca/`, etc.). |
| **2 · Filter pages** | **AI assist** toggle: off shows the yellow banner; suggestions are disabled until turned on. **URL pattern filters** (e.g. `blog`) restrict which **detail** pages are selected; listing and utility URLs stay non-selectable. **Select all / Deselect all** applies to the current filter scope. Live count of **child pages selected**. |

## API

- `POST /api/parse-sitemap` — body `{ "url": "https://…" }` or `{ "url": "…", "mode": "sample" }` for the built-in demo payload.

## Not built yet

Screens **3 — Map fields**, **4 — Verify**, **5 — Harvest** (Claude, iframe picker, exports, ZIP) are stubbed — **Map Fields** shows a short alert explaining the next milestone.

## Stack

Next.js 15 (App Router), TypeScript, Tailwind CSS, Cheerio (XML sitemap parsing on the server).
