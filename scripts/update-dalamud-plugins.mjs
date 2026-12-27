import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const REPOS_FILE = resolve('src/data/dalamudRepos.json')
const CACHE_FILE = resolve('src/data/dalamudAiCache.json')
const OUTPUT_FILE = resolve('public/data/dalamud-plugins.json')

const FETCH_TIMEOUT_MS = 15000
const PROBE_TIMEOUT_MS = 8000
const PROBE_CONCURRENCY = 8
const USER_AGENT = 'Mozilla/5.0 (compatible; ff14navi-plugin-sync/1.0; +https://ff14.cafe/plugins)'

export const PLUGIN_CATEGORIES = [
  { id: 'combat',     label: '战斗副本', emoji: '⚔' },
  { id: 'crafting',   label: '生产采集', emoji: '🔨' },
  { id: 'automation', label: '效率自动', emoji: '⚡' },
  { id: 'glamour',    label: '幻化外观', emoji: '✨' },
  { id: 'ui',         label: '界面增强', emoji: '🎛' },
  { id: 'social',     label: '社交探索', emoji: '🧭' },
  { id: 'utility',    label: '实用工具', emoji: '🛠' },
  { id: 'other',      label: '其他插件', emoji: '📦' },
]

const VALID_CATEGORY_IDS = new Set(PLUGIN_CATEGORIES.map(c => c.id))

function parseBool(value) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') return ['true', '1', 'yes'].includes(value.trim().toLowerCase())
  return false
}

function parseIntOrNull(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number.parseInt(String(value), 10)
  return Number.isFinite(n) ? n : null
}

function parseTimestamp(value) {
  if (value === null || value === undefined || value === '' || value === 0 || value === '0') {
    return null
  }
  const num = Number(value)
  if (Number.isFinite(num) && num > 0) {
    // Handle Unix seconds vs milliseconds
    const ms = num > 1e12 ? num : num * 1000
    const d = new Date(ms)
    if (!Number.isNaN(d.getTime()) && d.getUTCFullYear() >= 2018 && d.getUTCFullYear() <= 2100) {
      return Math.floor(ms / 1000)
    }
    return null
  }
  const parsed = Date.parse(String(value))
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed)
    if (d.getUTCFullYear() >= 2018 && d.getUTCFullYear() <= 2100) {
      return Math.floor(parsed / 1000)
    }
  }
  return null
}

function cleanText(value) {
  if (typeof value !== 'string') return ''
  return value.replace(/\r\n/g, '\n').trim()
}

function cleanUrl(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString()
    }
  } catch {}
  return ''
}

function cleanTags(tags, categoryTags, repoName) {
  const combined = [
    ...(Array.isArray(tags) ? tags : []),
    ...(Array.isArray(categoryTags) ? categoryTags : []),
  ]
  const seen = new Set()
  const repoLower = repoName.toLowerCase()
  const out = []
  for (const raw of combined) {
    if (typeof raw !== 'string') continue
    const t = raw.trim()
    if (!t || t.length > 32) continue
    const key = t.toLowerCase()
    if (key === repoLower || seen.has(key)) continue
    seen.add(key)
    out.push(t)
    if (out.length >= 8) break
  }
  return out
}

export function isMostlyChinese(text) {
  const s = cleanText(text)
  if (!s) return true
  const cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length
  const latin = (s.match(/[A-Za-z]/g) || []).length
  if (cjk === 0) return false
  if (latin === 0) return true
  return cjk >= 4 && cjk / (cjk + latin) >= 0.28
}

function computeContentHash(plugin) {
  const payload = JSON.stringify({
    name: plugin.name,
    punchline: plugin.punchline,
    description: plugin.description,
    tags: plugin.tags,
  })
  return createHash('sha256').update(payload).digest('hex').slice(0, 16)
}

