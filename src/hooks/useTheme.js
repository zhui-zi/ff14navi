import { useState, useEffect } from 'react'

const THEME_KEY   = 'ff14navi-theme'
const PALETTE_KEY = 'ff14navi-palette'

function getSaved() {
  const v = localStorage.getItem(THEME_KEY)
  return v === 'light' || v === 'dark' ? v : 'auto'
}

function getSavedPalette() {
  const v = localStorage.getItem(PALETTE_KEY)
  return ['purple', 'gold', 'crystal'].includes(v) ? v : 'purple'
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
  listeners.forEach(fn => fn({ ...store }))
}

if (typeof window !== 'undefined') {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', (e) => {
    store = { ...store, sysDark: e.matches }
    notify()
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

  const cycle = () => {
    const next = store.pref === 'auto' ? 'light' : store.pref === 'light' ? 'dark' : 'auto'
    if (next === 'auto') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, next)
    store = { ...store, pref: next }
    notify()
  }

  const setPalette = (p) => {
    localStorage.setItem(PALETTE_KEY, p)
    store = { ...store, palette: p }
    notify()
  }

  return { pref: state.pref, effective, cycle, palette: state.palette, setPalette }
}
