import { useState, useEffect, useLayoutEffect } from 'react'
import cnEvents from '../data/cnEvents.json'

// Eorzea Time runs at 3600 / 175 (~20.57142857x) Earth time
const EORZEA_MULTIPLIER = 3600 / 175

export function useEorzeaTime() {
  const [et, setEt] = useState(() => {
    const mins = Math.floor((Date.now() * EORZEA_MULTIPLIER) / 60000)
    return `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
  })

  useEffect(() => {
    const id = setInterval(() => {
      const mins = Math.floor((Date.now() * EORZEA_MULTIPLIER) / 60000)
      setEt(`${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`)
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return et
}

export default function EorzeaDock({ route = 'home' }) {
  const et = useEorzeaTime()
  const [visible, setVisible] = useState(false)

  useLayoutEffect(() => {
    setVisible(window.scrollY > 240)
  }, [route])

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 240)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const patchVersion = cnEvents?.patch?.version

  const scrollToTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <aside
      aria-label="艾欧泽亚实时状态与返回顶部"
      className="eorzea-dock"
      data-visible={visible}
      aria-hidden={!visible}
      inert={visible ? undefined : ''}
    >
      <span
        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
        style={{
          border: '2px solid var(--status-live)',
          boxShadow: '0 0 10px var(--status-live)',
        }}
        aria-hidden="true"
      />
      <span className="tabular-nums text-[0.8125rem] font-bold" style={{ color: 'var(--text-primary)' }}>
        ET {et}
      </span>

      {patchVersion && (
        <>
          <span className="w-px h-3.5" style={{ background: 'var(--glass-border-strong)' }} aria-hidden="true" />
          <span className="tabular-nums text-[0.8125rem] font-medium" style={{ color: 'var(--text-muted)' }}>
            {patchVersion}
          </span>
        </>
      )}

      <span className="w-px h-3.5" style={{ background: 'var(--glass-border-strong)' }} aria-hidden="true" />
      <button
        type="button"
        tabIndex={visible ? 0 : -1}
        onClick={scrollToTop}
        className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:bg-[var(--glass-control)]"
        style={{ color: 'var(--text-primary)', transition: 'background-color 0.15s var(--ease-out)' }}
        title="返回顶部"
        aria-label="返回顶部"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m18 15-6-6-6 6" />
        </svg>
      </button>
    </aside>
  )
}
