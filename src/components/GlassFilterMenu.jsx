import { useState, useRef, useEffect, useId, useMemo } from 'react'

export default function GlassFilterMenu({
  label,
  value,
  defaultValue = 'all',
  resetLabel = '恢复全部',
  options,
  onChange,
  icon,
  searchable = false,
  searchPlaceholder = '搜索…',
  align = 'left',
  menuWidth = '15rem',
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const searchRef = useRef(null)
  const listId = useId()
  const searchId = useId()

  const activeOption = useMemo(
    () => options.find(opt => opt.value === value) || options[0],
    [options, value],
  )
  const isFiltered = value !== defaultValue

  useEffect(() => {
    if (!open) {
      setQuery('')
      return undefined
    }
    if (searchable) {
      requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }))
    }
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, searchable])

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(opt =>
      `${opt.label} ${opt.searchText || ''}`.toLowerCase().includes(q),
    )
  }, [options, query])

  const handleSelect = (nextValue) => {
    onChange(nextValue)
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div ref={rootRef} className="relative inline-flex" style={{ zIndex: open ? 45 : undefined }}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(v => !v)}
        data-active={isFiltered || open}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}：${activeOption?.label || ''}`}
        className="glass-pill h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-[0.8125rem] font-medium select-none max-w-[14rem]"
      >
        {icon && (
          <span className="inline-flex items-center justify-center flex-shrink-0" style={{ color: isFiltered ? 'var(--accent)' : 'var(--text-muted)' }} aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="truncate leading-none">
          {activeOption?.shortLabel || activeOption?.label}
        </span>
        {typeof activeOption?.count === 'number' && (
          <span className="tabular-nums text-[0.75rem] leading-none flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
            {activeOption.count}
          </span>
        )}
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="flex-shrink-0"
          style={{
            color: 'var(--text-muted)',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.24s var(--ease-out)',
          }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div
        id={listId}
        role="listbox"
        aria-label={label}
        aria-hidden={!open}
        inert={open ? undefined : ''}
        className="glass-filter-popover glass-shell rounded-2xl p-2"
        data-open={open}
        style={{
          [align === 'right' ? 'right' : 'left']: 0,
          width: `min(calc(100vw - 2rem), ${menuWidth})`,
          transformOrigin: align === 'right' ? 'top right' : 'top left',
        }}
      >
        <div className="px-2 py-1 flex items-center justify-between gap-2">
          <span className="text-[0.75rem] font-medium" style={{ color: 'var(--text-muted)' }}>
            {label}
          </span>
          {isFiltered && (
            <button
              type="button"
              onClick={() => handleSelect(defaultValue)}
              className="text-[0.75rem] font-medium hover:text-[var(--text-primary)]"
              style={{ color: 'var(--accent)', transition: 'color 0.15s var(--ease-out)' }}
            >
              {resetLabel}
            </button>
          )}
        </div>

        {searchable && (
          <div className="px-1 pt-1 pb-1.5">
            <label htmlFor={searchId} className="sr-only">
              {searchPlaceholder}
            </label>
            <input
              id={searchId}
              ref={searchRef}
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="glass-inset glass-input w-full px-3 py-1.5 rounded-xl text-[0.8125rem]"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        )}

        <div className="glass-filter-list flex flex-col gap-0.5 mt-0.5 max-h-64 overflow-y-auto overscroll-contain">
          {filteredOptions.length === 0 ? (
            <div className="px-2.5 py-4 text-center text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
              无匹配项
            </div>
          ) : (
            filteredOptions.map(opt => {
              const selected = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-selected={selected}
                  onClick={() => handleSelect(opt.value)}
                  className="glass-filter-option flex items-center justify-between gap-2 w-full px-2.5 py-1.5 rounded-xl text-left text-[0.8125rem] font-medium"
                >
                  <span className="truncate">{opt.label}</span>
                  <span className="inline-flex items-center gap-1.5 flex-shrink-0">
                    {typeof opt.count === 'number' && (
                      <span className="tabular-nums text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
                        {opt.count}
                      </span>
                    )}
                    {selected && (
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ color: 'var(--accent)' }}
                        aria-hidden="true"
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
