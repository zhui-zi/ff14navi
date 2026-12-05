import { useState, useCallback, useEffect, useRef } from 'react'
import { useCountdown } from '../hooks/useCountdown'
import { useCnEvents } from '../hooks/useCnEvents'
import { useTheme } from '../hooks/useTheme'
import { adaptForLight } from '../utils/color'
import NewsBoard from './NewsBoard'
import DailyFortune from './DailyFortune'
import FrontlineSchedule from './FrontlineSchedule'

function CountdownCompact({ target, expired, daysOnly }) {
  const t = useCountdown(target)
  if (!t) {
    return (
      <span className="text-[0.8125rem] font-medium" style={{ color: 'var(--text-muted)' }}>
        {expired}
      </span>
    )
  }
  if (daysOnly) {
    const days = (t.h || t.m || t.s) ? t.d + 1 : t.d
    return (
      <span className="tabular-nums text-[0.8125rem] font-bold">
        {days} 天
      </span>
    )
  }
  const hh = String(t.h).padStart(2, '0')
  const mm = String(t.m).padStart(2, '0')
  const ss = String(t.s).padStart(2, '0')
  return (
    <span className="tabular-nums text-[0.8125rem] font-bold">
      {t.d > 0 ? `${t.d}天 ` : ''}{hh}:{mm}:{ss}
    </span>
  )
}

function CountdownDetail({ label, target, expired, accentColor, daysOnly }) {
  const t = useCountdown(target)
  const days = t && (t.h || t.m || t.s) ? t.d + 1 : t?.d

  return (
    <div className="glass-inset rounded-xl px-3.5 py-2.5 flex items-baseline justify-between gap-3">
      <span className="text-[0.8125rem] font-medium" style={{ color: 'var(--text-muted)' }}>
        {label || '剩余时间'}
      </span>
      {t ? (
        <span className="tabular-nums text-base font-bold" style={{ color: accentColor }}>
          {daysOnly ? `${days} 天` : (
            <>
              {t.d > 0 ? `${t.d}天 ` : ''}
              {String(t.h).padStart(2, '0')}:{String(t.m).padStart(2, '0')}:{String(t.s).padStart(2, '0')}
            </>
          )}
        </span>
      ) : (
        <span className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>{expired}</span>
      )}
    </div>
  )
}

function ActivityCard({ activity, active, onSelect }) {
  const { effective } = useTheme()
  const accent = effective === 'light' ? adaptForLight(activity.accent) : activity.accent
  const primaryRow = activity.rows?.find(row => new Date(row.target).getTime() > Date.now())
    ?? activity.rows?.[activity.rows.length - 1]
  useCountdown(primaryRow?.target)

  const pct = typeof activity.remainingRatio === 'number'
    ? Math.max(4, Math.round(activity.remainingRatio * 100))
    : null

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-expanded={active}
      data-open={active}
      className="activity-card text-left w-full rounded-2xl p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
      style={{ '--card-accent-border': `${accent}88` }}
    >
      {/* Top row: dot + title + spring chevron */}
      <div className="flex items-start justify-between gap-2 w-full">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{
              background: accent,
              boxShadow: `0 0 8px ${accent}88`,
              transform: active ? 'scale(1.25)' : 'scale(1)',
              transition: 'transform 0.36s var(--ease-spring)',
            }}
            aria-hidden="true"
          />
          <span
            className="font-semibold text-[0.875rem] leading-snug line-clamp-1"
            style={{ color: 'var(--text-primary)' }}
          >
            {activity.title}
          </span>
        </div>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="flex-shrink-0 mt-0.5"
          style={{
            color: active ? accent : 'var(--text-muted)',
            transform: active ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.42s var(--ease-spring), color 0.2s var(--ease-out)',
          }}
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>

      {/* Bottom: status label + countdown + optional luminous progress track */}
      <div className="flex flex-col gap-2 w-full">
        <div className="flex items-baseline justify-between gap-2 min-w-0">
          <span className="text-[0.8125rem] truncate" style={{ color: 'var(--text-muted)' }}>
            {primaryRow?.label ?? activity.badge}
          </span>
          {primaryRow ? (
            <span className="flex-shrink-0" style={{ color: accent }}>
              <CountdownCompact
                target={primaryRow.target}
                expired={primaryRow.expired}
                daysOnly={primaryRow.daysOnly}
              />
            </span>
          ) : (
            <span className="text-[0.8125rem] font-medium flex-shrink-0" style={{ color: 'var(--text-secondary)' }}>
              进行中
            </span>
          )}
        </div>

        {pct !== null && (
          <div className="quota-track" aria-hidden="true">
            <div
              className="quota-fill"
              style={{
                width: `${pct}%`,
                background: accent,
                boxShadow: effective === 'dark' ? `0 0 10px ${accent}88` : 'none',
              }}
            />
          </div>
        )}
      </div>
    </button>
  )
}

