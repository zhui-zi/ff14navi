# AGENTS.md

Shared instructions for Antigravity and Codex working in `ff14navi` (`https://ff14.cafe`).

## Project Overview

`ff14navi` (**背水咖啡厅 / The Last Stand**) is a static React 18 + Vite 5 + Tailwind CSS 3 web application deployed on **Cloudflare Pages** (with Pages Functions under `functions/`).

Routes (client-side History API SPA routing; Cloudflare Pages falls back to `index.html`):
- `/` — FFXIV CN navigation hub (quick search, dashboard, patch/event cards, frontline schedule, daily fortune, customizable link grid).
- `/plugins` — **Dalamud Third-Party Plugin Showcase** (`src/components/PluginsPage.jsx`, lazy-loaded). Aggregates multiple third-party Dalamud repository JSON feeds, hides outdated-API plugins by default (based on `stats.currentApiLevel`, the dominant API level across unique plugins, with an opt-in filter/toggle to view outdated entries), and supports full-text search, category/repository/API filtering, sorting, Chinese/original language toggle, plugin detail modal, and one-click repository URL copying.

## Key Directories & Files

- `src/App.jsx` — Root layout, directional foreground-only SPA route transitions (`/` vs `/plugins` over stationary `.ambient-stage` backdrop + `content-visibility: hidden` view caching with `inert`; keep global view shortcuts like `/` gated by `active`), shared Obsidian Liquid Glass theme/palette/background state, and third-party plugin/tool visibility gating (`useThirdPartyVisibility`).
- `src/index.css` — Obsidian Liquid Glass design system (dark default + light mode + `palette-gold` / `palette-crystal`), native `<dialog>` top-layer animations, accessible `<input type="checkbox" switch>` styling, card containment, copy button status styling.
- `src/components/`
  - `Header.jsx` — Sticky glass header with brand, conditional `导航` / `插件库` route switcher (shown when third-party visibility is enabled), live ET clock, unified `设置` preferences modal trigger, and feedback menu.
  - `AppearanceModal.jsx` — Unified preferences `<dialog>` consolidating light/dark/system mode, accent palette (`purple` / `gold` / `crystal`), third-party plugin/tool visibility switch, and background/wallpaper configuration.
  - `ThirdPartyPromptModal.jsx` — First-visit `<dialog>` prompting the user to keep third-party plugins/tools hidden (default) or enable them.
  - `PluginsGate.jsx` — Gate view displayed on `/plugins` when third-party visibility is disabled, allowing one-click enablement or returning to `/`.
  - `PluginsPage.jsx`, `PluginDetailModal.jsx`, `RepoSourcesModal.jsx`, `GlassFilterMenu.jsx`, `CopyButton.jsx` — Dalamud plugin catalog UI.
- `src/hooks/`
  - `useThirdPartyVisibility.js` — Persists `ff14navi-show-third-party` in `localStorage` (default hidden, tracks first-visit decision, syncs across tabs).
- `src/data/`
  - `links.js` — Homepage navigation categories and links (`thirdParty: true` flags third-party plugin/ACT/Dalamud/Mod links filtered by `getVisibleCategories`).
  - `cnEvents.json` — CN patch notes and active events (validated by `scripts/validate-cn-events.mjs`).
  - `goldTrial.js` — Golden Trial schedule (updated by `.github/workflows/update-gold-trial.yml`).
  - `dalamudRepos.json` — Configurable list of Dalamud third-party repository JSON URLs.
  - `dalamudAiCache.json` — Incremental content-hash cache for AI Chinese translations and category classifications.
- `public/data/dalamud-plugins.json` — Generated static plugin catalog fetched at runtime by `/plugins`.
- `scripts/`
  - `update-dalamud-plugins.mjs` — Fetches all enabled repos from `src/data/dalamudRepos.json`, deduplicates per `(repoId, internalName)`, resolves `lastUpdate` (`LastUpdate` / `LastUpdated`, cached prior timestamp when version/API is unchanged, GitHub commit API/Atom or HTTP `HEAD` `Last-Modified` probe on download URLs, and version-change detection fallback), runs incremental OpenAI-compatible AI translation/classification (with heuristic fallback when `OPENAI_API_KEY` is unset), and writes `src/data/dalamudAiCache.json` + `public/data/dalamud-plugins.json`.
  - `validate-dalamud-plugins.mjs` — Validates `src/data/dalamudRepos.json` and `public/data/dalamud-plugins.json`.
  - `update-gold-trial.mjs`, `validate-cn-events.mjs`, `publish-cn-events.mjs`, `check-links.mjs`.
- `.github/workflows/`
  - `update-dalamud-plugins.yml` — Scheduled every 6 hours + manual `workflow_dispatch` (optional `force_ai`). Uses `OPENAI_API_KEY` secret, `OPENAI_BASE_URL` / `OPENAI_MODEL` vars or secrets, and `GITHUB_TOKEN` for GitHub commit timestamp lookups.
  - `update-gold-trial.yml` — Daily Golden Trial sync.
- `functions/` — Cloudflare Pages Functions (`bing-wallpaper.js`, `rss.js`).

## Common Commands

```bash
npm install
npm run dev                  # Local dev server
npm run build                # Runs validate:events, validate:plugins, and vite build
npm run preview              # Preview production dist/
npm run update:plugins       # Sync Dalamud repos + incremental AI translate/classify
npm run update:plugins -- --force-ai   # Re-run AI on all plugins
npm run update:plugins -- --no-ai      # Sync repos without calling AI API
npm run validate:plugins     # Validate dalamudRepos.json & public/data/dalamud-plugins.json
npm run validate:events      # Validate src/data/cnEvents.json
npm run update:gold-trial    # Refresh src/data/goldTrial.js
```

## AI Translation & Classification Configuration

`scripts/update-dalamud-plugins.mjs` defaults to DeepSeek (`https://api.deepseek.com/v1`, `deepseek-chat`) and supports any OpenAI-compatible Chat Completions endpoint via environment variables (also reads `.env.local` / `.env` locally; never commit `.env*`):
- `DEEPSEEK_API_KEY` or `OPENAI_API_KEY` — API key (if omitted, falls back to cached translations + heuristic categorization).
- `OPENAI_BASE_URL` — Default `https://api.deepseek.com/v1`.
- `OPENAI_MODEL` — Default `deepseek-chat`.
- `AI_BATCH_SIZE` — Plugins per API request (default `10`, max `20`).

## Conventions & Constraints

- Preserve the **Obsidian Liquid Glass** token system in `src/index.css`; support dark mode, light mode, and all 3 palettes (`purple`, `gold`, `crystal`).
- Use native `<dialog closedby="any">` with `src/utils/dialog.js` helpers (`attachDialogFallbacks`, `closeDialogAnimated`) for modals.
- Use `src/components/CopyButton.jsx` (Invoker Commands `command="--copy"` + `CommandEvent` fallback) for copyable values.
- `dist/` is committed by GitHub Actions workflows in this repo; keep `npm run build` green before pushing.
- Never include `Co-authored-by` trailers in commits; write commit messages, code comments, and docs in concise English.
