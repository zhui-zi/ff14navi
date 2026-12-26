# ff14navi — 背水咖啡厅 (The Last Stand)

FFXIV CN tool navigation hub and Dalamud third-party plugin showcase hosted at [ff14.cafe](https://ff14.cafe), built with React 18, Vite 5, Tailwind CSS 3, and Cloudflare Pages.

## Features

- **FFXIV Navigation Hub (`/`)**: Quick multi-engine search, CN patch & activity dashboard, Frontline rotation schedule, Eorzea Time HUD, Daily Fortune, and customizable link grid with Obsidian Liquid Glass themes (Dark/Light, 3 accent palettes, custom wallpapers).
- **Optional Third-Party Plugin & Tool Visibility**: Hidden by default; first-visit visitors are prompted to choose whether to show third-party plugin/tool links (Dalamud/XIVLauncher, ACT, Mod sites) and the `/plugins` navigation entry, with a persistent toggle available anytime in the header **设置** dialog.
- **Dalamud Third-Party Plugin Showcase (`/plugins`)**:
  - Aggregates multiple third-party Dalamud repository JSON feeds configured in `src/data/dalamudRepos.json`.
  - Full-text search (name, internal name, author, Chinese/English descriptions, tags, repository), category tabs, repository & Dalamud API level filters (outdated-API plugins hidden by default, with one-click opt-in), sorting, and Chinese/original language toggle.
  - Plugin detail modal with one-click copy for third-party repository subscription URLs and `InternalName`.
  - Automated scheduled sync via GitHub Actions (`.github/workflows/update-dalamud-plugins.yml`) with content-hash incremental AI Chinese translation and classification via any OpenAI-compatible API.

## Development

```bash
npm install
npm run dev
```

Build and validate:

```bash
npm run build
```

## Updating Dalamud Plugins

Edit `src/data/dalamudRepos.json` to add, remove, or toggle third-party repository JSON URLs, then run:

```bash
# Sync repositories (uses cached AI translations + heuristic categorization if no API key is set)
npm run update:plugins

# Sync with DeepSeek (default) or any OpenAI-compatible API
DEEPSEEK_API_KEY="sk-..." npm run update:plugins
```

For automated GitHub Actions updates (`.github/workflows/update-dalamud-plugins.yml`), configure:
- Repository Secret: `DEEPSEEK_API_KEY` (or `OPENAI_API_KEY`)
- Optional Repository Variables (or Secrets): `OPENAI_BASE_URL` (default `https://api.deepseek.com/v1`), `OPENAI_MODEL` (default `deepseek-chat`)

## License

MIT
