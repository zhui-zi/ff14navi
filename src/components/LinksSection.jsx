import { useMemo, useState, useCallback, useEffect } from 'react'
import { categories } from '../data/links'
import LinkChip from './LinkChip'

function CustomChip({ link, onDelete, editMode }) {
  const styleKey = link.style || 'basic'
  const styleClass = `chip-${styleKey}`

  return (
    <div className="inline-flex items-center gap-1">
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`link-chip ${styleClass} inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[0.875rem] font-medium leading-tight`}
      >
        {styleKey !== 'basic' && <span className="chip-dot" aria-hidden="true" />}
        <span>{link.name}</span>
      </a>
      {editMode && (
        <button
          type="button"
          onClick={() => onDelete(link.id)}
          className="w-6 h-6 inline-flex items-center justify-center rounded-full flex-shrink-0 hover:bg-red-500/20"
          style={{
            background: 'var(--glass-control)',
            border: '1px solid var(--glass-border)',
            color: 'var(--status-danger)',
            transition: 'background-color 0.15s var(--ease-out)',
          }}
          aria-label={`删除 ${link.name}`}
          title="删除此链接"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  )
}

function SortButtons({ isFirst, isLast, onMoveUp, onMoveDown }) {
  return (
    <div className="flex gap-1.5 ml-auto flex-shrink-0">
      <button
        type="button"
        onClick={onMoveUp}
        disabled={isFirst}
        className="glass-icon-btn w-7 h-7 disabled:opacity-25 disabled:pointer-events-none"
        title="上移分类"
        aria-label="上移分类"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m18 15-6-6-6 6" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onMoveDown}
        disabled={isLast}
        className="glass-icon-btn w-7 h-7 disabled:opacity-25 disabled:pointer-events-none"
        title="下移分类"
        aria-label="下移分类"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
  )
}

function CategoryBlock({
  cat,
  isCustom,
  customLinks,
  onDeleteCustomLink,
  onOpenAddModal,
  isSorting,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  linkSort,
}) {
  const [editMode, setEditMode] = useState(false)

  useEffect(() => {
    if (isSorting || customLinks?.length === 0) setEditMode(false)
  }, [isSorting, customLinks?.length])

  if (isCustom) {
    return (
      <section className="category-block" aria-label="我的收藏">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-[1rem] font-semibold m-0 tracking-tight" style={{ color: 'var(--text-primary)' }}>
              我的收藏
            </h2>
            {customLinks.length > 0 && (
              <span className="tabular-nums text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                {customLinks.length}
              </span>
            )}
          </div>

          {isSorting ? (
            <span className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
              固定置顶
            </span>
          ) : (
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {customLinks.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEditMode(v => !v)}
                  data-active={editMode}
                  className="glass-pill px-3 h-8 rounded-full text-[0.8125rem] font-medium select-none"
                >
                  {editMode ? '完成' : '管理'}
                </button>
              )}
              {!editMode && (
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="glass-btn-primary inline-flex items-center gap-1 px-3.5 h-8 rounded-full text-[0.8125rem]"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span>添加</span>
                </button>
              )}
            </div>
          )}
        </div>

        {customLinks.length === 0 ? (
          <p className="text-[0.875rem] m-0 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            点击右上角「添加」收藏常用网站，所有数据仅保存在本地浏览器。
          </p>
        ) : (
          <div className="flex flex-wrap gap-2" style={isSorting ? { opacity: 0.4, pointerEvents: 'none' } : undefined}>
            {(linkSort === 'alpha'
              ? [...customLinks].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
              : customLinks
            ).map(link => (
              <CustomChip key={link.id} link={link} onDelete={onDeleteCustomLink} editMode={editMode} />
            ))}
          </div>
        )}
      </section>
    )
  }

  const links = linkSort === 'alpha'
    ? [...cat.links].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    : cat.links
  if (links.length === 0) return null

  return (
    <section
      className="category-block"
      aria-label={cat.name}
      style={isSorting ? { borderStyle: 'dashed', borderColor: 'var(--accent-border)' } : undefined}
    >
      <div className="flex items-center gap-2 mb-3.5">
        {isSorting && (
          <span className="text-base leading-none select-none flex-shrink-0" style={{ color: 'var(--text-muted)' }} aria-hidden="true">
            ⠿
          </span>
        )}
        <h2 className="text-[1rem] font-semibold m-0 tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {cat.name}
        </h2>
        <span className="tabular-nums text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
          {links.length}
        </span>
        {isSorting && (
          <SortButtons
            isFirst={isFirst}
            isLast={isLast}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2" style={isSorting ? { opacity: 0.4, pointerEvents: 'none' } : undefined}>
        {links.map((link, i) => (
          <LinkChip key={`${link.name}-${link.url}-${i}`} link={link} />
        ))}
      </div>
    </section>
  )
}

export default function LinksSection({
  activeTab,
  customLinks,
  onDeleteCustomLink,
  columnCount,
  onOpenAddModal,
  catOrder,
  setCatOrder,
  isSorting,
  linkSort,
}) {
  const visibleCats = useMemo(() => {
    const cats = activeTab !== 'all'
      ? categories.filter(c => c.tab === activeTab)
      : categories
    return [...cats].sort((a, b) => {
      const ai = catOrder.indexOf(a.id)
      const bi = catOrder.indexOf(b.id)
      if (ai === -1 && bi === -1) return 0
      if (ai === -1) return 1
      if (bi === -1) return -1
      return ai - bi
    })
  }, [activeTab, catOrder])

  const handleMove = useCallback((catId, dir) => {
    const idx = visibleCats.findIndex(c => c.id === catId)
    if (idx < 0) return
    const neighborIdx = idx + dir
    if (neighborIdx < 0 || neighborIdx >= visibleCats.length) return
    const neighborId = visibleCats[neighborIdx].id
    setCatOrder(prev => {
      const order = [...prev]
      const ai = order.indexOf(catId)
      const bi = order.indexOf(neighborId)
      if (ai >= 0 && bi >= 0) [order[ai], order[bi]] = [order[bi], order[ai]]
      return order
    })
  }, [visibleCats, setCatOrder])

  const showCustomSection = activeTab === 'all'
  const effectiveColumns = isSorting ? 1 : columnCount

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <div
        key={activeTab}
        className="columns-layout stagger-grid"
        style={{ columns: effectiveColumns, '--cols': effectiveColumns }}
      >
        {showCustomSection && (
          <CategoryBlock
            isCustom
            customLinks={customLinks}
            onDeleteCustomLink={onDeleteCustomLink}
            onOpenAddModal={onOpenAddModal}
            isSorting={isSorting}
            linkSort={linkSort}
          />
        )}
        {visibleCats.map((cat, idx) => (
          <CategoryBlock
            key={cat.id}
            cat={cat}
            isSorting={isSorting}
            isFirst={idx === 0}
            isLast={idx === visibleCats.length - 1}
            onMoveUp={() => handleMove(cat.id, -1)}
            onMoveDown={() => handleMove(cat.id, 1)}
            linkSort={linkSort}
          />
        ))}
      </div>
    </div>
  )
}
