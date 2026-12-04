import { useState, useRef, useEffect, useCallback } from 'react'
import { useCountdown } from '../hooks/useCountdown'
import { useGoldTrial } from '../hooks/useGoldTrial'
import { useTheme } from '../hooks/useTheme'
import { adaptForLight } from '../utils/color'
import NewsBoard from './NewsBoard'
import DailyFortune from './DailyFortune'
import FrontlineSchedule from './FrontlineSchedule'

// ── CST time helpers ──────────────────────────────────────────────────────────
const cst = (y, mo, d, h = 0, mi = 0) =>
  new Date(Date.UTC(y, mo - 1, d, h - 8, mi))

const T_NEXT_PATCH_START  = cst(2027,  2, 23,  0,  0)
const T_FF16_END          = cst(2026, 12,  9, 23,  0)
const T_MOGMOG_END        = cst(2027,  1, 12, 16,  0)
const T_CE_DISCOUNT_END   = cst(2027,  1,  1,  0,  0)
const T_CARD_PLAN_END     = cst(2027,  3,  1, 14,  0)
const T_STORE_COLLAB_END  = cst(2027,  4,  4, 15,  0)

const SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)'
const EASE   = 'cubic-bezier(0.4, 0, 0.2, 1)'

// Consistent with rounded-3xl used across all cards
const CARD_R = '1.5rem'

// ── Compact inline countdown for pill row 2 ───────────────────────────────────
function CountdownCompact({ target, expired, daysOnly }) {
  const t = useCountdown(target)
  if (!t) return (
    <span style={{ opacity: 'var(--t-faint)', fontSize: '0.7rem', fontWeight: 500 }}>{expired}</span>
  )
  if (daysOnly) {
    const days = (t.h || t.m || t.s) ? t.d + 1 : t.d
    return (
      <span className="tabular-nums" style={{
        fontFamily: 'ui-monospace, "Cascadia Code", monospace',
        fontSize: '0.72rem', fontWeight: 700,
      }}>
        {days}天
      </span>
    )
  }
  const hh = String(t.h).padStart(2, '0')
  const mm = String(t.m).padStart(2, '0')
  const ss = String(t.s).padStart(2, '0')
  return (
    <span className="tabular-nums" style={{
      fontFamily: 'ui-monospace, "Cascadia Code", monospace',
      fontSize: '0.72rem', fontWeight: 700,
    }}>
      {t.d > 0 ? `${t.d}d ` : ''}{hh}:{mm}:{ss}
    </span>
  )
}

// ── Full countdown row for detail panel ───────────────────────────────────────
function CountdownRow({ label, target, expired, accentColor, daysOnly }) {
  const t = useCountdown(target)
  const days = t && (t.h || t.m || t.s) ? t.d + 1 : t?.d
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.5rem' }}>
      {label && (
        <span style={{ fontSize: '0.72rem', color: 'var(--md-on-surface-variant)', opacity: 'var(--t-label)', flexShrink: 0 }}>
          {label}
        </span>
      )}
      {t ? (
        <span className="tabular-nums" style={{
          fontFamily: 'ui-monospace, "Cascadia Code", monospace',
          fontWeight: 700, fontSize: '1.15rem', color: accentColor, whiteSpace: 'nowrap',
        }}>
          {daysOnly ? (
            `${days}天`
          ) : (
            <>
              {t.d > 0 && (
                <span style={{ marginRight: 3 }}>
                  {t.d}<span style={{ fontSize: '0.7rem', fontWeight: 500, marginLeft: 1 }}>d</span>
                </span>
              )}
              {String(t.h).padStart(2, '0')}:{String(t.m).padStart(2, '0')}:{String(t.s).padStart(2, '0')}
            </>
          )}
        </span>
      ) : (
        <span style={{ fontSize: '0.75rem', color: 'var(--md-on-surface-variant)', opacity: 0.5 }}>{expired}</span>
      )}
    </div>
  )
}

