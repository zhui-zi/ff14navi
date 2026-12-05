import { useMemo, useState, useEffect } from 'react'
import { useCountdown, fmtCountdown } from '../hooks/useCountdown'
import { useTheme } from '../hooks/useTheme'
import { adaptForLight } from '../utils/color'

// Rotation: 8-day cycle, resets at 23:00 CST (UTC+8) = 15:00 UTC
const KNOWN_DATE     = '2026-05-08'
const KNOWN_MAP      = 7
const RESET_HOUR_UTC = 15
const CYCLE_SECONDS  = 86400

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function getResetTime(date) {
  const d = new Date(date)
  d.setUTCHours(RESET_HOUR_UTC, 0, 0, 0)
  if (date < d) d.setUTCDate(d.getUTCDate() - 1)
  return d
}

function getMapIndex(now) {
  const knownReset = getResetTime(new Date(KNOWN_DATE + 'T12:00:00+08:00'))
  const todayReset = getResetTime(now)
  const daysDiff   = Math.round((todayReset - knownReset) / 86400000)
  return (((KNOWN_MAP - 1 + daysDiff) % 8) + 8) % 8
}

function getNextReset(now) {
  const d = new Date(now)
  d.setUTCHours(RESET_HOUR_UTC, 0, 0, 0)
  if (now >= d) d.setUTCDate(d.getUTCDate() + 1)
  return d
}

// Compute the daytime CST calendar date for a given offset from the active reset window
function getOffsetDateInfo(todayReset, offset) {
  // Shift +12h from 23:00 CST reset -> 11:00 CST on the primary daytime date, then shift +8h for UTC getters
  const cstMs = todayReset.getTime() + (offset * 86400 + 20 * 3600) * 1000
  const d = new Date(cstMs)
  const month = d.getUTCMonth() + 1
  const day = d.getUTCDate()
  const weekday = WEEKDAYS[d.getUTCDay()]
  return {
    shortDate: `${month}/${day}`,
    weekday,
    dayLabel: offset === 0 ? '今日' : offset === 1 ? '明天' : offset === 2 ? '后天' : `${month}/${day}`,
    fullLabel: offset === 0 ? '今日' : offset === 1 ? '明天' : offset === 2 ? '后天' : `${month}/${day} ${weekday}`,
  }
}

const MAPS = [
  { name: '尘封秘岩',   en: 'Seal Rock',        mode: '争夺战', color: '#A78BFA', icon: '🏰' },
  { name: '荣誉野',     en: 'Fields of Glory',  mode: '碎冰战', color: '#38BDF8', icon: '❄️' },
  { name: '昂萨哈凯尔', en: 'Onsal Hakair',     mode: '竞争战', color: '#4ADE80', icon: '🏴' },
  { name: '沃刻其特',   en: 'Worqor Chirteh',   mode: '演习战', color: '#FB923C', icon: '🐉' },
  { name: '尘封秘岩',   en: 'Seal Rock',        mode: '争夺战', color: '#A78BFA', icon: '🏰' },
  { name: '周边遗迹群', en: 'Borderland Ruins', mode: '阵地战', color: '#2DD4BF', icon: '🪨' },
  { name: '昂萨哈凯尔', en: 'Onsal Hakair',     mode: '竞争战', color: '#4ADE80', icon: '🏴' },
  { name: '沃刻其特',   en: 'Worqor Chirteh',   mode: '演习战', color: '#FB923C', icon: '🐉' },
]

function ResetCountdown({ nextReset, onRollover, compact = false }) {
  const t = useCountdown(nextReset)
  const str = fmtCountdown(t)

  useEffect(() => {
    if (!t && onRollover) onRollover()
  }, [t, onRollover])

  if (!str) {
    return (
      <span
        className={compact ? 'text-[0.8125rem] font-medium' : 'text-[0.875rem] font-semibold'}
        style={{ color: 'var(--text-muted)' }}
      >
        轮换中
      </span>
    )
  }
  return (
    <span
      className={
        compact
          ? 'tabular-nums text-[0.8125rem] font-semibold'
          : 'tabular-nums text-[0.9375rem] font-bold tracking-tight'
      }
      style={{ color: compact ? 'var(--text-secondary)' : 'var(--text-primary)' }}
    >
      {str}
    </span>
  )
}

function CycleProgress({ todayReset, accent }) {
  const calcElapsed = () => {
    const sec = Math.floor((Date.now() - todayReset.getTime()) / 1000)
    return Math.max(0, Math.min(CYCLE_SECONDS, sec))
  }
  const [elapsed, setElapsed] = useState(calcElapsed)

  useEffect(() => {
    setElapsed(calcElapsed())
    const id = setInterval(() => setElapsed(calcElapsed()), 30000)
    return () => clearInterval(id)
  }, [todayReset])

  const pct = Math.round((elapsed / CYCLE_SECONDS) * 100)

  return (
    <progress
      className="frontline-progress"
      max={CYCLE_SECONDS}
      value={elapsed}
      style={{ '--fl-accent': accent }}
      aria-label={`今日纷争前线轮换进度 ${pct}%`}
      title={`距 23:00 换图已过 ${pct}%`}
    />
  )
}

