import { useState, useMemo, useRef, useEffect, useId, useDeferredValue } from 'react'
import { useDalamudPlugins } from '../hooks/useDalamudPlugins'
import { useScrollFade, scrollTabIntoView } from '../hooks/useScrollFade'
import CopyButton from './CopyButton'
import GlassFilterMenu from './GlassFilterMenu'
import PluginDetailModal from './PluginDetailModal'
import RepoSourcesModal from './RepoSourcesModal'

const LANG_STORAGE_KEY = 'ff14navi-plugins-lang'
const SORT_STORAGE_KEY = 'ff14navi-plugins-sort'
const PAGE_SIZE = 48
export const SUBMIT_REPO_ISSUE_URL =
  'https://github.com/zhui-zi/ff14navi/issues/new?template=submit-plugin-repo.yml&title=' +
  encodeURIComponent('[插件库投稿] ')

function formatDownloads(n) {
  if (!n || n <= 0) return ''
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M 下载`
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万下载`
  return `${n.toLocaleString('zh-CN')} 下载`
}

function formatShortDate(ts) {
  if (!ts) return ''
  const d = new Date(ts * 1000)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatSyncTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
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

function isApiOutdated(apiLevel, testingApiLevel, currentApiLevel) {
  if (!currentApiLevel) return false
  return Math.max(apiLevel ?? 0, testingApiLevel ?? 0) < currentApiLevel
}

function computeCurrentApiLevel(mergedPlugins) {
  const counts = new Map()
  for (const p of mergedPlugins) {
    const lvl = p.apiLevel
    if (Number.isInteger(lvl) && lvl > 0) {
      counts.set(lvl, (counts.get(lvl) || 0) + 1)
    }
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

function matchesSearchQuery(p, q) {
  if (!q) return true
  const sources = p.sources || [p]
  const haystack = [
    p.name,
    p.internalName,
    p.author,
    p.punchline,
    p.punchlineZh,
    p.description,
    p.descriptionZh,
    ...(p.tags || []),
    ...sources.flatMap(s => [s.name, s.author, s.repoName, s.punchlineZh, s.descriptionZh]),
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(q)
}

function mergeDuplicatePlugins(rawPlugins) {
  const groups = new Map()
  for (const p of rawPlugins) {
    const key = (p.internalName || p.name || p.id).trim().toLowerCase()
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(p)
  }

  const merged = []
  let duplicateGroupCount = 0

  for (const [key, items] of groups.entries()) {
    if (items.length > 1) duplicateGroupCount += 1

    const sorted = [...items].sort((a, b) => {
      const apiDiff = (b.apiLevel ?? -1) - (a.apiLevel ?? -1)
      if (apiDiff !== 0) return apiDiff
      const verDiff = compareVersions(b.version, a.version)
      if (verDiff !== 0) return verDiff
      const dlDiff = (b.downloadCount || 0) - (a.downloadCount || 0)
      if (dlDiff !== 0) return dlDiff
      const timeDiff = (b.lastUpdate ?? 0) - (a.lastUpdate ?? 0)
      if (timeDiff !== 0) return timeDiff
      return Number(Boolean(b.iconUrl)) - Number(Boolean(a.iconUrl))
    })

    const primary = sorted[0]
    const withIcon = sorted.find(x => x.iconUrl) || primary
    const withPunchlineZh = sorted.find(x => x.punchlineZh) || primary
    const withDescZh = sorted.find(x => x.descriptionZh) || primary
    const withPunchline = sorted.find(x => x.punchline) || primary
    const withDesc = sorted.find(x => x.description) || primary
    const withChangelog = sorted.find(x => x.changelog) || primary
    const withSourceUrl = sorted.find(x => x.sourceRepoUrl) || primary

    const tagSet = new Set()
    const mergedTags = []
    for (const item of sorted) {
      for (const t of item.tags || []) {
        const tk = t.toLowerCase()
        if (!tagSet.has(tk)) {
          tagSet.add(tk)
          mergedTags.push(t)
          if (mergedTags.length >= 8) break
        }
      }
      if (mergedTags.length >= 8) break
    }

    const apiLevelSet = new Set()
    for (const item of sorted) {
      if (item.apiLevel) apiLevelSet.add(item.apiLevel)
    }

    const sources = sorted.map(item => ({
      id: item.id,
      name: item.name,
      author: item.author,
      repoId: item.repoId,
      repoName: item.repoName,
      repoUrl: item.repoUrl,
      sourceRepoUrl: item.sourceRepoUrl,
      version: item.version,
      testingVersion: item.testingVersion,
      apiLevel: item.apiLevel,
      testingApiLevel: item.testingApiLevel,
      downloadCount: item.downloadCount,
      lastUpdate: item.lastUpdate,
      changelog: item.changelog,
      punchline: item.punchline,
      punchlineZh: item.punchlineZh,
      description: item.description,
      descriptionZh: item.descriptionZh,
    }))

    merged.push({
      ...primary,
      id: `merged:${key}`,
      iconUrl: withIcon.iconUrl || '',
      sourceRepoUrl: withSourceUrl.sourceRepoUrl || '',
      downloadCount: Math.max(...sorted.map(x => x.downloadCount || 0)),
      lastUpdate: Math.max(...sorted.map(x => x.lastUpdate || 0)) || null,
      punchline: withPunchline.punchline || '',
      punchlineZh: withPunchlineZh.punchlineZh || '',
      description: withDesc.description || '',
      descriptionZh: withDescZh.descriptionZh || '',
      changelog: withChangelog.changelog || '',
      tags: mergedTags,
      apiLevels: Array.from(apiLevelSet).sort((a, b) => b - a),
      sources,
    })
  }

  return { merged, duplicateGroupCount }
}

function PluginCard({ plugin, activeRepo, activeApi, currentApiLevel, categoryLabel, lang, onSelect }) {
  const [iconState, setIconState] = useState(plugin.iconUrl ? 'loading' : 'error')

  const activeSource =
    activeRepo !== 'all'
      ? plugin.sources?.find(s => s.repoId === activeRepo) || plugin
      : activeApi !== 'all' && activeApi !== 'current'
        ? plugin.sources?.find(s => String(s.apiLevel || '') === activeApi) || plugin
        : plugin

  const displayName = activeRepo !== 'all' ? activeSource.name || plugin.name : plugin.name
  const displayAuthor = activeRepo !== 'all' ? activeSource.author || plugin.author : plugin.author
  const displayVersion = activeSource.version ?? plugin.version
  const displayApi = activeSource.apiLevel ?? plugin.apiLevel
  const displayTestingApi = activeSource.testingApiLevel ?? plugin.testingApiLevel
  const apiOutdated = isApiOutdated(displayApi, displayTestingApi, currentApiLevel)
  const sourceCount = plugin.sources?.length || 1
  const repoLabel =
    activeRepo !== 'all'
      ? activeSource.repoName
      : sourceCount > 1
        ? `${plugin.repoName} 等 ${sourceCount} 个仓库`
        : plugin.repoName

  const summary =
    lang === 'zh'
      ? activeSource.punchlineZh ||
        activeSource.descriptionZh ||
        plugin.punchlineZh ||
        plugin.descriptionZh ||
        activeSource.punchline ||
        plugin.punchline ||
        activeSource.description ||
        plugin.description ||
        '暂无插件说明'
      : activeSource.punchline ||
        plugin.punchline ||
        activeSource.description ||
        plugin.description ||
        activeSource.punchlineZh ||
        plugin.punchlineZh ||
        '暂无插件说明'

  const metaParts = []
  if (displayVersion) metaParts.push(`v${displayVersion}`)
  if (displayApi) metaParts.push(apiOutdated ? `API ${displayApi} (过时)` : `API ${displayApi}`)
  const dl = formatDownloads(plugin.downloadCount)
  if (dl) metaParts.push(dl)
  else if (plugin.lastUpdate) metaParts.push(formatShortDate(plugin.lastUpdate))

  return (
    <article className="plugin-card glass-surface rounded-2xl p-4 flex flex-col gap-3">
      <header className="flex items-start gap-3 min-w-0">
        <span className="plugin-icon-wrap plugin-icon flex-shrink-0 rounded-xl relative overflow-hidden" aria-hidden="true">
          <span className="plugin-icon-fallback absolute inset-0">
            {displayName.slice(0, 2).toUpperCase()}
          </span>
          {plugin.iconUrl && iconState !== 'error' && (
            <img
              src={plugin.iconUrl}
              alt=""
              width="44"
              height="44"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className={`relative w-full h-full object-cover transition-opacity duration-200 ${iconState === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
              onLoad={() => setIconState('loaded')}
              onError={() => setIconState('error')}
            />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <h3 className="text-[1rem] font-semibold leading-snug m-0 truncate" style={{ color: 'var(--text-primary)' }}>
            <button
              type="button"
              onClick={() => onSelect(plugin)}
              className="plugin-card-trigger text-left truncate max-w-full"
            >
              {displayName}
            </button>
          </h3>
          <p className="text-[0.8125rem] mt-0.5 mb-0 truncate" style={{ color: 'var(--text-muted)' }}>
            {displayAuthor} · {repoLabel}
          </p>
        </div>
      </header>

      <p
        className="plugin-card-desc text-[0.875rem] m-0 leading-relaxed flex-1"
        style={{ color: 'var(--text-secondary)' }}
      >
        {summary}
      </p>

      <footer
        className="pt-2.5 flex items-center justify-between gap-2 text-[0.8125rem]"
        style={{ borderTop: '1px solid var(--glass-border)', color: 'var(--text-muted)' }}
      >
        <span className="tabular-nums truncate">
          {metaParts.join(' · ') || categoryLabel}
        </span>
        <span className="flex-shrink-0 font-medium" style={{ color: 'var(--text-secondary)' }}>
          {categoryLabel}
        </span>
      </footer>
    </article>
  )
}

export default function PluginsPage({ active = true }) {
  const { catalog, loading, error, reload } = useDalamudPlugins()
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [activeCategory, setActiveCategory] = useState('all')
  const [activeRepo, setActiveRepo] = useState('all')
  const [activeApi, setActiveApi] = useState('current')
  const [sortBy, setSortBy] = useState(() => {
    const saved = localStorage.getItem(SORT_STORAGE_KEY)
    return ['downloads', 'updated', 'name'].includes(saved) ? saved : 'downloads'
  })
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY)
    return saved === 'en' ? 'en' : 'zh'
  })
  const [selectedPlugin, setSelectedPlugin] = useState(null)
  const [showReposModal, setShowReposModal] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const searchRef = useRef(null)
  const railRef = useRef(null)
  const searchId = useId()
  const activeRepoUrlId = useId()

  useScrollFade(railRef, activeCategory)

  useEffect(() => {
    localStorage.setItem(SORT_STORAGE_KEY, sortBy)
  }, [sortBy])

  useEffect(() => {
    localStorage.setItem(LANG_STORAGE_KEY, lang)
  }, [lang])

  // Press "/" outside editable fields to focus plugin search
  useEffect(() => {
    if (!active) return undefined
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return
      e.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  const categories = useMemo(() => {
    const base = catalog?.categories || []
    return [{ id: 'all', label: '全部', emoji: '◈' }, ...base]
  }, [catalog])

  const categoryMap = useMemo(() => {
    const map = new Map()
    for (const c of categories) map.set(c.id, c.label)
    return map
  }, [categories])

  const repos = catalog?.repos || []
  const rawPlugins = catalog?.plugins || []

  const { merged: plugins, duplicateGroupCount } = useMemo(
    () => mergeDuplicatePlugins(rawPlugins),
    [rawPlugins],
  )

  const currentApiLevel = useMemo(
    () => catalog?.stats?.currentApiLevel || computeCurrentApiLevel(plugins),
    [catalog, plugins],
  )

  const apiLevels = useMemo(() => {
    const set = new Set()
    for (const p of plugins) {
      for (const lvl of p.apiLevels || []) set.add(lvl)
    }
    return Array.from(set).sort((a, b) => b - a)
  }, [plugins])

  const matchesRepoAndApi = (p, repoFilter, apiFilter) => {
    const sources = p.sources || [p]
    if (repoFilter !== 'all') {
      const repoSrc = sources.find(s => s.repoId === repoFilter)
      if (!repoSrc) return false
      if (apiFilter === 'current') {
        return !isApiOutdated(repoSrc.apiLevel, repoSrc.testingApiLevel, currentApiLevel)
      }
      if (apiFilter !== 'all' && String(repoSrc.apiLevel || '') !== apiFilter) return false
      return true
    }
    if (apiFilter === 'current') {
      return sources.some(s => !isApiOutdated(s.apiLevel, s.testingApiLevel, currentApiLevel))
    }
    if (apiFilter !== 'all') {
      return sources.some(s => String(s.apiLevel || '') === apiFilter)
    }
    return true
  }

  const { apiCounts, currentApiCount, totalRepoCount } = useMemo(() => {
    const counts = new Map()
    let currentCount = 0
    let repoCount = 0
    for (const p of plugins) {
      const sources = p.sources || [p]
      if (activeRepo !== 'all') {
        const src = sources.find(s => s.repoId === activeRepo)
        if (!src) continue
        repoCount += 1
        if (!isApiOutdated(src.apiLevel, src.testingApiLevel, currentApiLevel)) {
          currentCount += 1
        }
        if (src.apiLevel) {
          counts.set(src.apiLevel, (counts.get(src.apiLevel) || 0) + 1)
        }
      } else {
        repoCount += 1
        if (sources.some(s => !isApiOutdated(s.apiLevel, s.testingApiLevel, currentApiLevel))) {
          currentCount += 1
        }
        for (const lvl of p.apiLevels || []) {
          counts.set(lvl, (counts.get(lvl) || 0) + 1)
        }
      }
    }
    return { apiCounts: counts, currentApiCount: currentCount, totalRepoCount: repoCount }
  }, [plugins, activeRepo, currentApiLevel])

  const repoOptions = useMemo(
    () => [
      { value: 'all', label: '全部仓库', shortLabel: '全部仓库', count: repos.length },
      ...repos.map(r => ({
        value: r.id,
        label: r.name,
        shortLabel: r.name,
        count: r.pluginCount,
        searchText: `${r.description || ''} ${r.url}`,
      })),
    ],
    [repos],
  )

  const apiOptions = useMemo(() => {
    const opts = []
    if (currentApiLevel) {
      opts.push({
        value: 'current',
        label: `当前可用（API ≥${currentApiLevel}）`,
        shortLabel: `API ≥${currentApiLevel}`,
        count: currentApiCount,
      })
    }
    opts.push({
      value: 'all',
      label: currentApiLevel ? '全部 API（含过时）' : '全部 API',
      shortLabel: '全部 API',
      count: totalRepoCount,
    })
    for (const lvl of apiLevels) {
      const outdated = Boolean(currentApiLevel && lvl < currentApiLevel)
      opts.push({
        value: String(lvl),
        label: outdated ? `API ${lvl}（过时）` : `API ${lvl}`,
        shortLabel: `API ${lvl}`,
        count: apiCounts.get(lvl) || 0,
      })
    }
    return opts
  }, [apiLevels, apiCounts, currentApiLevel, currentApiCount, totalRepoCount])

  const categoryCounts = useMemo(() => {
    const counts = { all: 0 }
    for (const p of plugins) {
      if (!matchesRepoAndApi(p, activeRepo, activeApi)) continue
      counts.all += 1
      counts[p.category] = (counts[p.category] || 0) + 1
    }
    return counts
  }, [plugins, activeRepo, activeApi, currentApiLevel])

  const filteredPlugins = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase()
    const list = plugins.filter(p => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false
      if (!matchesRepoAndApi(p, activeRepo, activeApi)) return false
      return matchesSearchQuery(p, q)
    })

    const sorted = [...list]
    if (sortBy === 'updated') {
      sorted.sort((a, b) => (b.lastUpdate ?? 0) - (a.lastUpdate ?? 0) || b.downloadCount - a.downloadCount)
    } else if (sortBy === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'en'))
    } else {
      sorted.sort((a, b) => b.downloadCount - a.downloadCount || (b.lastUpdate ?? 0) - (a.lastUpdate ?? 0))
    }
    return sorted
  }, [plugins, deferredQuery, activeCategory, activeRepo, activeApi, currentApiLevel, sortBy])

  const hiddenOutdatedCount = useMemo(() => {
    if (activeApi !== 'current' || !currentApiLevel) return 0
    const q = deferredQuery.trim().toLowerCase()
    let count = 0
    for (const p of plugins) {
      if (activeCategory !== 'all' && p.category !== activeCategory) continue
      if (!matchesRepoAndApi(p, activeRepo, 'all')) continue
      if (matchesRepoAndApi(p, activeRepo, 'current')) continue
      if (matchesSearchQuery(p, q)) count += 1
    }
    return count
  }, [plugins, deferredQuery, activeCategory, activeRepo, activeApi, currentApiLevel])

  const selectedRepoObj = useMemo(
    () => (activeRepo !== 'all' ? repos.find(r => r.id === activeRepo) || null : null),
    [repos, activeRepo],
  )

  const hasNonApiFilters = Boolean(
    query.trim() || activeCategory !== 'all' || activeRepo !== 'all',
  )
  const hasFilters = Boolean(hasNonApiFilters || activeApi !== 'current')

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [deferredQuery, activeCategory, activeRepo, activeApi, sortBy])

  const visiblePlugins = useMemo(
    () => filteredPlugins.slice(0, visibleCount),
    [filteredPlugins, visibleCount],
  )
  const remainingCount = Math.max(0, filteredPlugins.length - visiblePlugins.length)

  const resetFilters = () => {
    setQuery('')
    setActiveCategory('all')
    setActiveRepo('all')
    setActiveApi('current')
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-10">
      {/* Compact Utility Masthead (opens directly into live catalog) */}
      <section aria-label="插件库概览" className="mb-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <h1
              className="font-bold tracking-tight m-0"
              style={{
                fontSize: 'clamp(1.5rem, 1.25rem + 1.1vw, 2rem)',
                letterSpacing: '-0.025em',
                color: 'var(--text-primary)',
              }}
            >
              Dalamud 第三方插件库
            </h1>
            <p className="text-[0.875rem] mt-1.5 mb-0" style={{ color: 'var(--text-secondary)' }}>
              {catalog
                ? `自动聚合 ${catalog.stats?.totalRepos ?? repos.length} 个第三方仓库、去重收录 ${plugins.length} 款插件${duplicateGroupCount > 0 ? `（已合并 ${duplicateGroupCount} 组多源插件）` : ''}，支持中英双语检索与定时同步。`
                : '自动解析 Dalamud 第三方插件仓库 JSON，支持分类筛选、中文说明与定时同步。'}
              {catalog?.updatedAt && (
                <span className="tabular-nums ml-1.5" style={{ color: 'var(--text-muted)' }}>
                  最近更新 {formatSyncTime(catalog.updatedAt)}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-shrink-0 flex-wrap">
            <a
              href={SUBMIT_REPO_ISSUE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-pill px-4 h-9 rounded-full inline-flex items-center gap-1.5 text-[0.875rem] font-medium"
              style={{ textDecoration: 'none' }}
              title="通过 GitHub Issue 提交新的第三方插件仓库链接"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>提交仓库</span>
            </a>

            <button
              type="button"
              onClick={() => setShowReposModal(true)}
              className="glass-btn-primary px-4 h-9 rounded-full inline-flex items-center gap-1.5 text-[0.875rem]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
              <span>获取仓库订阅地址</span>
            </button>
          </div>
        </div>
      </section>

      {/* Search Command Bar */}
      <section aria-label="插件检索" className="mb-4">
        <div className="search-command rounded-full p-1.5 pl-4 flex items-center gap-2">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="flex-shrink-0"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>

          <label htmlFor={searchId} className="sr-only">
            搜索插件名称、作者、功能说明或标签
          </label>
          <input
            id={searchId}
            ref={searchRef}
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') {
                setQuery('')
                searchRef.current?.blur()
              }
            }}
            placeholder="搜索插件名称、作者、中文说明、英文关键词或标签…"
            className="flex-1 min-w-0 py-2 text-[0.9375rem] bg-transparent outline-none"
            style={{ color: 'var(--text-primary)' }}
          />

          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                searchRef.current?.focus()
              }}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center flex-shrink-0 hover:bg-[var(--glass-control)]"
              style={{ color: 'var(--text-muted)', transition: 'background-color 0.15s var(--ease-out)' }}
              aria-label="清空搜索"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          ) : (
            <kbd
              className="hidden sm:inline-flex items-center justify-center px-2 h-6 rounded-md text-[0.8125rem] font-medium flex-shrink-0 select-none mr-1.5"
              style={{
                background: 'var(--glass-inset)',
                border: '1px solid var(--glass-border)',
                color: 'var(--text-muted)',
              }}
              aria-hidden="true"
            >
              /
            </kbd>
          )}
        </div>
      </section>

      {/* Category Rail + Filter Controls */}
      <nav aria-label="插件分类与筛选" className="mb-5 flex flex-col gap-3">
        <div
          ref={railRef}
          role="tablist"
          aria-label="插件分类"
          className="scroll-fade-x flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5"
        >
          {categories.map(cat => {
            const active = activeCategory === cat.id
            const count = categoryCounts[cat.id] || 0
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active}
                onClick={e => {
                  setActiveCategory(cat.id)
                  scrollTabIntoView(e.currentTarget)
                }}
                className="glass-pill flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[0.875rem] font-medium select-none"
              >
                {cat.emoji && (
                  <span className="text-[0.9375rem] leading-none" aria-hidden="true">
                    {cat.emoji}
                  </span>
                )}
                <span>{cat.label}</span>
                <span className="tabular-nums text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Secondary Filter & Sort Bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <GlassFilterMenu
              label="第三方仓库"
              value={activeRepo}
              options={repoOptions}
              onChange={setActiveRepo}
              searchable
              searchPlaceholder={`搜索 ${repos.length} 个仓库…`}
              menuWidth="18rem"
              icon={
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                  <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
                </svg>
              }
            />

            <GlassFilterMenu
              label="Dalamud API"
              value={activeApi}
              defaultValue={currentApiLevel ? 'current' : 'all'}
              resetLabel="仅当前 API"
              options={apiOptions}
              onChange={setActiveApi}
              menuWidth="14.5rem"
              icon={
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m18 16 4-4-4-4M6 8l-4 4 4 4M14.5 4l-5 16" />
                </svg>
              }
            />

            <span className="tabular-nums text-[0.8125rem] leading-none pl-1" style={{ color: 'var(--text-muted)' }}>
              显示 {filteredPlugins.length} 款
            </span>

            {activeApi === 'current' && hiddenOutdatedCount > 0 && (
              <button
                type="button"
                onClick={() => setActiveApi('all')}
                title="点击显示包含过时 API 的插件"
                className="tabular-nums text-[0.8125rem] leading-none underline underline-offset-4 hover:text-[var(--text-primary)]"
                style={{ color: 'var(--text-muted)', transition: 'color 0.16s var(--ease-out)' }}
              >
                已隐藏 {hiddenOutdatedCount} 款过时 API
              </button>
            )}

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[0.8125rem] leading-none font-medium underline underline-offset-4 hover:text-[var(--text-primary)]"
                style={{ color: 'var(--accent)', transition: 'color 0.16s var(--ease-out)' }}
              >
                重置筛选
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="segmented-group" role="group" aria-label="排序方式">
              {[
                { id: 'downloads', label: '热门' },
                { id: 'updated', label: '更新' },
                { id: 'name', label: '名称' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  data-active={sortBy === opt.id}
                  onClick={() => setSortBy(opt.id)}
                  className="segmented-item px-3 h-7 text-[0.8125rem] select-none"
                  aria-pressed={sortBy === opt.id}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="segmented-group" role="group" aria-label="说明显示语言">
              <button
                type="button"
                data-active={lang === 'zh'}
                onClick={() => setLang('zh')}
                className="segmented-item px-3 h-7 text-[0.8125rem] select-none"
                aria-pressed={lang === 'zh'}
              >
                中文
              </button>
              <button
                type="button"
                data-active={lang === 'en'}
                onClick={() => setLang('en')}
                className="segmented-item px-3 h-7 text-[0.8125rem] select-none"
                aria-pressed={lang === 'en'}
              >
                原文
              </button>
            </div>
          </div>
        </div>

        {/* Active Repository Banner with Quick Copy */}
        {selectedRepoObj && (
          <div className="glass-surface rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-[0.875rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {selectedRepoObj.name}
                {selectedRepoObj.description && (
                  <span className="font-normal ml-2" style={{ color: 'var(--text-secondary)' }}>
                    {selectedRepoObj.description}
                  </span>
                )}
              </div>
              <code
                id={activeRepoUrlId}
                className="block text-[0.8125rem] mt-1 truncate select-all"
                style={{ color: 'var(--text-muted)' }}
              >
                {selectedRepoObj.url}
              </code>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <CopyButton
                targetId={activeRepoUrlId}
                label="复制订阅链接"
                className="glass-pill px-3.5 h-8 rounded-full text-[0.8125rem] font-medium"
              />
            </div>
          </div>
        )}
      </nav>

      {/* Plugin Grid / Loading / Error / Empty States */}
      {loading ? (
        <div className="plugin-grid" aria-busy="true" aria-label="正在加载插件列表">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div key={idx} className="glass-surface rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="skeleton w-11 h-11 rounded-xl flex-shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="skeleton h-4 w-3/5 rounded-md" />
                  <div className="skeleton h-3 w-2/5 rounded-md" />
                </div>
              </div>
              <div className="skeleton h-3.5 w-full rounded-md" />
              <div className="skeleton h-3.5 w-4/5 rounded-md" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="glass-surface rounded-2xl p-8 text-center">
          <p className="text-[0.9375rem] font-semibold mt-0 mb-1.5" style={{ color: 'var(--text-primary)' }}>
            插件目录加载失败
          </p>
          <p className="text-[0.875rem] mt-0 mb-4" style={{ color: 'var(--text-muted)' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={reload}
            className="glass-btn-primary px-5 h-9 rounded-full text-[0.875rem]"
          >
            重试加载
          </button>
        </div>
      ) : filteredPlugins.length === 0 ? (
        <div className="glass-surface rounded-2xl p-10 text-center">
          {activeApi === 'current' && hiddenOutdatedCount > 0 ? (
            <>
              <p className="text-[0.9375rem] font-semibold mt-0 mb-1.5" style={{ color: 'var(--text-primary)' }}>
                当前 API 下没有匹配的插件
              </p>
              <p className="text-[0.875rem] mt-0 mb-4" style={{ color: 'var(--text-muted)' }}>
                另有 {hiddenOutdatedCount} 款匹配插件的 Dalamud API 已过时（低于 API {currentApiLevel}），默认已隐藏。
              </p>
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setActiveApi('all')}
                  className="glass-btn-primary px-5 h-9 rounded-full text-[0.875rem]"
                >
                  显示过时 API 插件
                </button>
                {hasNonApiFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="glass-pill px-4 h-9 rounded-full text-[0.875rem] font-medium"
                  >
                    重置筛选
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-[0.9375rem] font-semibold mt-0 mb-1.5" style={{ color: 'var(--text-primary)' }}>
                没有找到匹配的插件
              </p>
              <p className="text-[0.875rem] mt-0 mb-4" style={{ color: 'var(--text-muted)' }}>
                试试更换关键词，或者清空分类与仓库筛选条件。
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="glass-btn-primary px-5 h-9 rounded-full text-[0.875rem]"
              >
                查看全部插件
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <section aria-label="插件列表" className="plugin-grid">
            {visiblePlugins.map(plugin => (
              <PluginCard
                key={plugin.id}
                plugin={plugin}
                activeRepo={activeRepo}
                activeApi={activeApi}
                currentApiLevel={currentApiLevel}
                categoryLabel={categoryMap.get(plugin.category) || '其他插件'}
                lang={lang}
                onSelect={setSelectedPlugin}
              />
            ))}
          </section>

          {remainingCount > 0 && (
            <div className="mt-6 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                className="glass-pill px-5 h-10 rounded-full text-[0.875rem] font-medium"
              >
                加载更多（剩余 {remainingCount} 款）
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredPlugins.length)}
                className="glass-pill px-4 h-10 rounded-full text-[0.8125rem] font-medium"
              >
                显示全部
              </button>
            </div>
          )}
        </>
      )}

      <PluginDetailModal
        plugin={selectedPlugin}
        preferredRepoId={activeRepo !== 'all' ? activeRepo : null}
        currentApiLevel={currentApiLevel}
        categoryLabel={selectedPlugin ? categoryMap.get(selectedPlugin.category) || '其他插件' : ''}
        defaultLang={lang}
        onClose={() => setSelectedPlugin(null)}
      />

      <RepoSourcesModal
        open={showReposModal}
        repos={repos}
        updatedAt={catalog?.updatedAt}
        onSelectRepo={repoId => setActiveRepo(repoId)}
        onClose={() => setShowReposModal(false)}
      />
    </div>
  )
}
