import { useState, useRef, useEffect, useId } from 'react'
import { useScrollFade, scrollTabIntoView } from '../hooks/useScrollFade'

const STORAGE_KEY = 'ff14navi-search-mode'

const MODES = [
  { id: 'wiki',   label: '中文维基',    icon: '📖', placeholder: '搜索维基攻略、任务或副本…' },
  { id: 'item',   label: '物品搜索',    icon: '🔮', placeholder: '搜索物品名称或配方…' },
  { id: 'nga',    label: 'NGA 艾欧泽亚', icon: '📋', placeholder: '在 NGA FF14 板块搜索…' },
  { id: 'google', label: 'Google',      icon: '🌐', placeholder: '使用 Google 搜索…' },
  { id: 'bing',   label: 'Bing',        icon: '🔷', placeholder: '使用 Bing 搜索…' },
  { id: 'baidu',  label: '百度',        icon: '🔵', placeholder: '使用百度搜索…' },
]

const SEARCH_URL = {
  wiki:   q => `https://ff14.huijiwiki.com/index.php?title=%E7%89%B9%E6%AE%8A:%E6%90%9C%E7%B4%A2&profile=default&search=${encodeURIComponent(q)}&sort=just_match`,
  item:   q => `https://ff14.huijiwiki.com/wiki/ItemSearch?name=${encodeURIComponent(q)}`,
  nga:    q => `https://nga.178.com/thread.php?key=${encodeURIComponent(q)}&fid=-362960&content=4`,
  google: q => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  bing:   q => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  baidu:  q => `https://www.baidu.com/s?wd=${encodeURIComponent(q)}`,
}

function loadMode() {
  const saved = localStorage.getItem(STORAGE_KEY)
  return MODES.some(m => m.id === saved) ? saved : 'wiki'
}

export default function SearchBar({ active = true }) {
  const [mode,  setModeState] = useState(loadMode)
  const [query, setQuery]     = useState('')
  const inputRef = useRef(null)
  const railRef  = useRef(null)
  const inputId  = useId()
  const current  = MODES.find(m => m.id === mode) ?? MODES[0]

  useScrollFade(railRef, mode)

  // Press "/" outside editable fields to jump straight to search
  useEffect(() => {
    if (!active) return undefined
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  const setMode = (id, btnEl) => {
    setModeState(id)
    localStorage.setItem(STORAGE_KEY, id)
    scrollTabIntoView(btnEl)
    inputRef.current?.focus()
  }

  const doSearch = (q) => {
    if (!q.trim()) return
    window.open(SEARCH_URL[mode](q.trim()), '_blank', 'noopener,noreferrer')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    doSearch(query)
  }

  const handleKeyDown = (e) => {
    if (e.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') {
      setQuery('')
      inputRef.current?.blur()
    }
  }

  return (
    <section aria-label="快捷搜索" className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-5">
      <div className="max-w-3xl mx-auto">
        {/* Engine pill selector with horizontal scroll-fade affordance */}
        <div
          ref={railRef}
          role="tablist"
          aria-label="搜索引擎"
          className="scroll-fade-x flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-2.5 sm:justify-center"
        >
          {MODES.map(m => {
            const active = mode === m.id
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active}
                onClick={e => setMode(m.id, e.currentTarget)}
                className="glass-pill flex-shrink-0 px-3.5 py-1.5 rounded-full text-[0.8125rem] font-medium select-none"
              >
                {m.label}
              </button>
            )
          })}
        </div>

        {/* Frosted Glass Command Input */}
        <form onSubmit={handleSubmit} className="search-command rounded-full p-1.5 pl-4 flex items-center gap-2">
          <span
            key={current.id}
            className="icon-spring-in text-[1rem] leading-none flex-shrink-0 select-none"
            aria-hidden="true"
          >
            {current.icon}
          </span>

          <label htmlFor={inputId} className="sr-only">
            在{current.label}中搜索
          </label>
          <input
            id={inputId}
            ref={inputRef}
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={current.placeholder}
            className="flex-1 min-w-0 py-2 text-[0.9375rem] bg-transparent outline-none"
            style={{ color: 'var(--text-primary)' }}
          />

          {query ? (
            <button
              type="button"
              onClick={() => { setQuery(''); inputRef.current?.focus() }}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center flex-shrink-0 hover:bg-[var(--glass-control)]"
              style={{ color: 'var(--text-muted)', transition: 'background-color 0.15s var(--ease-out)' }}
              aria-label="清空搜索内容"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          ) : (
            <kbd
              className="hidden sm:inline-flex items-center justify-center px-2 h-6 rounded-md text-[0.8125rem] font-medium flex-shrink-0 select-none"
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

          <button
            type="submit"
            className="glass-btn-primary flex-shrink-0 px-5 py-2 rounded-full text-[0.875rem]"
          >
            搜索
          </button>
        </form>
      </div>
    </section>
  )
}