function heuristicClassify(plugin) {
  const text = [
    plugin.name,
    plugin.internalName,
    plugin.punchline,
    plugin.description,
    ...plugin.tags,
  ]
    .join(' ')
    .toLowerCase()

  const rules = [
    [
      'combat',
      [
        /\b(bossmod|boss mod|splatoon|rotation|wrath combo|combat|raid|duty|dps|aggro|cooldown|enmity|mitigation|mechanic|mechanicsim|nyadraw|nya damage|trigger|timeline|pvp|noclippy|fuckanimationlock|animation lock|reaction|avarice|orbwalker|fractionality|actiontimeline|dsr toolbox|parse|fflogs|act|damage|heal|tank|aoe|dodge|hitbox|maskedcarnivale)\b/i,
        /(战斗|副本|循环|机制|技能|减伤|仇恨|输出|团本|高难|伤害预测|绘图|无动画僵直|魔光键影)/,
      ],
    ],
    [
      'crafting',
      [
        /\b(artisan|autohook|gatherbuddy|visland|v\(ery\) island|marketbuddy|prioritizer|craft|crafting|gather|gathering|fish|fishing|universalis|market|marketboard|price|recipe|collectable|island|sanctuary|submersible|submarine|voyage|workshop|desynth|materia|spearfishing|diadem|custom delivery|satisfier)\b/i,
        /(生产|制作|采集|钓鱼|捕鱼|板子|市场|配方|工坊|无人岛|潜水艇|精炼|魔晶石|老主顾)/,
      ],
    ],
    [
      'glamour',
      [
        /\b(penumbra|glamour|glamourer|customize\+|mare|heliosphere|brio|ktisis|moodles|simple heels|dynamicbridge|stylist|battlevest|outfit|clothes|dye|gpose|appearance|portrait|emote|character|anamnesis|cosmetic|mod loader|textools)\b/i,
        /(幻化|外观|模组|染色|摄影|拍照|捏脸|姿势|服饰)/,
      ],
    ],
    [
      'automation',
      [
        /\b(autoretainer|retainer|yesalready|yes already|pandora|lifestream|textadvance|skipcutscene|saucy|questionable|vnavmesh|navmesh|pathfind|selectstring|antiafkkick|zodiacbuddy|luckystar|lazyloot|snd|something need doing|macro|automate|automation|gold saucer|triple triad|faux hollows|vfallguy|turnin|auto-)\b/i,
        /(自动|雇员|跳过|宏|挂机|寻路|金碟|简化|批量|一键|防掉线|roll点|掷骰|幻巧)/,
      ],
    ],
    [
      'social',
      [
        /\b(hunt|hunttrain|sonar|treasure|aetheryte|teleport|chat|party finder|house|housing|bard|music|perform|orchestrion|roleplay|free company|world travel|dc travel|weather|weatherman|sightseeing|fate|eureka|bozja|occult|mappingtherealm|ssminion)\b/i,
        /(狩猎|寻宝|挖宝|传送|以太|聊天|招募|房屋|装修|演奏|社交|跨服|天气|新月岛|宝箱|探索)/,
      ],
    ],
    [
      'ui',
      [
        /\b(ui|hud|tweaks|simpletweaks|tooltip|hotbar|crossbar|window|overlay|nameplate|inventory|armoury|chime|notification|minimap|cursor|camera|cammy|easyzoom|zoom|theme|widget|meter|tracker|palantir|imagenation)\b/i,
        /(界面|窗口|提示|悬浮|背包|热键栏|名牌|小地图|镜头|视距|音效|美化)/,
      ],
    ],
    [
      'utility',
      [
        /\b(repobrowser|dalamudrepobrowser|pluginmanager|dalamudmcp|objectexplorer|unloaderror|developer|debug|ipc|library|framework|profile|backup|sync|performance|fps|ping|latency|screenshot|logger|clipboard|translator|translate|api|config|launcher|reborn toolbox|passport checker|understudy|no silly|ooblugin)\b/i,
        /(工具|调试|开发|翻译|截图|性能|延迟|仓库|配置|管理|插件)/,
      ],
    ],
  ]

  const titleText = `${plugin.name} ${plugin.internalName}`.toLowerCase()
  for (const [category, patterns] of rules) {
    if (patterns.some(p => p.test(titleText))) return category
  }
  for (const [category, patterns] of rules) {
    if (patterns.some(p => p.test(text))) return category
  }
  return 'other'
}

