import { useState, useCallback, useEffect, useMemo } from 'react'
import { useTheme } from './hooks/useTheme'
import { useBackground } from './hooks/useBackground'
import BackgroundLayer from './components/BackgroundLayer'
import BackgroundModal from './components/BackgroundModal'
import Header from './components/Header'
import SearchBar from './components/SearchBar'
import DashboardSection from './components/DashboardSection'
import TabNav from './components/TabNav'
import LinksSection from './components/LinksSection'
import AddLinkModal from './components/AddLinkModal'
import EorzeaDock from './components/EorzeaDock'
import { tabs, categories } from './data/links'

const STORAGE_KEY   = 'ff14navi-custom-links'
const COL_KEY       = 'ff14navi-columns'
const CAT_ORDER_KEY = 'ff14navi-cat-order'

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
  const { pref, effective, cycle, palette, setPalette } = useTheme()
  const bg = useBackground()
  const [activeTab, setActiveTab]     = useState('all')
  const [customLinks, setCustomLinks] = useState(loadCustomLinks)
  const [showModal, setShowModal]     = useState(false)
  const [showBgModal, setShowBgModal] = useState(false)
  const [columnCount, setColumnCount] = useState(loadColumns)
  const [catOrder, setCatOrder]       = useState(loadCatOrder)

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
    const cats = activeTab !== 'all' ? categories.filter(c => c.tab === activeTab) : categories
    const base = cats.reduce((sum, c) => sum + c.links.length, 0)
    return activeTab === 'all' ? base + customLinks.length : base
  }, [activeTab, customLinks.length])

  return (
    <div id="top" className="relative min-h-[100dvh] flex flex-col">
      <BackgroundLayer
        imageUrl={bg.activeImageUrl}
        blur={bg.settings.blur}
        dim={bg.settings.dim}
        effectiveTheme={effective}
      />

      <div className="relative z-10 flex-1 flex flex-col">
        <Header
          themePref={pref}
          themeEffective={effective}
          onCycleTheme={cycle}
          palette={palette}
          onSetPalette={setPalette}
          bgMode={bg.settings.mode}
          onOpenBgModal={() => setShowBgModal(true)}
        />

        <main className="relative z-0 flex-1 pb-12">
          <SearchBar />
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
          />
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

      <BackgroundModal
        open={showBgModal}
        onClose={() => setShowBgModal(false)}
        bg={bg}
      />

      <EorzeaDock />
    </div>
  )
}
