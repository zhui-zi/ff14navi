import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { THEME_PALETTES } from '../hooks/useTheme'
import { useEorzeaTime } from './EorzeaDock'

const GITHUB_URL = 'https://github.com/zhui-zi/ff14navi/issues'
const EMAIL = 'zhuizi@hotmail.com'

const THEME_LABELS = {
  auto: '跟随系统',
  light: '浅色模式',
  dark: '深色模式',
}

const BG_LABELS = {
  default: '默认流光',
  bing: 'Bing 每日壁纸',
  custom: '自定义背景',
}

function useDismiss(ref, open, onClose) {
  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose()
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
  }, [ref, open, onClose])
}

function DropdownMenu({ open, children }) {
  return (
    <div
      aria-hidden={!open}
      inert={open ? undefined : ''}
      style={{
        position: 'absolute',
        right: 0,
        top: 'calc(100% + 8px)',
        transformOrigin: 'top right',
        opacity: open ? 1 : 0,
        transform: open ? 'translateY(0) scale(1)' : 'translateY(-10px) scale(0.94)',
        pointerEvents: open ? 'auto' : 'none',
        transition: 'opacity 0.28s var(--ease-drawer), transform 0.48s var(--ease-spring)',
        zIndex: 50,
      }}
      className="glass-shell rounded-2xl p-2 min-w-[9.5rem]"
    >
      {children}
    </div>
  )
}

function SettingsButton({ themePref, themeEffective, palette, bgMode, onClick }) {
  const currentSwatch = THEME_PALETTES.find(s => s.key === palette) ?? THEME_PALETTES[0]
  const dotColor = themeEffective === 'light' ? currentSwatch.lightColor : currentSwatch.color
  const themeLabel = THEME_LABELS[themePref] ?? THEME_LABELS.auto
  const bgLabel = BG_LABELS[bgMode] ?? BG_LABELS.default

  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-pill relative w-9 h-9 sm:w-auto sm:px-3 rounded-full inline-flex items-center justify-center gap-2 text-[0.8125rem] font-medium select-none"
      title={`偏好设置：${themeLabel} · ${currentSwatch.label} · ${bgLabel}`}
      aria-label={`偏好设置，当前为${themeLabel}、${currentSwatch.label}、${bgLabel}`}
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="flex-shrink-0"
      >
        <line x1="21" y1="4" x2="14" y2="4" />
        <line x1="10" y1="4" x2="3" y2="4" />
        <line x1="21" y1="12" x2="12" y2="12" />
        <line x1="8" y1="12" x2="3" y2="12" />
        <line x1="21" y1="20" x2="16" y2="20" />
        <line x1="12" y1="20" x2="3" y2="20" />
        <line x1="14" y1="2" x2="14" y2="6" />
        <line x1="8" y1="10" x2="8" y2="14" />
        <line x1="16" y1="18" x2="16" y2="22" />
      </svg>
      <span className="hidden sm:inline">设置</span>
      <span
        className="hidden sm:inline-block rounded-full flex-shrink-0"
        style={{
          width: 8,
          height: 8,
          background: dotColor,
          boxShadow: `0 0 8px ${dotColor}99`,
        }}
        aria-hidden="true"
      />
      <span
        className="sm:hidden absolute right-1.5 bottom-1.5 rounded-full"
        style={{
          width: 7,
          height: 7,
          background: dotColor,
          boxShadow: '0 0 0 1.5px var(--glass-panel-solid)',
        }}
        aria-hidden="true"
      />
    </button>
  )
}