function computeCurrentApiLevel(plugins) {
  // Determine mainstream API level using the mode across unique plugins (by max apiLevel),
  // avoiding false bumps from a single experimental/preview entry.
  const maxApiByPlugin = new Map()
  for (const p of plugins) {
    const lvl = p.apiLevel
    if (!Number.isInteger(lvl) || lvl <= 0) continue
    const key = (p.internalName || p.name || p.id).trim().toLowerCase()
    const prev = maxApiByPlugin.get(key) ?? 0
    if (lvl > prev) maxApiByPlugin.set(key, lvl)
  }
  const counts = new Map()
  for (const lvl of maxApiByPlugin.values()) {
    counts.set(lvl, (counts.get(lvl) || 0) + 1)
  }
  let bestLevel = null
  let bestCount = -1
  for (const [lvl, count] of counts.entries()) {
    if (count > bestCount || (count === bestCount && lvl > bestLevel)) {
      bestLevel = lvl
      bestCount = count
    }
  }
  return bestLevel
}

function compareVersions(a, b) {
  const pa = String(a || '').split('.').map(n => Number.parseInt(n, 10) || 0)
  const pb = String(b || '').split('.').map(n => Number.parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0)
    if (diff !== 0) return diff
  }
  return 0
}

function normalizePlugin(raw, repo) {
  if (!raw || typeof raw !== 'object') return null
  if (parseBool(raw.IsHide)) return null

  const internalName = cleanText(raw.InternalName || raw.Name)
  const name = cleanText(raw.Name || raw.InternalName)
  if (!internalName || !name) return null

  const punchline = cleanText(raw.Punchline)
  const description = cleanText(raw.Description)
  const apiLevel = parseIntOrNull(raw.DalamudApiLevel)
  const testingApiLevel = parseIntOrNull(raw.TestingDalamudApiLevel)
  const downloadCount = Math.max(0, parseIntOrNull(raw.DownloadCount) ?? 0)
  const lastUpdate = parseTimestamp(raw.LastUpdate) ?? parseTimestamp(raw.LastUpdated)
  const downloadUrl =
    cleanUrl(raw.DownloadLinkUpdate) ||
    cleanUrl(raw.DownloadLinkInstall) ||
    cleanUrl(raw.DownloadLinkTesting)

  return {
    id: `${repo.id}:${internalName}`,
    internalName,
    name,
    author: cleanText(raw.Author) || 'Unknown',
    repoId: repo.id,
    repoName: repo.name,
    repoUrl: repo.url,
    sourceRepoUrl: cleanUrl(raw.RepoUrl) || cleanUrl(repo.homepage) || '',
    version: cleanText(raw.AssemblyVersion) || '',
    testingVersion: cleanText(raw.TestingAssemblyVersion) || '',
    apiLevel,
    testingApiLevel,
    applicableVersion: cleanText(raw.ApplicableVersion) || 'any',
    downloadCount,
    lastUpdate,
    iconUrl: cleanUrl(raw.IconUrl),
    tags: cleanTags(raw.Tags, raw.CategoryTags, repo.name),
    punchline,
    description,
    changelog: cleanText(raw.Changelog),
    isTestingExclusive: parseBool(raw.IsTestingExclusive),
    _downloadUrl: downloadUrl,
  }
}

function versionSignature(plugin) {
  return [
    plugin.version || '',
    plugin.testingVersion || '',
    plugin.apiLevel ?? '',
    plugin.testingApiLevel ?? '',
  ].join('|')
}

function safeDecodeSegment(seg) {
  try {
    return decodeURIComponent(seg)
  } catch {
    return seg
  }
}

function encodePathSegments(pathStr) {
  return pathStr
    .split('/')
    .filter(Boolean)
    .map(seg => encodeURIComponent(safeDecodeSegment(seg)))
    .join('/')
}

