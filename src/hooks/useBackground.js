import { useState, useEffect, useCallback } from 'react'

const SETTINGS_KEY   = 'ff14navi-bg-settings'
const BING_CACHE_KEY = 'ff14navi-bing-cache'
const IDB_NAME       = 'ff14navi-bg-db'
const IDB_STORE      = 'wallpapers'
const IDB_KEY        = 'custom-local'

export const DEFAULT_BG_SETTINGS = {
  mode: 'default',     // 'default' | 'bing' | 'custom'
  customType: 'url',   // 'url' | 'local'
  customUrl: '',
  customFileName: '',
  bingIdx: 0,          // 0 = today, 1..7 = previous days
  blur: 4,             // px (0..24)
  dim: 36,             // % (0..75)
}

function getTodayStamp() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_BG_SETTINGS
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULT_BG_SETTINGS,
      ...parsed,
      mode: ['default', 'bing', 'custom'].includes(parsed.mode) ? parsed.mode : 'default',
      customType: parsed.customType === 'local' ? 'local' : 'url',
      bingIdx: Number.isFinite(parsed.bingIdx) ? Math.max(0, Math.min(7, parsed.bingIdx)) : 0,
      blur: Number.isFinite(parsed.blur) ? Math.max(0, Math.min(24, parsed.blur)) : DEFAULT_BG_SETTINGS.blur,
      dim: Number.isFinite(parsed.dim) ? Math.max(0, Math.min(75, parsed.dim)) : DEFAULT_BG_SETTINGS.dim,
    }
  } catch {
    return DEFAULT_BG_SETTINGS
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {}
}

// ── IndexedDB storage for high-resolution local uploaded wallpapers ──────────
function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function putLocalBlob(blob) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite')
    tx.objectStore(IDB_STORE).put(blob, IDB_KEY)
    tx.oncomplete = () => { db.close(); resolve() }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

async function getLocalBlob() {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly')
    const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
    req.onsuccess = () => { db.close(); resolve(req.result ?? null) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

async function deleteLocalBlob() {
  try {
    const db = await openDb()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onerror = () => { db.close(); reject(tx.error) }
    })
  } catch {}
}

// ── Bing Daily Wallpaper fetcher with local-preview fallback ─────────────────
function readBingCache(idx) {
  try {
    const raw = localStorage.getItem(`${BING_CACHE_KEY}-${idx}`)
    if (!raw) return null
    const cached = JSON.parse(raw)
    if (cached?.day === getTodayStamp() && cached?.url) return cached
  } catch {}
  return null
}

function writeBingCache(idx, meta) {
  try {
    localStorage.setItem(`${BING_CACHE_KEY}-${idx}`, JSON.stringify({ ...meta, day: getTodayStamp() }))
  } catch {}
}

async function fetchBingWallpaper(idx) {
  const cached = readBingCache(idx)
  if (cached) return cached

  // 1. Primary: Cloudflare Pages edge function
  try {
    const res = await fetch(`/bing-wallpaper?idx=${idx}`, { headers: { Accept: 'application/json' } })
    const ct = res.headers.get('content-type') || ''
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json()
      if (data?.url) {
        writeBingCache(idx, data)
        return data
      }
    }
  } catch {}

  // 2. Public CORS-friendly Bing JSON mirror (works in local vite preview/dev)
  try {
    const res = await fetch(
      `https://bing.biturl.top/?resolution=1920&format=json&index=${idx}&mkt=zh-CN`,
      { headers: { Accept: 'application/json' } }
    )
    if (res.ok) {
      const data = await res.json()
      if (data?.url) {
        const normalized = {
          idx,
          url: data.url,
          thumbUrl: data.url,
          title: data.copyright?.split('(')[0]?.trim() || 'Bing 每日壁纸',
          copyright: data.copyright || '',
          startDate: data.start_date || '',
        }
        writeBingCache(idx, normalized)
        return normalized
      }
    }
  } catch {}

  // 3. Final direct image redirect fallback (today's Bing wallpaper)
  return {
    idx,
    url: `https://bing.img.run/1920x1080.php?day=${getTodayStamp()}&idx=${idx}`,
    thumbUrl: `https://bing.img.run/1920x1080.php?day=${getTodayStamp()}&idx=${idx}`,
    title: 'Bing 每日壁纸',
    copyright: 'Bing Daily Wallpaper',
    startDate: getTodayStamp().replaceAll('-', ''),
  }
}