// ── Shared toggle indicator — M3 Expressive pill chip, purely visual ──────────
function ToggleBtn({ open, accent }) {
  return (
    <div
      aria-hidden="true"
      style={{
        flexShrink: 0,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        height: '1.375rem',
        padding: '0 0.45rem',
        borderRadius: '9999px',
        background: open ? `${accent}2A` : `${accent}14`,
        border: `1.5px solid ${open ? accent + '55' : accent + '28'}`,
        color: accent,
        pointerEvents: 'none',
        transition: [
          `background 0.22s ${EASE}`,
          `border-color 0.22s ${EASE}`,
        ].join(', '),
      }}
    >
      <svg
        width="9" height="9" viewBox="0 0 9 9"
        fill="none" stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round"
        style={{
          display: 'block',
          transition: `transform 0.42s ${SPRING}`,
          transform: open ? 'rotate(90deg)' : 'rotate(0deg)',
          transformOrigin: 'center',
        }}
      >
        <path d="M2.5 1.5 L6.5 4.5 L2.5 7.5" />
      </svg>
    </div>
  )
}

// ── 2-row pill shell — shared by both capsule types ───────────────────────────
// Row 1: dot + title (wraps if needed) + toggle button
// Row 2: badge + primary info (countdown / match count)
function CapsulePill({ accent, badge, title, open, onToggle, children }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={open}
      onClick={onToggle}
      onKeyDown={e => e.key === 'Enter' && onToggle()}
      style={{
        flex: 1,
        padding: '0.55rem 0.625rem 0.55rem 0.875rem',
        borderRadius: CARD_R,
        background: open
          ? `linear-gradient(135deg, ${accent}2E 0%, var(--md-surface-container) 55%)`
          : `linear-gradient(135deg, ${accent}1E 0%, var(--md-surface-container) 60%)`,
        border: `1.5px solid ${open ? accent + 'BB' : accent + '50'}`,
        cursor: 'pointer',
        outline: 'none',
        userSelect: 'none',
        maxWidth: '100%',
        overflow: 'hidden',
        transition: [
          `background 0.25s ${EASE}`,
          `border-color 0.2s ${EASE}`,
        ].join(', '),
      }}
      onMouseEnter={e => {
        if (!open) e.currentTarget.style.borderColor = `${accent}88`
      }}
      onMouseLeave={e => {
        if (!open) e.currentTarget.style.borderColor = `${accent}50`
      }}
    >
      {/* Row 1: dot + title + toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{
          width: 7, height: 7, borderRadius: '50%',
          background: accent, flexShrink: 0, opacity: 0.85,
        }} />
        <span style={{
          flex: 1, minWidth: 0,
          fontFamily: '"Noto Serif SC", serif',
          fontWeight: 700, fontSize: '0.9rem',
          color: 'var(--md-on-surface)',
          lineHeight: 1.3,
          wordBreak: 'break-word', overflowWrap: 'break-word',
        }}>
          {title}
        </span>
        <ToggleBtn open={open} accent={accent} />
      </div>

      {/* Row 2: badge + secondary info (injected via children) */}
      <div style={{
        display: 'flex', alignItems: 'baseline', gap: '0.375rem',
        paddingLeft: '1.1875rem', marginTop: '0.2rem',
      }}>
        <span style={{
          fontSize: '0.6rem', fontWeight: 700,
          color: accent, opacity: 'var(--t-label)',
          letterSpacing: '0.05em', textTransform: 'uppercase', flexShrink: 0,
        }}>
          {badge}
        </span>
        {children}
      </div>
    </div>
  )
}