export default function FrontlineSchedule({ noWrap = false }) {
  const { effective } = useTheme()
  const adapt = c => effective === 'light' ? adaptForLight(c) : c
  const [view, setView] = useState('today')
  const [epoch, setEpoch] = useState(0)

  const { todayMap, upcoming, cycle, todayReset, nextReset } = useMemo(() => {
    const now = new Date()
    const base = getMapIndex(now)
    const reset = getResetTime(now)
    const allDays = Array.from({ length: 8 }, (_, offset) => ({
      offset,
      map: MAPS[(base + offset) % 8],
      ...getOffsetDateInfo(reset, offset),
    }))
    return {
      todayMap: allDays[0].map,
      upcoming: allDays.slice(1, 4),
      cycle: allDays,
      todayReset: reset,
      nextReset: getNextReset(now),
    }
  }, [epoch])

  const accent = adapt(todayMap.color)

  const content = (
    <article
      className="widget-cq frontline-card glass-surface rounded-[1.35rem] p-4 flex flex-col justify-between min-h-[178px] h-full"
      style={{ '--fl-accent': accent }}
      aria-label="纷争前线每日轮换"
    >
      {/* Header + Segmented View Switcher */}
      <header className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: accent, boxShadow: `0 0 8px ${accent}88` }}
            aria-hidden="true"
          />
          <h2 className="text-[0.875rem] font-semibold m-0 truncate" style={{ color: 'var(--text-primary)' }}>
            纷争前线
          </h2>
        </div>

        <div className="segmented-group flex-shrink-0" role="tablist" aria-label="纷争前线视图切换">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'today'}
            data-active={view === 'today'}
            onClick={() => setView('today')}
            className="segmented-item px-2.5 py-0.5 text-[0.8125rem] select-none"
          >
            今日
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'cycle'}
            data-active={view === 'cycle'}
            onClick={() => setView('cycle')}
            className="segmented-item px-2.5 py-0.5 text-[0.8125rem] select-none"
          >
            8日轮换
          </button>
        </div>
      </header>

      {view === 'today' ? (
        <div key="today" className="tray-swap flex-1 flex flex-col justify-between gap-3">
          {/* Featured Today Stage */}
          <div className="flex flex-col gap-2.5">
            <div className="frontline-hero">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="frontline-emblem" aria-hidden="true">
                  <span className="frontline-icon">{todayMap.icon}</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[0.8125rem] font-semibold leading-snug" style={{ color: accent }}>
                    今日 · {todayMap.mode}
                  </span>
                  <div
                    className="font-bold tracking-tight truncate leading-tight mt-0.5"
                    style={{ fontSize: '1.3125rem', color: 'var(--text-primary)', letterSpacing: '-0.025em' }}
                  >
                    {todayMap.name}
                  </div>
                  <span className="text-[0.8125rem] truncate leading-snug" style={{ color: 'var(--text-muted)' }}>
                    {todayMap.en}
                  </span>
                </div>
              </div>

              <div className="frontline-countdown">
                <div className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                  23:00 换图
                </div>
                <ResetCountdown
                  nextReset={nextReset}
                  onRollover={() => setEpoch(e => e + 1)}
                />
              </div>
            </div>

            <CycleProgress todayReset={todayReset} accent={accent} />
          </div>

          {/* Upcoming 3-Day Hairline Rail */}
          <ol className="frontline-upcoming m-0 p-0 list-none" aria-label="未来三日战区预告">
            {upcoming.map(({ offset, map, fullLabel }) => {
              const mc = adapt(map.color)
              return (
                <li key={offset} className="frontline-upcoming-item">
                  <span className="text-[0.8125rem] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {fullLabel}
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="frontline-icon text-[0.875rem]" aria-hidden="true">
                      {map.icon}
                    </span>
                    <span className="text-[0.875rem] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {map.name}
                    </span>
                  </div>
                  <span className="text-[0.8125rem] font-medium truncate" style={{ color: mc }}>
                    {map.mode}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      ) : (
        <div key="cycle" className="tray-swap flex-1 flex flex-col justify-between gap-2.5">
          <ol
            className="frontline-cycle-grid m-0 p-0 list-none"
            aria-label="8日完整战区轮换表"
          >
            {cycle.map(({ offset, map, dayLabel, weekday }) => {
              const mc = adapt(map.color)
              const isToday = offset === 0
              return (
                <li
                  key={offset}
                  className="frontline-cycle-row"
                  data-today={isToday}
                  style={{ '--fl-accent': mc }}
                  title={`${dayLabel} (${weekday}) · ${map.name} · ${map.mode}`}
                >
                  <span
                    className="frontline-cycle-day tabular-nums text-[0.8125rem] font-medium"
                    style={{ color: isToday ? mc : 'var(--text-muted)' }}
                  >
                    {dayLabel}
                  </span>
                  <div className="frontline-cycle-map">
                    <span className="frontline-icon text-[0.8125rem]" aria-hidden="true">
                      {map.icon}
                    </span>
                    <span
                      className="text-[0.8125rem] font-semibold truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {map.name}
                    </span>
                  </div>
                  <span
                    className="frontline-cycle-mode text-[0.8125rem] font-medium"
                    style={{ color: mc }}
                  >
                    {map.mode}
                  </span>
                </li>
              )
            })}
          </ol>

          <footer
            className="flex items-center justify-between gap-2 pt-2 text-[0.8125rem]"
            style={{ borderTop: '1px solid var(--glass-border)', color: 'var(--text-muted)' }}
          >
            <span>每日 23:00 (UTC+8) 自动轮换</span>
            <ResetCountdown
              nextReset={nextReset}
              onRollover={() => setEpoch(e => e + 1)}
              compact
            />
          </footer>
        </div>
      )}
    </article>
  )

  if (noWrap) return content
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-6">{content}</div>
}
