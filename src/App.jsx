import { useState, useCallback, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { flushSync } from 'react-dom'
import { useTheme } from './hooks/useTheme'
import { useBackground } from './hooks/useBackground'
import { useThirdPartyVisibility } from './hooks/useThirdPartyVisibility'
import { preloadDalamudPlugins } from './hooks/useDalamudPlugins'
import BackgroundLayer from './components/BackgroundLayer'
import AppearanceModal from './components/AppearanceModal'
import ThirdPartyPromptModal from './components/ThirdPartyPromptModal'
import PluginsGate from './components/PluginsGate'
import Header from './components/Header'
import SearchBar from './components/SearchBar'
import DashboardSection from './components/DashboardSection'
import TabNav from './components/TabNav'
import LinksSection from './components/LinksSection'
import AddLinkModal from './components/AddLinkModal'
import EorzeaDock from './components/EorzeaDock'
import { tabs, categories, getVisibleCategories } from './data/links'

const loadPluginsPage = () => import('./components/PluginsPage')
const PluginsPage = lazy(loadPluginsPage)

const STORAGE_KEY   = 'ff14navi-custom-links'
const COL_KEY       = 'ff14navi-columns'
const CAT_ORDER_KEY = 'ff14navi-cat-order'

function resolveRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/'
  if (clean === '/plugins' || clean.startsWith('/plugins/')) return 'plugins'
  return 'home'
}

function loadCustomLinks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function loadColumns() {
  const v = parseInt(localStorage.getItem(COL_KEY), 10)
  return v >= 1 && v <= 4 ? v : 2
}

function loadCatOrder() {
  const allIds = categories.map(c => c.id)
  try {
    const raw = JSON.parse(localStorage.getItem(CAT_ORDER_KEY))
    const saved = Array.isArray(raw) ? raw.filter(id => allIds.includes(id)) : []
    if (saved.length > 0) {
      const missing = allIds.filter(id => !saved.includes(id))
      if (missing.length === 0) return saved
      const result = [...saved]
      for (const id of missing) {
        const nat = allIds.indexOf(id)
        let pos = result.length
        for (let i = nat - 1; i >= 0; i--) {
          const p = result.indexOf(allIds[i])
          if (p !== -1) { pos = p + 1; break }
        }
        result.splice(pos, 0, id)
      }
      return result
    }
  } catch {}
  return allIds
}