function ActivityDetailTray({ activity, onClose }) {
  const { effective } = useTheme()
  // Retain the last displayed activity while the collapse transition finishes
  const [cached, setCached] = useState(activity)

  useEffect(() => {
    if (activity) setCached(activity)
  }, [activity])

  const open = Boolean(activity)
  const shown = activity ?? cached
  if (!shown) return null

  const accent = effective === 'light' ? adaptForLight(shown.accent) : shown.accent
  const pct = typeof shown.remainingRatio === 'number'
    ? Math.round(shown.remainingRatio * 100)
    : null

  return (
    <div
      className="collapse-drawer"
      data-open={open}
      aria-hidden={!open}
      inert={open ? undefined : ''}
      style={{ marginTop: open ? '0.625rem' : '0px' }}
    >
      <div className="collapse-drawer-inner">
        <div
          className="collapse-drawer-content glass-shell rounded-2xl p-4 sm:p-5"
          style={{ borderColor: `${accent}55` }}
        >
          <div key={shown.id} className="tray-swap">
            <div className="flex items-start justify-between gap-3 mb-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: accent, boxShadow: `0 0 10px ${accent}` }}
                    aria-hidden="true"
                  />
                  <h3 className="text-[1.0625rem] font-bold m-0" style={{ color: 'var(--text-primary)' }}>
                    {shown.title}
                  </h3>
                  <span className="text-[0.8125rem] font-medium" style={{ color: accent }}>
                    {shown.badge}
                  </span>
                </div>
                {shown.subtitle && (
                  <p className="text-[0.875rem] mt-1 mb-0" style={{ color: 'var(--text-secondary)' }}>
                    {shown.subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="glass-icon-btn w-8 h-8"
                aria-label="收起活动详情"
                title="收起"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {pct !== null && (
              <div className="mb-3.5">
                <div className="flex items-baseline justify-between text-[0.8125rem] mb-1.5">
                  <span style={{ color: 'var(--text-muted)' }}>活动周期剩余进度</span>
                  <span className="tabular-nums font-semibold" style={{ color: accent }}>
                    剩余 {pct}%
                  </span>
                </div>
                <div className="quota-track" style={{ height: '6px' }}>
                  <div
                    className="quota-fill"
                    style={{
                      width: `${Math.max(3, pct)}%`,
                      background: accent,
                      boxShadow: effective === 'dark' ? `0 0 12px ${accent}99` : 'none',
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
              {shown.dates?.length > 0 && (
                <div className="glass-inset rounded-xl p-3.5 md:col-span-2 flex flex-col gap-2">
                  {shown.dates.map((line, i) => {
                    const sep = line.indexOf('：')
                    const hasLabel = sep > 0 && sep <= 8
                    return (
                      <div key={i} className="flex items-baseline gap-2.5 text-[0.875rem] leading-relaxed">
                        {hasLabel ? (
                          <span className="text-[0.8125rem] font-semibold flex-shrink-0 min-w-[4.5rem]" style={{ color: accent }}>
                            {line.slice(0, sep)}
                          </span>
                        ) : (
                          <span className="text-[0.8125rem] flex-shrink-0" style={{ color: accent }} aria-hidden="true">·</span>
                        )}
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {hasLabel ? line.slice(sep + 1) : line}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className={`flex flex-col gap-2.5 ${shown.dates?.length ? '' : 'md:col-span-3'}`}>
                {shown.rows?.map((r, i) => (
                  <CountdownDetail key={i} {...r} accentColor={accent} />
                ))}

                {shown.url && (
                  <a
                    href={shown.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-pill inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-[0.875rem] font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span>前往活动详情</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 17 17 7M7 7h10v10" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function VersionBanner({ patch, nextPatch, openTab, onSelectTab, onClose }) {
  const { effective } = useTheme()
  const adapt = c => effective === 'light' ? adaptForLight(c) : c
  const wrapRef = useRef(null)
  const [lastTab, setLastTab] = useState('current')

  const open = Boolean(openTab)
  useEffect(() => {
    if (openTab) setLastTab(openTab)
  }, [openTab])

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) onClose()
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  const activeTab = openTab ?? lastTab
  const nextAccent = nextPatch ? adapt(nextPatch.accent) : 'var(--accent)'
  const nextPrimaryRow = nextPatch?.rows?.find(r => new Date(r.target).getTime() > Date.now())
    ?? nextPatch?.rows?.[nextPatch.rows.length - 1]
  useCountdown(nextPrimaryRow?.target)

  const toggleTab = (tab) => {
    onSelectTab(openTab === tab ? null : tab)
  }

  return (
    <div ref={wrapRef} className="relative">
      <div
        className="glass-surface rounded-[1.35rem] overflow-hidden"
        style={{
          borderColor: open ? 'var(--accent-border)' : undefined,
          transition: 'border-color 0.24s var(--ease-out)',
        }}
      >
        <div className="flex flex-col md:flex-row md:items-stretch">
          {/* Left: Current Patch */}
          <div className="flex-1 min-w-0 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => toggleTab('current')}
              aria-expanded={openTab === 'current'}
              className="flex-1 min-w-0 flex items-center gap-3 text-left bg-transparent border-0 p-0 cursor-pointer"
            >
              <span
                className="tabular-nums flex-shrink-0 px-2.5 py-1 rounded-xl text-[0.8125rem] font-bold"
                style={{
                  background: 'var(--accent-soft)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--accent-strong)',
                }}
              >
                Patch {patch.version}
              </span>

              <div className="min-w-0">
                <h2
                  className="font-bold tracking-tight truncate m-0"
                  style={{ fontSize: 'var(--text-heading)', color: 'var(--text-primary)' }}
                >
                  {patch.title}
                </h2>
                <p className="text-[0.8125rem] m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                  国服当前版本 · {openTab === 'current' ? '收起' : '更新'}摘要
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <a
                href={patch.notesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.8125rem] font-medium"
              >
                说明 ↗
              </a>
              <button
                type="button"
                onClick={() => toggleTab('current')}
                className="glass-icon-btn w-8 h-8"
                aria-label={openTab === 'current' ? '收起当前版本摘要' : '展开当前版本摘要'}
                aria-expanded={openTab === 'current'}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    transform: openTab === 'current' ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.42s var(--ease-spring)',
                  }}
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
            </div>
          </div>

          {/* Right: Integrated Next Patch Preview */}
          {nextPatch && (
            <>
              <div
                className="h-px md:h-auto md:w-px flex-shrink-0"
                style={{ background: 'var(--glass-border)' }}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => toggleTab('next')}
                aria-expanded={openTab === 'next'}
                className="md:w-[44%] lg:w-[42%] flex-shrink-0 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left bg-transparent border-0 cursor-pointer hover:bg-[var(--glass-control)]"
                style={{
                  background: openTab === 'next' ? 'var(--glass-control)' : undefined,
                  transition: 'background-color 0.18s var(--ease-out)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[0.8125rem] mb-0.5">
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ background: nextAccent, boxShadow: `0 0 8px ${nextAccent}88` }}
                      aria-hidden="true"
                    />
                    <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
                      {nextPatch.badge || '下个版本'}
                    </span>
                  </div>
                  <div
                    className="font-bold tracking-tight truncate"
                    style={{ fontSize: '0.9375rem', color: 'var(--text-primary)' }}
                  >
                    {nextPatch.title}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {nextPrimaryRow && (
                    <div className="text-right">
                      <div className="text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
                        {nextPrimaryRow.label}
                      </div>
                      <div style={{ color: nextAccent }}>
                        <CountdownCompact
                          target={nextPrimaryRow.target}
                          expired={nextPrimaryRow.expired}
                          daysOnly={nextPrimaryRow.daysOnly}
                        />
                      </div>
                    </div>
                  )}
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      color: openTab === 'next' ? nextAccent : 'var(--text-muted)',
                      transform: openTab === 'next' ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.42s var(--ease-spring), color 0.2s var(--ease-out)',
                    }}
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Floating glass popover — switches seamlessly between Current Patch & Next Patch without altering NewsBoard height */}
      <div
        className="patch-popover rounded-[1.35rem] p-4 sm:p-5"
        data-open={open}
        aria-hidden={!open}
        inert={open ? undefined : ''}
      >
        <div className="flex items-center justify-between gap-2 mb-3.5">
          {nextPatch ? (
            <div className="segmented-group" role="tablist" aria-label="版本信息切换">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'current'}
                data-active={activeTab === 'current'}
                onClick={() => onSelectTab('current')}
                className="segmented-item px-3 py-1 text-[0.8125rem] select-none"
              >
                {patch.version} 更新摘要
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'next'}
                data-active={activeTab === 'next'}
                onClick={() => onSelectTab('next')}
                className="segmented-item px-3 py-1 text-[0.8125rem] select-none"
              >
                {nextPatch.title}
              </button>
            </div>
          ) : (
            <span className="text-[0.875rem] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              Patch {patch.version} · {patch.title} 更新摘要
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="glass-icon-btn w-7 h-7"
            aria-label="关闭版本详情"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {activeTab === 'next' && nextPatch ? (
          <div key="next" className="tray-swap">
            {nextPatch.subtitle && (
              <p className="text-[0.875rem] mt-0 mb-3" style={{ color: 'var(--text-secondary)' }}>
                {nextPatch.subtitle}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
              {nextPatch.dates?.length > 0 && (
                <div className="glass-inset rounded-xl p-3.5 md:col-span-2 flex flex-col gap-2">
                  {nextPatch.dates.map((line, i) => {
                    const sep = line.indexOf('：')
                    const hasLabel = sep > 0 && sep <= 8
                    return (
                      <div key={i} className="flex items-baseline gap-2.5 text-[0.875rem] leading-relaxed">
                        {hasLabel ? (
                          <span className="text-[0.8125rem] font-semibold flex-shrink-0 min-w-[4.5rem]" style={{ color: nextAccent }}>
                            {line.slice(0, sep)}
                          </span>
                        ) : (
                          <span className="text-[0.8125rem] flex-shrink-0" style={{ color: nextAccent }} aria-hidden="true">·</span>
                        )}
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {hasLabel ? line.slice(sep + 1) : line}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className={`flex flex-col gap-2.5 ${nextPatch.dates?.length ? '' : 'md:col-span-3'}`}>
                {nextPatch.rows?.map((r, i) => (
                  <CountdownDetail key={i} {...r} accentColor={nextAccent} />
                ))}
                {nextPatch.url && (
                  <a
                    href={nextPatch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-pill inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-[0.875rem] font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span>查看版本专题</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 17 17 7M7 7h10v10" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div key="current" className="tray-swap">
            <div className="stagger-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
              {patch.notes.map(section => {
                const c = adapt(section.color)
                return (
                  <div key={section.category} className="glass-inset rounded-xl p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: c }}
                        aria-hidden="true"
                      />
                      <span className="text-[0.8125rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {section.category}
                      </span>
                    </div>
                    <ul className="space-y-1.5 m-0 p-0 list-none">
                      {section.items.map((item, i) => (
                        <li
                          key={i}
                          className="text-[0.8125rem] leading-relaxed pl-3 relative"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <span className="absolute left-0" style={{ color: 'var(--text-faint)' }}>·</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>

            <div className="mt-3.5 pt-3 flex justify-end" style={{ borderTop: '1px solid var(--glass-border)' }}>
              <a
                href={patch.notesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[0.8125rem] font-medium hover:underline"
                style={{ color: 'var(--accent-strong)' }}
              >
                查看完整官方更新说明 →
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function DashboardSection() {
  const { patch, nextPatch, activities } = useCnEvents()
  const [selectedId, setSelectedId] = useState(null)
  const [bannerTab, setBannerTab] = useState(null)

  const selectedActivity = activities.find(a => a.id === selectedId) ?? null

  const handleSelectActivity = useCallback((id) => {
    setBannerTab(null)
    setSelectedId(prev => prev === id ? null : id)
  }, [])

  return (
    <section aria-label="实时动态与仪表盘" className="max-w-7xl mx-auto px-4 sm:px-6 mb-7">
      <div className="bento-grid">
        {/* ① Active CN Events Grid + Animated Detail Tray */}
        <div className="bento-cell bento-acts">
          <div className="acts-grid stagger-grid">
            {activities.map(act => (
              <ActivityCard
                key={act.id}
                activity={act}
                active={selectedId === act.id}
                onSelect={() => handleSelectActivity(act.id)}
              />
            ))}
          </div>
          <ActivityDetailTray
            activity={selectedActivity}
            onClose={() => setSelectedId(null)}
          />
        </div>

        {/* ② Integrated Current + Next Patch Banner */}
        <div className="bento-cell bento-banner">
          <VersionBanner
            patch={patch}
            nextPatch={nextPatch}
            openTab={bannerTab}
            onSelectTab={setBannerTab}
            onClose={() => setBannerTab(null)}
          />
        </div>

        {/* ③ Daily Fortune + Frontline Schedule */}
        <div className="bento-cell bento-bottom">
          <div className="bottom-grid">
            <DailyFortune noWrap />
            <FrontlineSchedule noWrap />
          </div>
        </div>

        {/* ④ Game News Sidebar */}
        <div className="bento-cell bento-news flex flex-col">
          <NewsBoard noWrap />
        </div>
      </div>
    </section>
  )
}
