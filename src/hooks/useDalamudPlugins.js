import { useState, useEffect, useCallback } from 'react'

const CATALOG_URL = '/data/dalamud-plugins.json'
let cachedCatalog = null
let inflightPromise = null

export function preloadDalamudPlugins() {
  if (cachedCatalog) return Promise.resolve(cachedCatalog)
  if (!inflightPromise) {
    inflightPromise = fetch(CATALOG_URL)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(data => {
        cachedCatalog = data
        return data
      })
      .catch(() => null)
      .finally(() => {
        inflightPromise = null
      })
  }
  return inflightPromise
}

export function useDalamudPlugins() {
  const [catalog, setCatalog] = useState(cachedCatalog)
  const [loading, setLoading] = useState(!cachedCatalog)
  const [error, setError] = useState(null)

  const load = useCallback(async (force = false) => {
    if (cachedCatalog && !force) {
      setCatalog(cachedCatalog)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const url = force ? `${CATALOG_URL}?t=${Date.now()}` : CATALOG_URL
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      cachedCatalog = data
      setCatalog(data)
    } catch (err) {
      setError(err?.message || '加载插件数据失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(false)
  }, [load])

  return { catalog, loading, error, reload: () => load(true) }
}