export default function App() {
  const theme = useTheme()
  const bg = useBackground()
  const { showThirdParty, hasDecided, setShowThirdParty } = useThirdPartyVisibility()
  const [route, setRoute]                     = useState(() => resolveRoute(window.location.pathname))
  const [visitedHome, setVisitedHome]         = useState(() => resolveRoute(window.location.pathname) === 'home')
  const [visitedPlugins, setVisitedPlugins]   = useState(() => resolveRoute(window.location.pathname) === 'plugins')
  const [hasSwitchedRoute, setHasSwitchedRoute] = useState(false)
  const [fallbackAnim, setFallbackAnim]       = useState(null)
  const [activeTab, setActiveTab]             = useState('all')
  const [customLinks, setCustomLinks]         = useState(loadCustomLinks)
  const [showModal, setShowModal]             = useState(false)
  const [showAppearanceModal, setShowAppearanceModal] = useState(false)
  const [columnCount, setColumnCount]         = useState(loadColumns)
  const [catOrder, setCatOrder]               = useState(loadCatOrder)
  const mainRef = useRef(null)
  const routeRef = useRef(route)
  routeRef.current = route
  const showThirdPartyRef = useRef(showThirdParty)
  showThirdPartyRef.current = showThirdParty
  const navSeqRef = useRef(0)
  const activeTransitionRef = useRef(null)

  // Drop cached PluginsPage subtree if third-party visibility is disabled
  useEffect(() => {
    if (!showThirdParty) setVisitedPlugins(false)
  }, [showThirdParty])

  const preloadPlugins = useCallback(() => {
    loadPluginsPage()
    preloadDalamudPlugins()
  }, [])

  // Preload /plugins chunk and data during idle time only when third-party plugins are enabled
  useEffect(() => {
    if (!showThirdParty || route === 'plugins') return undefined
    const id = window.requestIdleCallback
      ? window.requestIdleCallback(preloadPlugins, { timeout: 2000 })
      : setTimeout(preloadPlugins, 900)
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(id)
      else clearTimeout(id)
    }
  }, [showThirdParty, route, preloadPlugins])

  const transitionToRoute = useCallback(async (nextRoute, pushHistory = true) => {
    if (nextRoute === routeRef.current) return
    const navSeq = ++navSeqRef.current
    const direction = nextRoute === 'plugins' ? 'forward' : 'backward'

    // Ensure lazy chunk & catalog data are ready before starting the view transition snapshot
    if (nextRoute === 'plugins' && showThirdPartyRef.current) {
      await Promise.all([loadPluginsPage(), preloadDalamudPlugins()])
      if (navSeq !== navSeqRef.current || nextRoute === routeRef.current) return
    }

    const resetScrollInstant = () => {
      try {
        window.scrollTo({ top: 0, behavior: 'instant' })
      } catch {
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
      }
    }

    const commit = (useFallbackAnim = false) => {
      if (pushHistory) {
        const targetPath = nextRoute === 'plugins' ? '/plugins' : '/'
        if (window.location.pathname !== targetPath) {
          window.history.pushState(null, '', targetPath)
        }
      }
      resetScrollInstant()
      if (nextRoute === 'home') setVisitedHome(true)
      if (nextRoute === 'plugins' && showThirdPartyRef.current) setVisitedPlugins(true)
      setHasSwitchedRoute(true)
      setFallbackAnim(useFallbackAnim ? direction : null)
      setRoute(nextRoute)
    }

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (document.startViewTransition && !prefersReduced) {
      document.documentElement.dataset.navDirection = direction
      let transition
      try {
        transition = document.startViewTransition({
          update: () => flushSync(() => commit(false)),
          types: [direction],
        })
      } catch {
        // Fallback for browsers with startViewTransition(callback) but without options/types object
        transition = document.startViewTransition(() => flushSync(() => commit(false)))
      }
      activeTransitionRef.current = transition
      transition.ready.catch(() => {
        // If the browser skips the view transition, fall back to a directional CSS entrance
        if (activeTransitionRef.current === transition) {
          setFallbackAnim(direction)
        }
      })
      transition.finished.finally(() => {
        if (activeTransitionRef.current === transition) {
          activeTransitionRef.current = null
          delete document.documentElement.dataset.navDirection
        }
        mainRef.current?.focus({ preventScroll: true })
      })
    } else {
      commit(!prefersReduced)
      requestAnimationFrame(() => {
        mainRef.current?.focus({ preventScroll: true })
      })
    }
  }, [])

  useEffect(() => {
    const onPopState = () => {
      const next = resolveRoute(window.location.pathname)
      transitionToRoute(next, false)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [transitionToRoute])

  useEffect(() => {
    document.title =
      route === 'plugins' && showThirdParty
        ? 'Dalamud 第三方插件库 · 背水咖啡厅 The Last Stand'
        : '背水咖啡厅 The Last Stand · FF14 工具导航站'
  }, [route, showThirdParty])

  const navigate = useCallback(
    (nextRoute) => {
      transitionToRoute(nextRoute, true)
    },
    [transitionToRoute],
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customLinks))
  }, [customLinks])

  useEffect(() => {
    localStorage.setItem(COL_KEY, columnCount)
  }, [columnCount])

  useEffect(() => {
    localStorage.setItem(CAT_ORDER_KEY, JSON.stringify(catOrder))
  }, [catOrder])

  useEffect(() => {
    const allIds = categories.map(c => c.id)
    const hasMissing = allIds.some(id => !catOrder.includes(id))
    if (hasMissing) setCatOrder(loadCatOrder())
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [isSorting, setIsSorting] = useState(false)
  const [linkSort,  setLinkSort]  = useState('default')
  useEffect(() => { setIsSorting(false) }, [activeTab])

  const resetCatOrder = useCallback(() => {
    setCatOrder(categories.map(c => c.id))
  }, [])

  const handleAddLink = useCallback((link) => {
    setCustomLinks(prev => [link, ...prev])
  }, [])

  const handleDeleteLink = useCallback((id) => {
    setCustomLinks(prev => prev.filter(l => l.id !== id))
  }, [])

  const visibleLinkCount = useMemo(() => {
    const visibleCats = getVisibleCategories(showThirdParty)
    const cats = activeTab !== 'all' ? visibleCats.filter(c => c.tab === activeTab) : visibleCats
    const base = cats.reduce((sum, c) => sum + c.links.length, 0)
    return activeTab === 'all' ? base + customLinks.length : base
  }, [activeTab, customLinks.length, showThirdParty])

  const handleEnableFromGate = useCallback(() => {
    preloadPlugins()
    setVisitedPlugins(true)
    setShowThirdParty(true)
  }, [preloadPlugins, setShowThirdParty])

  const handleLeaveGateToHome = useCallback(() => {
    if (!hasDecided) setShowThirdParty(false)
    navigate('home')
  }, [hasDecided, setShowThirdParty, navigate])

  return (
    <div id="top" className="relative min-h-[100dvh] flex flex-col">
      <BackgroundLayer
        imageUrl={bg.activeImageUrl}
        blur={bg.settings.blur}
        dim={bg.settings.dim}
        effectiveTheme={theme.effective}
      />

      <div className="relative z-10 flex-1 flex flex-col">
        <Header
          route={route}
          onNavigate={navigate}
          onPrefetchPlugins={preloadPlugins}
          showThirdParty={showThirdParty}
          themePref={theme.pref}
          themeEffective={theme.effective}
          palette={theme.palette}
          bgMode={bg.settings.mode}
          onOpenAppearance={() => setShowAppearanceModal(true)}
        />

        <main
          ref={mainRef}
          tabIndex={-1}
          data-skip-enter={hasSwitchedRoute ? 'true' : undefined}
          className="route-stage relative z-0 flex-1 pb-12 outline-none"
        >
          {visitedHome && (
            <div
              className="spa-view"
              data-active={route === 'home'}
              data-fallback-anim={route === 'home' && fallbackAnim ? fallbackAnim : undefined}
              onAnimationEnd={route === 'home' && fallbackAnim ? () => setFallbackAnim(null) : undefined}
              aria-hidden={route !== 'home' || undefined}
              inert={route !== 'home' ? '' : undefined}
            >
              <SearchBar active={route === 'home'} />
              <DashboardSection />
              <TabNav
                tabs={tabs}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                columnCount={columnCount}
                setColumnCount={setColumnCount}
                isSorting={isSorting}
                setIsSorting={setIsSorting}
                onResetCatOrder={resetCatOrder}
                linkSort={linkSort}
                onToggleLinkSort={() => setLinkSort(s => s === 'default' ? 'alpha' : 'default')}
                totalLinks={visibleLinkCount}
              />
              <LinksSection
                activeTab={activeTab}
                customLinks={customLinks}
                onDeleteCustomLink={handleDeleteLink}
                columnCount={columnCount}
                onOpenAddModal={() => setShowModal(true)}
                catOrder={catOrder}
                setCatOrder={setCatOrder}
                isSorting={isSorting}
                linkSort={linkSort}
                showThirdParty={showThirdParty}
              />
            </div>
          )}

          {(route === 'plugins' || (showThirdParty && visitedPlugins)) && (
            <div
              className="spa-view"
              data-active={route === 'plugins'}
              data-fallback-anim={route === 'plugins' && fallbackAnim ? fallbackAnim : undefined}
              onAnimationEnd={route === 'plugins' && fallbackAnim ? () => setFallbackAnim(null) : undefined}
              aria-hidden={route !== 'plugins' || undefined}
              inert={route !== 'plugins' ? '' : undefined}
            >
              {showThirdParty ? (
                <Suspense
                  fallback={
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
                      <div className="skeleton h-8 w-64 rounded-xl mb-4" />
                      <div className="skeleton h-12 w-full rounded-full mb-5" />
                      <div className="plugin-grid">
                        {Array.from({ length: 6 }).map((_, i) => (
                          <div key={i} className="glass-surface rounded-2xl p-4 h-44 skeleton" />
                        ))}
                      </div>
                    </div>
                  }
                >
                  <PluginsPage active={route === 'plugins'} />
                </Suspense>
              ) : (
                <PluginsGate
                  onEnable={handleEnableFromGate}
                  onGoHome={handleLeaveGateToHome}
                />
              )}
            </div>
          )}
        </main>

        <footer
          className="relative z-0 text-center pt-10 pb-24 px-4"
          style={{ borderTop: '1px solid var(--glass-border)', color: 'var(--text-muted)' }}
        >
          <p className="text-[0.875rem] font-medium mb-2.5" style={{ color: 'var(--text-secondary)' }}>
            固执己见的最终幻想14导航站。其中 100% 的代码由 LLM 生成。
          </p>
          <p className="text-[0.8125rem] mb-2" style={{ color: 'var(--text-faint)' }}>
            FINAL FANTASY XIV © SQUARE ENIX
          </p>
          <p className="text-[0.8125rem] leading-relaxed flex flex-wrap items-center justify-center gap-x-2 gap-y-1" style={{ color: 'var(--text-muted)' }}>
            <span className="whitespace-nowrap">Built with React</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">Powered by Cloudflare Pages</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://keita.cc/"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap underline underline-offset-4 hover:text-[var(--text-primary)]"
              style={{ transition: 'color 0.16s var(--ease-out)' }}
            >
              黑川启太
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/zhui-zi/ff14navi"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap underline underline-offset-4 hover:text-[var(--text-primary)]"
              style={{ transition: 'color 0.16s var(--ease-out)' }}
            >
              GitHub
            </a>
          </p>
        </footer>
      </div>

      <AddLinkModal
        open={showModal}
        onAdd={handleAddLink}
        onClose={() => setShowModal(false)}
      />

      <AppearanceModal
        open={showAppearanceModal}
        onClose={() => setShowAppearanceModal(false)}
        theme={theme}
        bg={bg}
        showThirdParty={showThirdParty}
        onSetShowThirdParty={setShowThirdParty}
      />

      <ThirdPartyPromptModal
        open={!hasDecided && route === 'home'}
        onChoose={setShowThirdParty}
      />

      <EorzeaDock route={route} />
    </div>
  )
}