function parseGithubRawUrl(rawUrl) {
  if (!rawUrl) return null
  let parsed
  try {
    parsed = new URL(rawUrl)
  } catch {
    return null
  }
  const host = parsed.hostname.toLowerCase()
  const parts = parsed.pathname.split('/').filter(Boolean)

  let owner = ''
  let repo = ''
  let rest = []

  if (host === 'raw.githubusercontent.com' && parts.length >= 4) {
    ;[owner, repo, ...rest] = parts
  } else if (host === 'github.com' && parts.length >= 5 && parts[2] === 'raw') {
    owner = parts[0]
    repo = parts[1]
    rest = parts.slice(3)
  } else {
    return null
  }

  let ref = ''
  let fileParts = []
  if ((rest[0] === 'refs' && (rest[1] === 'heads' || rest[1] === 'tags')) && rest.length >= 4) {
    ref = safeDecodeSegment(rest[2])
    fileParts = rest.slice(3)
  } else if (rest.length >= 2) {
    ref = safeDecodeSegment(rest[0])
    fileParts = rest.slice(1)
  } else {
    return null
  }

  const filePath = fileParts.map(safeDecodeSegment).join('/')
  if (!owner || !repo || !ref || !filePath) return null
  return { owner, repo, ref, path: filePath }
}

