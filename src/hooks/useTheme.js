import { useState, useEffect } from 'react'

const THEME_KEY   = 'ff14navi-theme'
const PALETTE_KEY = 'ff14navi-palette'

export const THEME_PALETTES = [
  { key: 'purple',  color: '#B79CFF', lightColor: '#5D3FD3', label: '幻夜紫' },
  { key: 'gold',    color: '#F4C161', lightColor: '#8C5E00', label: '耀金' },
  { key: 'crystal', color: '#7BE7FF', lightColor: '#026D86', label: '水晶蓝' },
]

function getSaved() {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === 'light' || v === 'dark' ? v : 'auto'
  } catch {
    return 'auto'
  }
}

function getSavedPalette() {
  try {
    const v = localStorage.getItem(PALETTE_KEY)
    return ['purple', 'gold', 'crystal'].includes(v) ? v : 'purple'
  } catch {
    return 'purple'
  }
}

function isOsDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

// Shared reactive store so every component calling useTheme() stays in sync immediately
let store = {
  pref: getSaved(),
  sysDark: isOsDark(),
  palette: getSavedPalette(),
}
const listeners = new Set()

function notify() {
  const effective = store.pref === 'auto' ? (store.sysDark ? 'dark' : 'light') : store.pref
  const cl = document.documentElement.classList
  cl.toggle('dark', effective === 'dark')
  cl.toggle('light', effective === 'light')
  cl.remove('palette-gold', 'palette-crystal')
  if (store.palette === 'gold') cl.add('palette-gold')
  if (store.palette === 'crystal') cl.add('palette-crystal')

  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.content = store.pref === 'auto' ? 'light dark' : store.pref
  }

  listeners.forEach(fn => fn({ ...store }))
}

if (typeof window !== 'undefined') {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', (e) => {
    store = { ...store, sysDark: e.matches }
    notify()
  })

  // Keep theme and palette in sync across open tabs
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_KEY || e.key === PALETTE_KEY || e.key === null) {
      store = {
        ...store,
        pref: getSaved(),
        palette: getSavedPalette(),
      }
      notify()
    }
  })
}

export function useTheme() {
  const [state, setState] = useState(() => ({ ...store }))

  useEffect(() => {
    listeners.add(setState)
    notify()
    return () => { listeners.delete(setState) }
  }, [])

  const effective = state.pref === 'auto' ? (state.sysDark ? 'dark' : 'light') : state.pref

  const setPref = (next) => {
    const normalized = next === 'light' || next === 'dark' ? next : 'auto'
    try {
      if (normalized === 'auto') localStorage.removeItem(THEME_KEY)
      else localStorage.setItem(THEME_KEY, normalized)
    } catch {}
    store = { ...store, pref: normalized }
    notify()
  }

  const cycle = () => {
    const next = store.pref === 'auto' ? 'light' : store.pref === 'light' ? 'dark' : 'auto'
    setPref(next)
  }

  const setPalette = (p) => {
    const normalized = ['purple', 'gold', 'crystal'].includes(p) ? p : 'purple'
    try {
      localStorage.setItem(PALETTE_KEY, normalized)
    } catch {}
    store = { ...store, palette: normalized }
    notify()
  }

  return {
    pref: state.pref,
    effective,
    sysDark: state.sysDark,
    setPref,
    cycle,
    palette: state.palette,
    setPalette,
  }
}