function FeedbackButton() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useDismiss(ref, open, () => setOpen(false))

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="glass-icon-btn"
        title="意见反馈"
        aria-label="意见反馈"
        aria-expanded={open}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>

      <DropdownMenu open={open}>
        <div className="px-2 py-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          意见反馈
        </div>
        <div className="flex flex-col gap-0.5 mt-1">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-[0.8125rem] font-medium hover:bg-[var(--glass-control)]"
            style={{ color: 'var(--text-primary)', transition: 'background-color 0.15s var(--ease-out)' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            GitHub Issues
          </a>
          <a
            href={`mailto:${EMAIL}`}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-[0.8125rem] font-medium hover:bg-[var(--glass-control)]"
            style={{ color: 'var(--text-primary)', transition: 'background-color 0.15s var(--ease-out)' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
            发送邮件
          </a>
        </div>
      </DropdownMenu>
    </div>
  )
}

export default function Header({
  route = 'home',
  onNavigate,
  onPrefetchPlugins,
  showThirdParty = false,
  themePref = 'auto',
  themeEffective = 'dark',
  palette = 'purple',
  bgMode = 'default',
  onOpenAppearance,
}) {
  const [scrolled, setScrolled] = useState(false)
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false, animate: false })
  const navRef = useRef(null)
  const homeTabRef = useRef(null)
  const pluginsTabRef = useRef(null)
  const hasMeasuredPillRef = useRef(false)
  const routeRef = useRef(route)
  routeRef.current = route
  const et = useEorzeaTime()

  useLayoutEffect(() => {
    setScrolled(window.scrollY > 12)
  }, [route])

  // Position the sliding glass pill behind the active route tab
  useLayoutEffect(() => {
    if (!showThirdParty) {
      hasMeasuredPillRef.current = false
      return undefined
    }
    const target = route === 'plugins' ? pluginsTabRef.current : homeTabRef.current
    if (!target) return undefined
    setPill({
      left: target.offsetLeft,
      width: target.offsetWidth,
      ready: true,
      animate: hasMeasuredPillRef.current,
    })
    hasMeasuredPillRef.current = true
    return undefined
  }, [route, showThirdParty])

  // Keep pill aligned if header responsive padding/width changes
  useEffect(() => {
    if (!showThirdParty) return undefined
    const navEl = navRef.current
    if (!navEl || typeof ResizeObserver === 'undefined') return undefined
    let first = true
    const ro = new ResizeObserver(() => {
      if (first) {
        first = false
        return
      }
      const target = routeRef.current === 'plugins' ? pluginsTabRef.current : homeTabRef.current
      if (!target) return
      setPill({
        left: target.offsetLeft,
        width: target.offsetWidth,
        ready: true,
        animate: false,
      })
    })
    ro.observe(navEl)
    return () => ro.disconnect()
  }, [showThirdParty])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleNavClick = (targetRoute) => (e) => {
    if (!onNavigate) return
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    onNavigate(targetRoute)
  }

  const BrandTag = route === 'home' ? 'h1' : 'span'

  return (
    <header className="hud-header" data-scrolled={scrolled}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Brand Identity + Primary Route Switcher */}
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
          <a
            href="/"
            onClick={handleNavClick('home')}
            className="brand-link inline-flex items-center gap-2.5 min-w-0 group"
            style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
          >
            <span
              className="brand-emblem w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{
                background: 'var(--glass-control)',
                border: '1px solid var(--glass-border-strong)',
                boxShadow: 'var(--glass-highlight)',
                color: 'var(--accent)',
              }}
              aria-hidden="true"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
              </svg>
            </span>
            <div className="hidden sm:flex min-w-0 items-baseline gap-2.5">
              <BrandTag
                className="font-bold tracking-tight truncate m-0"
                style={{
                  fontSize: 'clamp(1.0625rem, 0.95rem + 0.5vw, 1.25rem)',
                  letterSpacing: '-0.02em',
                  color: 'var(--text-primary)',
                }}
              >
                背水咖啡厅
              </BrandTag>
              <span
                className="hidden lg:inline text-[0.8125rem] font-medium truncate"
                style={{ color: 'var(--text-muted)' }}
              >
                The Last Stand
              </span>
            </div>
          </a>

          {showThirdParty && (
            <nav ref={navRef} aria-label="主站点导航" className="segmented-group nav-route-switcher relative flex-shrink-0">
              <span
                className="nav-route-pill"
                data-animate={pill.animate ? 'true' : 'false'}
                aria-hidden="true"
                style={{
                  width: pill.width,
                  transform: `translate3d(${pill.left}px, 0, 0)`,
                  opacity: pill.ready ? 1 : 0,
                }}
              />
              <a
                ref={homeTabRef}
                href="/"
                onClick={handleNavClick('home')}
                data-active={route === 'home'}
                aria-current={route === 'home' ? 'page' : undefined}
                className="segmented-item nav-route-item relative z-10 px-2.5 sm:px-3 h-7 inline-flex items-center text-[0.8125rem] whitespace-nowrap"
                style={{ textDecoration: 'none' }}
              >
                导航
              </a>
              <a
                ref={pluginsTabRef}
                href="/plugins"
                onClick={handleNavClick('plugins')}
                onPointerEnter={onPrefetchPlugins}
                onFocus={onPrefetchPlugins}
                data-active={route === 'plugins'}
                aria-current={route === 'plugins' ? 'page' : undefined}
                className="segmented-item nav-route-item relative z-10 px-2.5 sm:px-3 h-7 inline-flex items-center text-[0.8125rem] whitespace-nowrap"
                style={{ textDecoration: 'none' }}
              >
                插件库
              </a>
            </nav>
          )}
        </div>

        {/* Right: Live ET pill + Unified Appearance & Feedback Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div
            className="glass-inset h-9 px-3 rounded-full hidden sm:inline-flex items-center gap-2 select-none"
            title="艾欧泽亚时间 (Eorzea Time)"
          >
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{
                border: '1.8px solid var(--status-live)',
                boxShadow: '0 0 8px var(--status-live)',
              }}
              aria-hidden="true"
            />
            <span className="tabular-nums text-[0.8125rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
              ET {et}
            </span>
          </div>
          <span
            className="hidden sm:block w-px h-4 mx-0.5 flex-shrink-0"
            style={{ background: 'var(--glass-border-strong)' }}
            aria-hidden="true"
          />
          {onOpenAppearance && (
            <SettingsButton
              themePref={themePref}
              themeEffective={themeEffective}
              palette={palette}
              bgMode={bgMode}
              onClick={onOpenAppearance}
            />
          )}
          <FeedbackButton />
        </div>
      </div>
    </header>
  )
}
