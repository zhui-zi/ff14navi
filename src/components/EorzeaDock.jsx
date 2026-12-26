import { useState, useEffect, useLayoutEffect } from 'react'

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

  const scrollToTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <button
      type="button"
      className="eorzea-dock"
      data-visible={visible}
      aria-hidden={!visible}
      inert={visible ? undefined : ''}
      tabIndex={visible ? 0 : -1}
      onClick={scrollToTop}
      title="返回顶部"
      aria-label="返回顶部"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m18 15-6-6-6 6" />
      </svg>
    </button>
  )
}
