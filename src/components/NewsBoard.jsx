import { useState, useEffect, useCallback } from 'react'

const FEEDS = {
  cn:  { label: '国服',   path: '/rss?feed=cn',  fallbackUrl: 'https://ff.web.sdo.com/web8/index.html#/newstab/newslist' },
  int: { label: '国际服', path: '/rss?feed=int', fallbackUrl: 'https://jp.finalfantasyxiv.com/lodestone/news/' },
}

const CN_NEWS_LIST = 'https://ff.web.sdo.com/web8/index.html#/newstab/newslist'

const get = (el, tag) => el.getElementsByTagName(tag)[0]?.textContent?.trim() || ''

function fixLink(url) {
  if (!url?.startsWith('http')) return ''
  url = url.replace('https://ff.sdo.com/web8/', 'https://ff.web.sdo.com/web8/')
  const m = url.match(/^(https:\/\/ff\.web\.sdo\.com\/web8\/)(\d+)$/)
  return m ? `${m[1]}index.html#/newstab/newscont/${m[2]}` : url
}

function parseRSS(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('RSS 解析失败')
  return [...doc.getElementsByTagName('item')].slice(0, 3).map(item => {
    const title   = get(item, 'title')
    const linkEl  = item.getElementsByTagName('link')[0]
    const rawLink = linkEl?.textContent?.trim() || linkEl?.getAttribute('href') || get(item, 'guid')
    const link    = fixLink(rawLink) || CN_NEWS_LIST
    const pubDate = get(item, 'pubDate')
    const date    = pubDate ? new Date(pubDate) : null
    const dateStr = date && !isNaN(date)
      ? `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
      : ''
    return { title, link, dateStr }
  })
}

export default function NewsBoard({ noWrap = false }) {
  const [server,  setServer]  = useState('cn')
  const [items,   setItems]   = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const fetchFeed = useCallback(() => {
    setLoading(true)
    setError(null)
    fetch(FEEDS[server].path)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text() })
      .then(xml => { setItems(parseRSS(xml)); setLoading(false) })
      .catch(e  => { setError(e.message);     setLoading(false) })
  }, [server])

  useEffect(() => { fetchFeed() }, [fetchFeed])

  const board = (
    <article className="glass-surface rounded-[1.35rem] overflow-hidden h-full flex flex-col min-h-[220px]" aria-label="游戏公告">
      {/* Header + Segmented Switcher */}
      <header
        className="flex items-center justify-between gap-2 px-4 py-3"
        style={{ borderBottom: '1px solid var(--glass-border)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: 'var(--accent)', boxShadow: '0 0 8px var(--accent-glow)' }}
            aria-hidden="true"
          />
          <h2 className="text-[0.875rem] font-semibold m-0 truncate" style={{ color: 'var(--text-primary)' }}>
            游戏公告
          </h2>
        </div>
        <div className="segmented-group flex-shrink-0" role="tablist" aria-label="公告区服">
          {Object.entries(FEEDS).map(([key, { label }]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={server === key}
              data-active={server === key}
              onClick={() => setServer(key)}
              className="segmented-item px-2.5 py-0.5 text-[0.8125rem] select-none"
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Loading skeleton */}
      {loading && (
        <div className="flex-1 flex flex-col" aria-busy="true" aria-label="正在加载游戏公告">
          {[78, 62, 70].map((w, i) => (
            <div
              key={i}
              className="flex-1 flex flex-col justify-center px-4 py-3"
              style={{ borderBottom: i < 2 ? '1px solid var(--glass-border)' : 'none' }}
            >
              <div className="skeleton rounded-md mb-2" style={{ height: '14px', width: `${w}%` }} />
              <div className="skeleton rounded-md" style={{ height: '12px', width: '68px' }} />
            </div>
          ))}
        </div>
      )}

      {/* Error / Offline fallback */}
      {!loading && error && (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 py-6 text-center">
          <span
            className="w-10 h-10 rounded-2xl inline-flex items-center justify-center"
            style={{
              background: 'var(--glass-inset)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-muted)',
            }}
            aria-hidden="true"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 11a9 9 0 0 1 9 9" />
              <path d="M4 4a16 16 0 0 1 16 16" />
              <circle cx="5" cy="19" r="1" />
            </svg>
          </span>
          <span className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
            实时公告暂不可用
          </span>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <button
              type="button"
              onClick={fetchFeed}
              className="glass-pill px-3.5 py-1.5 rounded-full text-[0.8125rem] font-medium"
            >
              重新加载
            </button>
            <a
              href={FEEDS[server].fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[0.8125rem] font-medium hover:underline px-2 py-1"
              style={{ color: 'var(--accent-strong)' }}
            >
              官网公告 ↗
            </a>
          </div>
        </div>
      )}

      {/* Items */}
      {!loading && !error && (
        <ul key={server} className="stagger-grid flex-1 flex flex-col m-0 p-0 list-none">
          {items.map((item, i) => (
            <li
              key={i}
              className="flex-1 flex flex-col"
              style={{ borderBottom: i < items.length - 1 ? '1px solid var(--glass-border)' : 'none' }}
            >
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="news-row-link flex flex-1 items-center px-4 py-3 w-full min-w-0 hover:bg-[var(--glass-control)]"
              >
                <div className="news-row-content flex flex-col gap-1 min-w-0 flex-1">
                  <span
                    className="text-[0.875rem] leading-snug line-clamp-2 font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.title}
                  </span>
                  <span className="tabular-nums text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                    {item.dateStr}
                  </span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  )

  if (noWrap) return board
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-6">{board}</div>
}
