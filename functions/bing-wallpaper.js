// Edge-cached proxy for Bing Daily Wallpaper metadata (supports idx=0..7).
const BING_HOSTS = [
  'https://cn.bing.com',
  'https://www.bing.com',
]

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

const UA = 'ff14navi-wallpaper/1.0 (+https://github.com/zhui-zi/ff14navi)'
const CACHE_TTL = 3600

function jsonResponse(payload, status = 200, extra = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 ? `public, s-maxage=${CACHE_TTL}, max-age=1800` : 'no-store',
      ...extra,
    },
  })
}

export async function onRequest(context) {
  if (context.request.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (context.request.method !== 'GET') return jsonResponse({ error: 'Method Not Allowed' }, 405)

  const url = new URL(context.request.url)
  const rawIdx = parseInt(url.searchParams.get('idx') ?? '0', 10)
  const idx = Number.isFinite(rawIdx) ? Math.max(0, Math.min(7, rawIdx)) : 0
  const mkt = url.searchParams.get('mkt') || 'zh-CN'

  const cache = typeof caches === 'undefined' || !caches.default ? null : caches.default
  const cacheKey = new Request(new URL(`/bing-wallpaper?idx=${idx}&mkt=${encodeURIComponent(mkt)}&v=1`, url), { method: 'GET' })
  const cached = cache ? await cache.match(cacheKey) : null
  if (cached) return cached

  let lastError = 'no upstream attempted'
  for (const host of BING_HOSTS) {
    try {
      const apiUrl = `${host}/HPImageArchive.aspx?format=js&idx=${idx}&n=1&mkt=${encodeURIComponent(mkt)}`
      const res = await fetch(apiUrl, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(7000),
      })
      if (!res.ok) throw new Error(`${host} HTTP ${res.status}`)
      const data = await res.json()
      const img = data?.images?.[0]
      if (!img?.urlbase && !img?.url) throw new Error('empty Bing response')

      const base = img.urlbase
        ? `${host}${img.urlbase}`
        : `${host}${img.url.replace(/_[0-9]+x[0-9]+\.jpg.*$/, '')}`

      const payload = {
        idx,
        url: `${base}_1920x1080.jpg`,
        uhdUrl: `${base}_UHD.jpg`,
        thumbUrl: `${base}_800x480.jpg`,
        title: img.title || 'Bing 每日壁纸',
        copyright: img.copyright || '',
        startDate: img.startdate || '',
      }
      const response = jsonResponse(payload, 200, { 'X-Wallpaper-Source': host })
      if (cache) await cache.put(cacheKey, response.clone())
      return response
    } catch (err) {
      lastError = err.message
    }
  }

  return jsonResponse({ error: `Bing 壁纸暂不可用：${lastError}` }, 502)
}