async function probeGithubRawTimestamp(gh, state) {
  if (state.githubToken && !state.apiRateLimited) {
    try {
      const apiUrl =
        `https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/commits` +
        `?sha=${encodeURIComponent(gh.ref)}&path=${encodeURIComponent(gh.path)}&per_page=1`
      const res = await fetch(apiUrl, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${state.githubToken}`,
        },
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      })
      if (res.status === 403 || res.status === 429) {
        state.apiRateLimited = true
      } else if (res.ok) {
        const data = await res.json()
        const dateStr = data?.[0]?.commit?.committer?.date || data?.[0]?.commit?.author?.date
        const ts = parseTimestamp(dateStr)
        if (ts) return ts
      }
    } catch {}
  }

  // Fallback to GitHub's public commit Atom feed (no API token required)
  try {
    const atomUrl =
      `https://github.com/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/commits/` +
      `${encodePathSegments(gh.ref)}/${encodePathSegments(gh.path)}.atom`
    const res = await fetch(atomUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/atom+xml, application/xml, text/xml, */*',
      },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
    if (!res.ok) return null
    const xml = await res.text()
    const match = xml.match(/<entry>[\s\S]*?<updated>([^<]+)<\/updated>/i)
    return match ? parseTimestamp(match[1]) : null
  } catch {
    return null
  }
}

async function probeHttpLastModified(url) {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
    if (!res.ok) return null
    return parseTimestamp(res.headers.get('last-modified'))
  } catch {
    return null
  }
}

async function probeDownloadTimestamp(url, state) {
  if (!url) return null
  const gh = parseGithubRawUrl(url)
  if (gh) {
    return probeGithubRawTimestamp(gh, state)
  }
  return probeHttpLastModified(url)
}

async function resolveMissingTimestamps(plugins, prevById, options = {}) {
  const { noProbe = false, forceProbe = false } = options
  const nowSec = Math.floor(Date.now() / 1000)
  const state = {
    githubToken: (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim(),
    apiRateLimited: false,
  }

  let reusedCount = 0
  let probedCount = 0
  let detectedChangeCount = 0
  const pending = []

  for (const plugin of plugins) {
    if (plugin.lastUpdate) continue
    const prev = prevById.get(plugin.id)
    const sameVersion = Boolean(prev && versionSignature(prev) === versionSignature(plugin))
    if (sameVersion && prev.lastUpdate && !forceProbe) {
      plugin.lastUpdate = prev.lastUpdate
      reusedCount += 1
      continue
    }
    pending.push({ plugin, prev, versionChanged: Boolean(prev && !sameVersion) })
  }

  if (!noProbe && pending.length > 0) {
    const uniqueUrls = Array.from(new Set(pending.map(item => item.plugin._downloadUrl).filter(Boolean)))
    const urlResults = new Map()
    let cursor = 0

    const workers = Array.from({ length: Math.min(PROBE_CONCURRENCY, uniqueUrls.length) }, async () => {
      while (cursor < uniqueUrls.length) {
        const idx = cursor
        cursor += 1
        const url = uniqueUrls[idx]
        const ts = await probeDownloadTimestamp(url, state)
        urlResults.set(url, ts)
      }
    })
    await Promise.all(workers)

    for (const item of pending) {
      const ts = item.plugin._downloadUrl ? urlResults.get(item.plugin._downloadUrl) : null
      if (ts) {
        item.plugin.lastUpdate = ts
        probedCount += 1
      }
    }
  }

  // Final fallback: record sync time when an existing plugin's version/API changed
  for (const item of pending) {
    if (!item.plugin.lastUpdate && item.versionChanged) {
      item.plugin.lastUpdate = nowSec
      detectedChangeCount += 1
    }
  }

  const stillMissing = plugins.filter(p => !p.lastUpdate).length
  console.log(
    `[timestamps] reused=${reusedCount}, probed=${probedCount}, versionChanged=${detectedChangeCount}, stillUnknown=${stillMissing}`,
  )
}

function deduplicateRepoPlugins(items) {
  const byKey = new Map()
  for (const item of items) {
    const key = item.internalName.toLowerCase()
    const prev = byKey.get(key)
    if (!prev) {
      byKey.set(key, item)
      continue
    }
    const prevApi = prev.apiLevel ?? -1
    const currApi = item.apiLevel ?? -1
    const replace =
      currApi > prevApi ||
      (currApi === prevApi && (item.lastUpdate ?? 0) > (prev.lastUpdate ?? 0)) ||
      (currApi === prevApi && (item.lastUpdate ?? 0) === (prev.lastUpdate ?? 0) && compareVersions(item.version, prev.version) > 0)

    if (replace) {
      // Keep higher download count if the newer entry reset stats
      item.downloadCount = Math.max(item.downloadCount, prev.downloadCount)
      byKey.set(key, item)
    }
  }
  return Array.from(byKey.values())
}

async function fetchRepo(repo) {
  const response = await fetch(repo.url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json, text/plain, */*',
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`)
  }
  const rawText = await response.text()
  let json
  try {
    json = JSON.parse(rawText)
  } catch {
    // Tolerate trailing commas or UTF-8 BOM in community-maintained JSON feeds
    const sanitized = rawText
      .replace(/^\uFEFF/, '')
      .replace(/,(\s*[}\]])/g, '$1')
    json = JSON.parse(sanitized)
  }
  const rawList = Array.isArray(json)
    ? json
    : Array.isArray(json?.Plugins)
      ? json.Plugins
      : Array.isArray(json?.plugins)
        ? json.plugins
        : null

  if (!rawList) {
    throw new Error('Unexpected repository JSON structure (expected array)')
  }

  const normalized = rawList.map(entry => normalizePlugin(entry, repo)).filter(Boolean)
  return deduplicateRepoPlugins(normalized)
}

async function readJsonSafe(path, fallback) {
  try {
    const raw = await readFile(path, 'utf8')
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function extractJsonObject(text) {
  const trimmed = String(text || '').trim()
  try {
    return JSON.parse(trimmed)
  } catch {}
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim())
    } catch {}
  }
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  if (start !== -1 && end > start) {
    return JSON.parse(trimmed.slice(start, end + 1))
  }
  throw new Error('Could not parse JSON object from AI response')
}

async function callOpenAiBatch(batch, config) {
  const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`
  const categoryList = PLUGIN_CATEGORIES.map(c => `${c.id}(${c.label})`).join(', ')

  const systemPrompt = [
    '你是资深《最终幻想14》(FFXIV) 国服玩家与 Dalamud 插件生态专家。',
    '请为输入的 Dalamud 插件批次完成两项任务：',
    `1. 分类：从以下固定分类 ID 中选出最贴切的一项：${categoryList}。`,
    '2. 中文翻译：如果 punchline 或 description 不是中文，请翻译成自然流畅、符合 FF14 国服习惯的简体中文（如 Glamour=幻化，Retainer=雇员，Gold Saucer=金碟游乐场，Aetheryte=以太之光，Duty=副本，Crafting=生产制作，Gathering=采集，Hunt=狩猎，Party Finder=招募板，Gil=金币，MGP=金碟币，Rotation=循环）。',
    '保留插件原名、斜杠指令（如 /artisan）、快捷键和专有缩写；若原文已是中文，直接保留或轻微润色即可，若原文为空则返回空字符串。',
    '只输出严格合法的 JSON 对象，格式为：',
    '{"items":[{"id":"...","category":"...","punchlineZh":"...","descriptionZh":"..."}]}',
  ].join('\n')

  const payloadItems = batch.map(p => ({
    id: p.id,
    name: p.name,
    tags: p.tags,
    needsTranslation: p.needsTranslation,
    punchline: p.punchline.slice(0, 300),
    description: p.description.slice(0, 1000),
  }))

  const makeBody = (useResponseFormat) => {
    const body = {
      model: config.model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify({ items: payloadItems }) },
      ],
    }
    if (useResponseFormat) {
      body.response_format = { type: 'json_object' }
    }
    return JSON.stringify(body)
  }

  let response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: makeBody(true),
    signal: AbortSignal.timeout(60000),
  })

  // Some OpenAI-compatible proxies/models reject response_format: json_object
  if (response.status === 400) {
    const errText = await response.text()
    if (/response_format|json_object/i.test(errText)) {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: makeBody(false),
        signal: AbortSignal.timeout(60000),
      })
    } else {
      throw new Error(`AI API HTTP 400: ${errText.slice(0, 300)}`)
    }
  }

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`AI API HTTP ${response.status}: ${errText.slice(0, 300)}`)
  }

  const data = await response.json()
  const content = data?.choices?.[0]?.message?.content
  if (!content) throw new Error('AI API returned empty content')

  const parsed = extractJsonObject(content)
  if (!Array.isArray(parsed?.items)) {
    throw new Error('AI API response missing items array')
  }
  return parsed.items
}

