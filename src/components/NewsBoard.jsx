import { useState, useEffect, useCallback } from 'react'

const FEEDS = {
  cn:  { label: '国服',   path: '/rss?feed=cn' },
  int: { label: '国际服', path: '/rss?feed=int' },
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
    <div className="glass-surface rounded-[1.35rem] overflow-hidden h-full flex flex-col min-h-[220px]">
      {/* Header + Segmented Switcher */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-3"
        style={{ borderBottom: '1px solid var(--glass-border)' }}
      >
        <h2 className="text-[0.875rem] font-semibold m-0" style={{ color: 'var(--text-primary)' }}>
          游戏公告
        </h2>
        <div className="segmented-group" role="tablist" aria-label="公告区服">
          {Object.entries(FEEDS).map(([key, { label }]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={server === key}
              data-active={server === key}
              onClick={() => setServer(key)}
              className="segmented-item px-2.5 py-1 text-[0.8125rem] select-none"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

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

      {/* Error */}
      {!loading && error && (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 py-6 text-center">
          <span className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
            公告暂不可用
          </span>
          <button
            type="button"
            onClick={fetchFeed}
            className="glass-pill px-4 py-1.5 rounded-full text-[0.8125rem] font-medium"
          >
            重新加载
          </button>
        </div>
      )}

      {/* Items */}
      {!loading && !error && (
        <ul className="flex-1 flex flex-col m-0 p-0 list-none">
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
                className="flex flex-col flex-1 justify-center px-4 py-3 gap-1 w-full min-w-0 hover:bg-[var(--glass-control)]"
                style={{ transition: 'background-color 0.16s var(--ease-out)' }}
              >
                <span
                  className="text-[0.875rem] leading-snug line-clamp-2 font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.title}
                </span>
                <span className="tabular-nums text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                  {item.dateStr}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  if (noWrap) return board
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-6">{board}</div>
}