export function useBackground() {
  const [settings, setSettings] = useState(loadSettings)
  const [localObjectUrl, setLocalObjectUrl] = useState(null)
  const [bingMeta, setBingMeta] = useState(() => readBingCache(settings.bingIdx))
  const [bingLoading, setBingLoading] = useState(false)
  const [bingError, setBingError] = useState('')

  const updateSettings = useCallback((patch) => {
    setSettings(prev => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
      saveSettings(next)
      return next
    })
  }, [])

  // Restore locally uploaded image blob from IndexedDB on mount
  useEffect(() => {
    let activeUrl = null
    let cancelled = false
    getLocalBlob()
      .then(blob => {
        if (cancelled || !blob) return
        activeUrl = URL.createObjectURL(blob)
        setLocalObjectUrl(activeUrl)
      })
      .catch(() => {})
    return () => {
      cancelled = true
      if (activeUrl) URL.revokeObjectURL(activeUrl)
    }
  }, [])

  // Fetch Bing daily wallpaper whenever mode is 'bing' or bingIdx changes
  useEffect(() => {
    if (settings.mode !== 'bing') return undefined
    let cancelled = false
    setBingLoading(true)
    setBingError('')
    fetchBingWallpaper(settings.bingIdx)
      .then(meta => {
        if (cancelled) return
        setBingMeta(meta)
        setBingLoading(false)
      })
      .catch(err => {
        if (cancelled) return
        setBingError(err.message || '无法加载 Bing 壁纸')
        setBingLoading(false)
      })
    return () => { cancelled = true }
  }, [settings.mode, settings.bingIdx])

  const uploadLocalImage = useCallback(async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      throw new Error('请选择有效的图片文件（JPG / PNG / WebP）')
    }
    if (file.size > 15 * 1024 * 1024) {
      throw new Error('图片体积请控制在 15 MB 以内')
    }
    await putLocalBlob(file)
    setLocalObjectUrl(prev => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(file)
    })
    updateSettings({
      mode: 'custom',
      customType: 'local',
      customFileName: file.name,
    })
  }, [updateSettings])

  const clearLocalImage = useCallback(async () => {
    await deleteLocalBlob()
    setLocalObjectUrl(prev => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    updateSettings(prev => ({
      ...prev,
      customFileName: '',
      customType: prev.customUrl ? 'url' : 'url',
      mode: prev.customUrl ? prev.mode : 'default',
    }))
  }, [updateSettings])

  const setCustomUrl = useCallback((url) => {
    updateSettings({
      mode: 'custom',
      customType: 'url',
      customUrl: url,
    })
  }, [updateSettings])

  const resetVisualParams = useCallback(() => {
    updateSettings({ blur: DEFAULT_BG_SETTINGS.blur, dim: DEFAULT_BG_SETTINGS.dim })
  }, [updateSettings])

  const activeImageUrl =
    settings.mode === 'bing'
      ? bingMeta?.url || ''
      : settings.mode === 'custom'
        ? (settings.customType === 'local' ? (localObjectUrl || '') : settings.customUrl)
        : ''

  const hasPhotoWallpaper = Boolean(activeImageUrl)

  // Reflect wallpaper presence on <html> so glass surfaces adapt smoothly over photographs
  useEffect(() => {
    document.documentElement.classList.toggle('has-wallpaper', hasPhotoWallpaper)
  }, [hasPhotoWallpaper])

  return {
    settings,
    updateSettings,
    activeImageUrl,
    hasPhotoWallpaper,
    localObjectUrl,
    bingMeta,
    bingLoading,
    bingError,
    uploadLocalImage,
    clearLocalImage,
    setCustomUrl,
    resetVisualParams,
  }
}
