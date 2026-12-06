import { useRef } from 'react'
import { useScrollFade, scrollTabIntoView } from '../hooks/useScrollFade'

function ColIcon({ n }) {
  return (
    <svg width="15" height="13" viewBox="0 0 16 14" fill="currentColor" aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => {
        const w = (16 - (n - 1) * 2) / n
        const x = i * (w + 2)
        return <rect key={i} x={x} y={0} width={w} height={14} rx={1.5} />
      })}
    </svg>
  )
}

function SortIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 16 4 4 4-4M7 20V4M21 8l-4-4-4 4M17 4v16" />
    </svg>
  )
}

function AlphaSortIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 16 7 20 11 16M7 20V4" />
      <path d="M15 4h5l-5 6h5" />
      <path d="M15 20v-4a2 2 0 0 1 4 0v4M15 18h4" />
    </svg>
  )
}

export default function TabNav({
  tabs,
  activeTab,
  setActiveTab,
  columnCount,
  setColumnCount,
  isSorting,
  setIsSorting,
  onResetCatOrder,
  linkSort,
  onToggleLinkSort,
  totalLinks,
}) {
  const railRef = useRef(null)
  useScrollFade(railRef, activeTab)

  return (
    <nav aria-label="资源分类与视图控制" className="max-w-7xl mx-auto px-4 sm:px-6 mb-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        {/* Category pill tabs with horizontal scroll-fade affordance */}
        <div
          ref={railRef}
          role="tablist"
          aria-label="资源分类"
          className="scroll-fade-x flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5 flex-1 min-w-0"
        >
          {tabs.map(tab => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active}
                onClick={e => {
                  setActiveTab(tab.id)
                  scrollTabIntoView(e.currentTarget)
                }}
                className="glass-pill flex-shrink-0 inline-flex items-center gap-1.5 px-4 h-9 rounded-full text-[0.875rem] font-medium select-none"
              >
                {tab.emoji && (
                  <span className="text-[0.9375rem] leading-none" aria-hidden="true">{tab.emoji}</span>
                )}
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Layout & sorting segmented controls (paired with mobile link count for balanced row alignment) */}
        <div className="flex items-center justify-between sm:justify-end gap-2 flex-shrink-0 w-full sm:w-auto">
          {typeof totalLinks === 'number' && (
            <span
              className="sm:hidden tabular-nums text-[0.8125rem] font-medium pl-1"
              style={{ color: 'var(--text-muted)' }}
            >
              共 {totalLinks} 项导航
            </span>
          )}
          <div className="segmented-group">
            {/* Desktop column count switcher */}
            <div className="hidden md:contents">
              {isSorting ? (
                <button
                  type="button"
                  onClick={onResetCatOrder}
                  className="segmented-item px-3 h-7 text-[0.8125rem] select-none"
                  title="重置分类顺序"
                >
                  重置顺序
                </button>
              ) : (
                [1, 2, 3, 4].map(n => (
                  <button
                    key={n}
                    type="button"
                    data-active={columnCount === n}
                    onClick={() => setColumnCount(n)}
                    className="segmented-item w-8 h-7 inline-flex items-center justify-center"
                    title={`${n} 栏布局`}
                    aria-label={`${n} 栏布局`}
                    aria-pressed={columnCount === n}
                  >
                    <ColIcon n={n} />
                  </button>
                ))
              )}

              <span className="w-px h-4 mx-0.5 flex-shrink-0" style={{ background: 'var(--glass-border)' }} aria-hidden="true" />
            </div>

            {/* Category reorder mode */}
            <button
              type="button"
              data-active={isSorting}
              onClick={() => setIsSorting(v => !v)}
              className="segmented-item h-7 px-2.5 inline-flex items-center gap-1.5 text-[0.8125rem] select-none"
              title={isSorting ? '退出分类排序' : '调整分类顺序'}
              aria-label={isSorting ? '退出分类排序' : '调整分类顺序'}
              aria-pressed={isSorting}
            >
              <SortIcon />
              <span className="sm:hidden md:inline">{isSorting ? '完成' : '排序'}</span>
            </button>

            <span className="w-px h-4 mx-0.5 flex-shrink-0" style={{ background: 'var(--glass-border)' }} aria-hidden="true" />

            {/* Alpha link sort toggle */}
            <button
              type="button"
              data-active={linkSort === 'alpha'}
              onClick={onToggleLinkSort}
              className="segmented-item w-8 h-7 inline-flex items-center justify-center"
              title={linkSort === 'alpha' ? '当前：字母排序（点击恢复默认）' : '切换为字母排序'}
              aria-label="切换链接排序方式"
              aria-pressed={linkSort === 'alpha'}
            >
              <AlphaSortIcon />
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