async function loadLocalEnv() {
  for (const file of ['.env.local', '.env']) {
    try {
      const raw = await readFile(resolve(file), 'utf8')
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const eq = trimmed.indexOf('=')
        if (eq <= 0) continue
        const key = trimmed.slice(0, eq).trim()
        let val = trimmed.slice(eq + 1).trim()
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1)
        }
        if (!(key in process.env)) {
          process.env[key] = val
        }
      }
    } catch {}
  }
}

async function run() {
  await loadLocalEnv()
  const args = new Set(process.argv.slice(2))
  const forceAi = args.has('--force-ai')
  const noAi = args.has('--no-ai')
  const noProbe = args.has('--no-probe')
  const forceProbe = args.has('--force-probe')
  const checkOnly = args.has('--check')

  const repos = await readJsonSafe(REPOS_FILE, [])
  if (!Array.isArray(repos) || repos.length === 0) {
    throw new Error(`No repositories configured in ${REPOS_FILE}`)
  }

  const cache = await readJsonSafe(CACHE_FILE, { version: 1, entries: {} })
  if (!cache.entries || typeof cache.entries !== 'object') cache.entries = {}

  const previousCatalog = await readJsonSafe(OUTPUT_FILE, null)
  const prevByRepo = new Map()
  const prevById = new Map()
  if (Array.isArray(previousCatalog?.plugins)) {
    for (const p of previousCatalog.plugins) {
      prevById.set(p.id, p)
      if (!prevByRepo.has(p.repoId)) prevByRepo.set(p.repoId, [])
      prevByRepo.get(p.repoId).push(p)
    }
  }

  const activeRepos = repos.filter(r => r.enabled !== false)
  const fetchedResults = await Promise.allSettled(activeRepos.map(repo => fetchRepo(repo)))

  const repoSummaries = []
  const allPlugins = []
  let succeededCount = 0

  for (let i = 0; i < activeRepos.length; i++) {
    const repo = activeRepos[i]
    const result = fetchedResults[i]
    if (result.status === 'fulfilled') {
      succeededCount += 1
      const list = result.value
      allPlugins.push(...list)
      repoSummaries.push({
        id: repo.id,
        name: repo.name,
        description: repo.description || '',
        url: repo.url,
        homepage: repo.homepage || '',
        region: repo.region || 'global',
        pluginCount: list.length,
        status: 'ok',
        lastSyncError: null,
      })
      console.log(`[sync] ${repo.name}: ${list.length} plugins`)
    } else {
      const errMsg = result.reason?.message || String(result.reason)
      console.warn(`[sync] ${repo.name} failed: ${errMsg}`)
      const fallbackList = prevByRepo.get(repo.id) || []
      allPlugins.push(...fallbackList)
      repoSummaries.push({
        id: repo.id,
        name: repo.name,
        description: repo.description || '',
        url: repo.url,
        homepage: repo.homepage || '',
        region: repo.region || 'global',
        pluginCount: fallbackList.length,
        status: fallbackList.length > 0 ? 'cached' : 'error',
        lastSyncError: errMsg,
      })
    }
  }

  if (succeededCount === 0 && allPlugins.length === 0) {
    throw new Error('All configured Dalamud repositories failed to sync')
  }

  await resolveMissingTimestamps(allPlugins, prevById, { noProbe, forceProbe })

  // Enrich with cache / AI translation & classification
  const apiKey = noAi ? '' : (process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || '').trim()
  const aiConfig = {
    apiKey,
    baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.deepseek.com/v1').trim(),
    model: (process.env.OPENAI_MODEL || 'deepseek-chat').trim(),
    batchSize: Math.max(1, Math.min(20, Number.parseInt(process.env.AI_BATCH_SIZE || '10', 10) || 10)),
    maxBatches: Number.parseInt(process.env.AI_MAX_BATCHES || '0', 10) || 0,
  }

  const hashByPluginId = new Map()
  const pendingAi = []

  for (const plugin of allPlugins) {
    const hash = computeContentHash(plugin)
    hashByPluginId.set(plugin.id, hash)
    const cached = cache.entries[plugin.id]
    const punchlineIsZh = isMostlyChinese(plugin.punchline)
    const descIsZh = isMostlyChinese(plugin.description)
    const needsTranslation = !(punchlineIsZh && descIsZh)

    const cacheHit =
      !forceAi &&
      cached &&
      cached.hash === hash &&
      VALID_CATEGORY_IDS.has(cached.category) &&
      (cached.aiClassified || !apiKey)

    if (!cacheHit && apiKey) {
      pendingAi.push({ ...plugin, hash, needsTranslation })
    }
  }

  if (apiKey && pendingAi.length > 0) {
    console.log(
      `[ai] Processing ${pendingAi.length} plugin(s) with model=${aiConfig.model} via ${aiConfig.baseUrl}`,
    )
    let batchIndex = 0
    for (let offset = 0; offset < pendingAi.length; offset += aiConfig.batchSize) {
      batchIndex += 1
      if (aiConfig.maxBatches > 0 && batchIndex > aiConfig.maxBatches) break
      const batch = pendingAi.slice(offset, offset + aiConfig.batchSize)
      try {
        const aiItems = await callOpenAiBatch(batch, aiConfig)
        const byId = new Map(aiItems.map(item => [item.id, item]))
        const nowIso = new Date().toISOString()
        for (const plugin of batch) {
          const res = byId.get(plugin.id)
          if (!res) continue
          const category = VALID_CATEGORY_IDS.has(res.category)
            ? res.category
            : heuristicClassify(plugin)
          const punchlineZh = cleanText(res.punchlineZh) || (isMostlyChinese(plugin.punchline) ? plugin.punchline : '')
          const descriptionZh = cleanText(res.descriptionZh) || (isMostlyChinese(plugin.description) ? plugin.description : '')
          cache.entries[plugin.id] = {
            hash: plugin.hash,
            category,
            punchlineZh,
            descriptionZh,
            translated: Boolean(
              (plugin.punchline && punchlineZh && punchlineZh !== plugin.punchline) ||
              (plugin.description && descriptionZh && descriptionZh !== plugin.description) ||
              (!plugin.needsTranslation && (plugin.punchline || plugin.description)),
            ),
            aiClassified: true,
            model: aiConfig.model,
            updatedAt: nowIso,
          }
        }
        console.log(`[ai] Batch ${batchIndex} complete (${batch.length} plugins)`)
      } catch (err) {
        console.warn(`[ai] Batch ${batchIndex} failed: ${err.message}`)
      }
    }
  } else if (!apiKey) {
    console.log('[ai] OPENAI_API_KEY not set; using cached AI translations + heuristic categorization')
  } else {
    console.log('[ai] All plugins matched existing AI cache (0 API calls)')
  }

  // Prune stale cache entries for removed plugins so cache file stays lean
  const activeIds = new Set(allPlugins.map(p => p.id))
  for (const key of Object.keys(cache.entries)) {
    if (!activeIds.has(key)) {
      delete cache.entries[key]
    }
  }

  const enrichedPlugins = allPlugins.map(plugin => {
    const hash = hashByPluginId.get(plugin.id)
    const cached = cache.entries[plugin.id]
    const validCache = cached && cached.hash === hash

    const category =
      validCache && VALID_CATEGORY_IDS.has(cached.category)
        ? cached.category
        : heuristicClassify(plugin)

    const punchlineIsZh = isMostlyChinese(plugin.punchline)
    const descIsZh = isMostlyChinese(plugin.description)

    const punchlineZh = validCache
      ? cached.punchlineZh || (punchlineIsZh ? plugin.punchline : '')
      : punchlineIsZh
        ? plugin.punchline
        : ''

    const descriptionZh = validCache
      ? cached.descriptionZh || (descIsZh ? plugin.description : '')
      : descIsZh
        ? plugin.description
        : ''

    const translated = Boolean(
      (punchlineZh && (!plugin.punchline || punchlineZh !== plugin.punchline || punchlineIsZh)) ||
      (descriptionZh && (!plugin.description || descriptionZh !== plugin.description || descIsZh)),
    )

    const { _downloadUrl, ...publicPlugin } = plugin

    return {
      ...publicPlugin,
      category,
      punchlineZh,
      descriptionZh,
      translated,
      aiClassified: Boolean(validCache && cached.aiClassified),
    }
  })

  // Sort deterministically by downloadCount desc, then lastUpdate desc, then name asc
  enrichedPlugins.sort((a, b) => {
    if (b.downloadCount !== a.downloadCount) return b.downloadCount - a.downloadCount
    if ((b.lastUpdate ?? 0) !== (a.lastUpdate ?? 0)) return (b.lastUpdate ?? 0) - (a.lastUpdate ?? 0)
    return a.name.localeCompare(b.name, 'en')
  })

  const currentApiLevel = computeCurrentApiLevel(enrichedPlugins)

  const catalog = {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    stats: {
      totalPlugins: enrichedPlugins.length,
      totalRepos: repoSummaries.length,
      translatedPlugins: enrichedPlugins.filter(p => p.translated).length,
      aiClassifiedPlugins: enrichedPlugins.filter(p => p.aiClassified).length,
      currentApiLevel,
    },
    categories: PLUGIN_CATEGORIES,
    repos: repoSummaries,
    plugins: enrichedPlugins,
  }

  const cacheText = JSON.stringify(cache, null, 2) + '\n'
  const catalogText = JSON.stringify(catalog, null, 2) + '\n'

  if (checkOnly) {
    const prevText = previousCatalog ? JSON.stringify({ ...previousCatalog, updatedAt: catalog.updatedAt }, null, 2) + '\n' : ''
    if (prevText !== catalogText) {
      console.error('Dalamud plugin catalog is out of date')
      process.exitCode = 1
    } else {
      console.log('Dalamud plugin catalog is up to date')
    }
    return
  }

  await mkdir(dirname(OUTPUT_FILE), { recursive: true })
  await writeFile(CACHE_FILE, cacheText, 'utf8')
  await writeFile(OUTPUT_FILE, catalogText, 'utf8')
  console.log(
    `[done] Wrote ${enrichedPlugins.length} plugins from ${repoSummaries.length} repos to public/data/dalamud-plugins.json`,
  )
}

run().catch(err => {
  console.error('[error]', err)
  process.exitCode = 1
})
