---
name: update-cn-events
description: >-
  Update FFXIV CN server patch version, patch notes, and active events in
  src/data/cnEvents.json from HuijiWiki homepage, then validate, build, commit,
  and push to GitHub. Use when the user invokes /update-cn-events or asks to
  update or sync CN version and activity cards.
---

# Update CN Patch & Events Workflow

Update [cnEvents.json](../../../src/data/cnEvents.json) from the live HuijiWiki homepage and publish the updated site to GitHub.

## Steps

1. **Fetch live CN patch and events via the `browser` subagent**
   - Delegate to the `browser` subagent (`Model: "flash"`) to open `https://ff14.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5`.
   - Note: `ff14.huijiwiki.com` is protected by Cloudflare challenge for raw HTTP clients; always inspect it through the `browser` subagent and never scrape around or bypass anti-bot checks. If a verification prompt appears, pause and ask the user to complete it in the browser pane, then resume.
   - Extract:
     - **Current CN patch**: version number, major patch title, official `ff.web.sdo.com` patch notes URL, and 3–5 concise categories of patch highlights (3–4 short bullet items each).
     - **Next CN patch** (if announced): version number, title, milestone/release dates, and reference URL.
     - **Active & upcoming CN events**: exact title, event type/badge, start and end timestamps in CST (`+08:00`), brief condition/reward details, and official or wiki URL.

2. **Update `src/data/cnEvents.json`**
   - Set `updatedAt` to the current CST ISO-8601 timestamp (`YYYY-MM-DDTHH:mm:ss+08:00`).
   - Update `patch` (`version`, `title`, `notesUrl`, `notes`).
   - Update `activities`:
     - Keep the Golden Trial slot intact so live data continues to load from `src/data/goldTrial.js`:
       ```json
       {
         "id": "gold-trial",
         "type": "gold-trial",
         "accent": "#FFAB76",
         "badge": "运营活动",
         "url": "https://actff1.web.sdo.com/20241130_GoldTrial/#/index"
       }
       ```
     - For timed events, set `startAt` and `endAt` in CST (`+08:00`); `useCnEvents` automatically switches `距开始` -> `距结束` and hides expired cards.
     - For open-ended events lasting until the next major maintenance, omit `endAt`.
     - For the next-patch card, use `countdowns` with `"daysOnly": true` and `"autoHide": false`.
     - Remove already-expired events from the JSON file.
     - Keep `dates` entries in `"标签：内容"` format (label ≤ 6 characters) and use distinct `#RRGGBB` `accent` colors.

3. **Validate, sync, build, commit, and push**
   - Run the publish script from the repository root:
     ```bash
     npm run publish:events
     ```
   - This automatically runs `scripts/validate-cn-events.mjs`, rebases onto `origin/main`, refreshes `src/data/goldTrial.js`, builds `dist/`, commits changes with a concise English message (no contributor trailers), and pushes to `origin/main`.
   - Use `npm run publish:events -- --dry-run` if the user only wants to preview without committing/pushing.

4. **Report summary**
   - Briefly list the current patch version, added/updated/removed events, and the pushed commit hash.