// ── Activity Capsule ──────────────────────────────────────────────────────────
// open/onToggle controlled by parent — only one capsule open at a time.
// Detail panel is position:absolute so it floats without affecting sibling layout.
function ActivityCapsule({ accent: rawAccent, badge, title, subtitle, dates, rows, url, compact, open, onToggle, onHoverOpen, onHoverClose }) {
  const bodyRef = useRef(null)
  const [bodyH, setBodyH] = useState(0)
  const [elevated, setElevated] = useState(false)
  const { effective } = useTheme()
  const accent = effective === 'light' ? adaptForLight(rawAccent) : rawAccent
  const panelShadow = effective === 'light' ? 'none' : '0 8px 28px rgba(0,0,0,0.38)'
  const wasTouchRef = useRef(false)
  const touchResetRef = useRef(null)

  useEffect(() => {
    if (bodyRef.current) setBodyH(bodyRef.current.scrollHeight)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep z-index elevated during closing animation so panel doesn't clip behind sibling cells
  useEffect(() => {
    if (open) {
      setElevated(true)
    } else {
      const t = setTimeout(() => setElevated(false), 450)
      return () => clearTimeout(t)
    }
  }, [open])

  // useCountdown keeps this component ticking so the next live stage is promoted immediately
  useCountdown(rows?.[0]?.target)
  const primaryRow = rows?.find(row => new Date(row.target).getTime() > Date.now())
    ?? rows?.[rows.length - 1]

  return (
    <div
      style={{ position: 'relative', zIndex: elevated ? 1 : 0, display: 'flex', flexDirection: 'column' }}
      onTouchStart={() => { clearTimeout(touchResetRef.current); wasTouchRef.current = true }}
      onTouchEnd={() => { touchResetRef.current = setTimeout(() => { wasTouchRef.current = false }, 600) }}
      onMouseEnter={() => { if (!wasTouchRef.current) onHoverOpen?.() }}
      onMouseLeave={() => { if (!wasTouchRef.current) onHoverClose?.() }}
    >
      <CapsulePill
        accent={accent}
        badge={primaryRow?.label ?? badge}
        title={title}
        open={open}
        onToggle={onToggle}
      >
        {primaryRow && (
          <span style={{ color: accent }}>
            <CountdownCompact target={primaryRow.target} expired={primaryRow.expired} daysOnly={primaryRow.daysOnly} />
          </span>
        )}
      </CapsulePill>

      {/* Bridge div — transparent, covers the gap so mouseleave doesn't fire mid-transition */}
      <div style={{
        position: 'absolute', top: '100%', left: 0, right: 0,
        height: '8px', pointerEvents: open ? 'auto' : 'none',
      }} />

      {/* Floating detail panel — absolute so it doesn't push sibling capsules */}
      <div style={{
        position: 'absolute',
        top: 'calc(100% + 6px)',
        left: 0, right: 0,
        zIndex: 10,
        maxHeight: open ? `${(bodyH || 400) + 4}px` : 0,
        overflow: 'hidden',
        pointerEvents: open ? 'auto' : 'none',
        transition: `max-height ${open ? `0.42s ${SPRING}` : `0.26s ${EASE}`}`,
      }}>
        <div
          ref={bodyRef}
          style={{
            padding: '0.875rem 1rem 1rem',
            borderRadius: CARD_R,
            background: 'var(--md-surface-container-high)',
            border: `1.5px solid ${accent}44`,
            boxShadow: panelShadow,
          }}
        >
          {/* Subtitle chip */}
          {subtitle && (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
              padding: '0.2rem 0.625rem 0.2rem 0.45rem',
              borderRadius: '0.5rem',
              background: `${accent}14`,
              border: `1px solid ${accent}30`,
              marginBottom: '0.625rem',
            }}>
              <span style={{ color: accent, fontSize: '0.58rem', opacity: 0.85, lineHeight: 1 }}>◈</span>
              <span style={{
                fontSize: '0.74rem', fontWeight: 500,
                color: 'var(--md-on-surface-variant)',
              }}>
                {subtitle}
              </span>
            </div>
          )}

          {/* Info block — each item auto-parsed: "label：value" gets label+value columns, otherwise bullet */}
          {dates?.length > 0 && (
            <div style={{
              borderRadius: '0.625rem',
              background: `${accent}08`,
              border: `1px solid ${accent}1E`,
              padding: '0.5rem 0.625rem',
              marginBottom: rows?.length ? '0.5rem' : 0,
              display: 'flex', flexDirection: 'column', gap: '0.3rem',
            }}>
              {dates.map((d, i) => {
                const sep = d.indexOf('：')
                const hasLabel = sep > 0 && sep <= 8
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem' }}>
                    {hasLabel ? (
                      <span style={{
                        fontSize: '0.63rem', fontWeight: 600,
                        color: accent, opacity: 0.8,
                        flexShrink: 0, lineHeight: 1.55,
                        minWidth: '4.25rem',
                      }}>
                        {d.slice(0, sep)}
                      </span>
                    ) : (
                      <span style={{
                        color: accent, opacity: 0.65, fontSize: '0.55rem',
                        flexShrink: 0, lineHeight: 1, paddingTop: '0.25rem',
                      }}>
                        ▸
                      </span>
                    )}
                    <span style={{
                      fontSize: '0.72rem', lineHeight: 1.55,
                      color: 'var(--md-on-surface-variant)', opacity: 0.8,
                    }}>
                      {hasLabel ? d.slice(sep + 1) : d}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          {rows?.map((r, i) => (
            <CountdownRow key={i} {...r} accentColor={accent} />
          ))}

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
              marginTop: '0.875rem', padding: '0.35rem 0.875rem',
              borderRadius: '9999px',
              background: `${accent}1E`, border: `1.5px solid ${accent}55`,
              color: accent, fontSize: '0.75rem', fontWeight: 600,
              textDecoration: 'none',
              transition: `background 0.18s ${EASE}, border-color 0.18s ${EASE}`,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = `${accent}36`
              e.currentTarget.style.borderColor = `${accent}99`
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = `${accent}1E`
              e.currentTarget.style.borderColor = `${accent}55`
            }}
          >
            前往 ↗
          </a>
        </div>
      </div>
    </div>
  )
}

// ── Patch notes ───────────────────────────────────────────────────────────────
const PATCH_759_NOTES = [
  {
    category: '大区自由匹配', color: '#4DD0E1',
    items: ['12月3日维护结束后正式生效', '副本匹配与队员招募范围扩大至全大区', '水晶冲突段位赛支持全大区匹配', '大厅显示全部服务器，跨区改用跨界传送'],
  },
  {
    category: '社交与部队', color: '#81C784',
    items: ['跨服通讯贝、战队、同好会支持全大区使用', '全大区可用跨服通讯贝上限调整为8个', '好友在线状态、悄悄话与入队邀请全大区通用', '部队频道支持全大区聊天，莫古邮件通知互通'],
  },
  {
    category: '系统与角色', color: '#A78BFA',
    items: ['国服不再提供「超域传送」功能', '正式账号大厅最多显示80个角色（可用40个）', '黑名单、雇员、房屋、通讯贝与市场规则不变', '合并后重名跨服贝/战队/同好会将附带编号后缀'],
  },
  {
    category: '调整与修复', color: '#F4C161',
    items: ['「魔光键影」替换部分词汇并修复小队列表显示', '修复「斗兽奇弈」事件格卡死与复活状态异常', '修复团队查看幻卡对局室招募导致客户端崩溃', '修复维斯纳眨眼及克莱夫烙印颜色等显示问题'],
  },
]

// ── Version banner ────────────────────────────────────────────────────────────
function VersionBanner({ open, onToggle }) {
  const { effective } = useTheme()
  const panelShadow = effective === 'light' ? 'none' : '0 12px 40px rgba(0,0,0,0.50)'

  const toggle = () => onToggle?.(!open)

  return (
    <div className="relative">
      <div className="relative rounded-3xl" style={{
        background: 'var(--md-primary-container)',
        border: '1.5px solid var(--md-primary)',
        color: 'var(--md-on-primary-container)',
      }}>
        <div
          className="flex items-center gap-4 px-5 cursor-pointer rounded-3xl"
          style={{ minHeight: '6.5rem', padding: '1.5rem 1.25rem', transition: `filter 0.18s ${EASE}` }}
          onClick={toggle}
          onMouseEnter={e => (e.currentTarget.style.filter = 'brightness(1.08)')}
          onMouseLeave={e => (e.currentTarget.style.filter = '')}
        >
          <div
            className="flex-shrink-0 rounded-2xl px-3 py-1.5"
            style={{ background: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
          >
            <span style={{ fontFamily: '"Noto Serif SC", serif', fontWeight: 900, fontSize: '0.8rem', letterSpacing: '-0.02em' }}>
              7.59
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium mb-0.5" style={{ opacity: 0.5, letterSpacing: '0.08em' }}>
              CURRENT PATCH
            </div>
            <div className="font-bold" style={{ fontFamily: '"Noto Serif SC", serif', fontSize: 'clamp(1rem, 2vw, 1.2rem)' }}>
              天际的行路
            </div>
          </div>
          <div className="flex-shrink-0 flex items-center gap-3">
            <a
              href="https://ff.web.sdo.com/web8/index.html#/newstab/newscont/396115"
              target="_blank" rel="noopener noreferrer"
              className="text-xs opacity-45 hover:opacity-80"
              style={{ transition: 'opacity 0.15s', whiteSpace: 'nowrap' }}
              onClick={e => e.stopPropagation()}
            >
              更新说明 ↗
            </a>
            <span style={{
              display: 'inline-block', opacity: 0.5, fontSize: '1.1rem',
              transition: `transform 0.28s ${SPRING}`,
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            }}>
              ▾
            </span>
          </div>
        </div>
      </div>

      <div style={{
        position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, zIndex: 100,
        borderRadius: CARD_R,
        background: 'var(--md-surface-container-highest)',
        border: '1.5px solid var(--md-primary)',
        boxShadow: panelShadow,
        overflow: 'hidden',
        opacity: open ? 1 : 0,
        transform: open ? 'translateY(0) scale(1)' : 'translateY(-10px) scale(0.97)',
        pointerEvents: open ? 'auto' : 'none',
        transition: `opacity 0.24s ${EASE}, transform 0.28s ${SPRING}`,
      }}>
        <div
          className="px-5 pt-4 pb-4 grid gap-3"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))' }}
        >
          {PATCH_759_NOTES.map(section => (
            <div key={section.category}>
              <div
                className="text-xs font-semibold mb-1.5 px-2 py-0.5 rounded-full inline-block"
                style={{ background: `${section.color}28`, color: section.color, letterSpacing: '0.04em' }}
              >
                {section.category}
              </div>
              <ul className="space-y-1">
                {section.items.map((item, i) => (
                  <li
                    key={i}
                    className="text-xs leading-snug"
                    style={{ color: 'var(--md-on-surface)', opacity: 0.8, paddingLeft: '0.75rem', position: 'relative' }}
                  >
                    <span style={{ position: 'absolute', left: 0, opacity: 0.4 }}>·</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="px-5 pb-3 text-right" style={{ borderTop: '1px solid var(--md-outline-variant)' }}>
          <a
            href="https://ff.web.sdo.com/web8/index.html#/newstab/newscont/396115"
            target="_blank" rel="noopener noreferrer"
            className="text-xs"
            style={{ color: 'var(--md-primary)', opacity: 0.8 }}
          >
            查看完整更新说明 →
          </a>
        </div>
      </div>
    </div>
  )
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export default function DashboardSection() {
  const goldTrial = useGoldTrial()
  const [openId,     setOpenId]     = useState(null)
  const [bannerOpen, setBannerOpen] = useState(false)
  const [actsZ,   setActsZ]   = useState(false)
  const [bannerZ, setBannerZ] = useState(false)
  const actsTimerRef   = useRef(null)
  const closeTimerRef  = useRef(null)
  const bannerTimerRef = useRef(null)

  // Banner toggle — closes all activity panels; z-index held during close animation
  const handleBannerToggle = useCallback((next) => {
    setBannerOpen(next)
    clearTimeout(bannerTimerRef.current)
    if (next) {
      setBannerZ(true)
      // close any open activity panel
      setOpenId(null)
      clearTimeout(actsTimerRef.current)
      actsTimerRef.current = setTimeout(() => setActsZ(false), 500)
    } else {
      bannerTimerRef.current = setTimeout(() => setBannerZ(false), 400)
    }
  }, [])

  // Click toggle — closes banner; keeps touch/keyboard working
  const toggle = useCallback((id) => {
    clearTimeout(closeTimerRef.current)
    // close banner if open
    setBannerOpen(false)
    clearTimeout(bannerTimerRef.current)
    bannerTimerRef.current = setTimeout(() => setBannerZ(false), 400)
    setOpenId(v => {
      const next = v === id ? null : id
      clearTimeout(actsTimerRef.current)
      if (next) { setActsZ(true) }
      else { actsTimerRef.current = setTimeout(() => setActsZ(false), 500) }
      return next
    })
  }, [])

  // Hover open — closes banner; immediate
  const openPanel = useCallback((id) => {
    clearTimeout(closeTimerRef.current)
    setBannerOpen(false)
    clearTimeout(bannerTimerRef.current)
    bannerTimerRef.current = setTimeout(() => setBannerZ(false), 400)
    setOpenId(id)
    clearTimeout(actsTimerRef.current)
    setActsZ(true)
  }, [])

  // Hover close — 200 ms delay to bridge the pill→panel gap
  const closePanel = useCallback((id) => {
    clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setOpenId(v => v === id ? null : v)
      actsTimerRef.current = setTimeout(() => setActsZ(false), 500)
    }, 200)
  }, [])

  return (
    <div className="max-w-7xl mx-auto px-4 mb-6">
      <div className="bento-grid">

        {/* ① Activity capsule row — z-index 60 > banner's 50, delayed so closing panels don't clip */}
        <div className="bento-cell bento-acts" style={{ zIndex: actsZ ? 60 : 0 }}>
          <div className="acts-grid">
            <ActivityCapsule
              accent="#4DD0E1"
              badge="下个版本"
              title="8.0 银海之天舟"
              subtitle="2027年2月23日 正式上线"
              dates={[
                '跑分软件：2026年12月7日公开',
                '技能演示：2027年1月上旬公开',
                '正式上线：2027年2月23日（含抢先体验）',
              ]}
              rows={[{ label: '距上线', target: T_NEXT_PATCH_START, expired: '已上线', daysOnly: true }]}
              compact
              url="https://ff14.huijiwiki.com/wiki/%E7%89%88%E6%9C%AC:8.0"
              open={openId === 'next-patch'}
              onToggle={() => toggle('next-patch')}
              onHoverOpen={() => openPanel('next-patch')}
              onHoverClose={() => closePanel('next-patch')}
            />
            <ActivityCapsule
              accent="#EF5350"
              badge="联动活动"
              title="纵使前路狱火焰毒"
              subtitle="FF16 联动复刻"
              dates={[
                '活动时间：2026年11月18日 16:00 – 12月9日 22:59',
                '参与条件：战斗/魔法职业50级且完成2.0主线',
                '奖励：美堤亚套装、托加尔坐骑/宠物、幻卡与乐谱',
              ]}
              rows={[{ label: '距结束', target: T_FF16_END, expired: '已结束' }]}
              url="https://ff14.huijiwiki.com/wiki/%E7%BA%B5%E4%BD%BF%E5%89%8D%E8%B7%AF%E7%8B%B1%E7%81%AB%E7%84%B0%E6%AF%92"
              open={openId === 'ff16-collab'}
              onToggle={() => toggle('ff16-collab')}
              onHoverOpen={() => openPanel('ff16-collab')}
              onHoverClose={() => closePanel('ff16-collab')}
            />
            <ActivityCapsule
              accent="#F4C161"
              badge="特殊活动"
              title="莫古莫古★大收集"
              subtitle="天文的行路 第2阶段"
              dates={[
                '活动时间：2026年12月1日 16:00 – 2027年1月12日 15:59',
                '神典石：稀少神典石：天文2章',
                '主要奖励：呜噜怪角笛、渡渡鸟角笛、部队罩衣等',
              ]}
              rows={[{ label: '距结束', target: T_MOGMOG_END, expired: '已结束' }]}
              url="https://actff1.web.sdo.com/project/20261118mogmog/59xh7egc29ya/index.html"
              open={openId === 'mogmog'}
              onToggle={() => toggle('mogmog')}
              onHoverOpen={() => openPanel('mogmog')}
              onHoverClose={() => closePanel('mogmog')}
            />
            <ActivityCapsule
              accent="#81C784"
              badge="联动活动"
              title="魔光键影"
              subtitle="FF7 联动打字玩法"
              dates={[
                '活动时间：2026年10月28日 16:00 – 8.0版本维护开始前',
                '参与条件：任意职业15级，金碟游乐场接取',
                '奖励：守卫机蝎坐骑、迷你巴雷特、雪崩外观等',
              ]}
              rows={[]}
              url="https://actff1.web.sdo.com/project/20261014keybound_brawler/o48khqshmn6e/index.html"
              open={openId === 'magic-key'}
              onToggle={() => toggle('magic-key')}
              onHoverOpen={() => openPanel('magic-key')}
              onHoverClose={() => closePanel('magic-key')}
            />
            <ActivityCapsule
              accent="#FFAB76"
              badge="运营活动"
              title={goldTrial.title}
              subtitle={goldTrial.subtitle}
              dates={goldTrial.dates}
              rows={goldTrial.rows}
              url="https://actff1.web.sdo.com/20241130_GoldTrial/#/index"
              open={openId === 'gold-trial'}
              onToggle={() => toggle('gold-trial')}
              onHoverOpen={() => openPanel('gold-trial')}
              onHoverClose={() => closePanel('gold-trial')}
            />
            <ActivityCapsule
              accent="#64B5F6"
              badge="国服运营活动"
              title="8.0典藏包限时折扣"
              subtitle="银海之天舟 抢先体验"
              dates={[
                '折扣时间：2026年11月4日 – 12月31日 24:00',
                '特惠价：12800点券（原价25800点券）',
                '附赠：8.0预约特典道具与抢先体验资格',
              ]}
              rows={[{ label: '距结束', target: T_CE_DISCOUNT_END, expired: '已结束' }]}
              url="https://ff.web.sdo.com/web8/index.html#/newstab/newscont/394997"
              open={openId === 'ce-discount'}
              onToggle={() => toggle('ce-discount')}
              onHoverOpen={() => openPanel('ce-discount')}
              onHoverClose={() => closePanel('ce-discount')}
            />
            <ActivityCapsule
              accent="#BA68C8"
              badge="国服运营活动"
              title="金曦冒险录·银冬将至"
              subtitle="7.4主线剧情直升道具"
              dates={[
                '销售时间：2026年11月16日 16:00 – 8.0版本维护开始前',
                '效果：跳过6.1–7.4主线，直达7.5主线「缘起」',
                '条件：已完成「晓月之终途」且战斗/魔法特职≥90级',
              ]}
              rows={[]}
              url="https://actff1.web.sdo.com/project/20261110evercoldcampaign/o3valaygjemh/index.html"
              open={openId === 'evercold-skip'}
              onToggle={() => toggle('evercold-skip')}
              onHoverOpen={() => openPanel('evercold-skip')}
              onHoverClose={() => closePanel('evercold-skip')}
            />
            <ActivityCapsule
              accent="#F06292"
              badge="国服运营活动"
              title="月卡启航计划"
              subtitle="首次购买月卡限时特惠"
              dates={[
                '活动时间：2026年7月25日 18:00 – 2027年3月1日 14:00',
                '首次购买：30天月卡时长仅需4500点券',
                '持有月卡：有效期内复购享78元折扣价',
              ]}
              rows={[{ label: '距结束', target: T_CARD_PLAN_END, expired: '已结束' }]}
              url="https://actff1.web.sdo.com/20260704_CardBill/index.html#/index"
              open={openId === 'card-plan'}
              onToggle={() => toggle('card-plan')}
              onHoverOpen={() => openPanel('card-plan')}
              onHoverClose={() => closePanel('card-plan')}
            />
            <ActivityCapsule
              accent="#9575CD"
              badge="商城上架"
              title="维度漫游者等联动复刻"
              subtitle="9款联动外观道具限时上架"
              dates={[
                '上架时间：2026年12月4日 – 2027年4月4日 15:00',
                '包含：维度漫游者/威布拉公主/恩城预言师套装',
                '其他：3款联动发型与3款激活神机演技教材',
              ]}
              rows={[{ label: '距结束', target: T_STORE_COLLAB_END, expired: '已结束' }]}
              url="https://ff.web.sdo.com/web8/index.html#/newstab/newscont/396284"
              open={openId === 'store-collab'}
              onToggle={() => toggle('store-collab')}
              onHoverOpen={() => openPanel('store-collab')}
              onHoverClose={() => closePanel('store-collab')}
            />
          </div>
        </div>

        {/* ② Version banner — z-index held during open + close animation */}
        <div className="bento-cell bento-banner" style={{ zIndex: bannerZ ? 50 : 0 }}>
          <VersionBanner open={bannerOpen} onToggle={handleBannerToggle} />
        </div>

        {/* ③ Fortune + Frontline */}
        <div className="bento-cell bento-bottom">
          <div className="bottom-grid">
            <DailyFortune noWrap />
            <FrontlineSchedule noWrap />
          </div>
        </div>

        {/* ④ News sidebar */}
        <div className="bento-cell bento-news flex flex-col">
          <NewsBoard noWrap />
        </div>

      </div>
    </div>
  )
}
