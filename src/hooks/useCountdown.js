import { useState, useEffect } from 'react'

// Returns null when the target is missing or has passed; callers treat null as "expired".
function toTimestamp(target) {
  if (target == null) return null
  const ts = target instanceof Date ? target.getTime() : typeof target === 'string' ? Date.parse(target) : Number(target)
  return Number.isFinite(ts) ? ts : null
}

function calc(target) {
  const ts = toTimestamp(target)
  if (ts === null) return null
  const diff = ts - Date.now()
  if (diff <= 0) return null
  const d = Math.floor(diff / 86400000)
  const h = Math.floor((diff % 86400000) / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  return { d, h, m, s }
}

export function useCountdown(target) {
  const [t, setT] = useState(() => calc(target))
  useEffect(() => {
    setT(calc(target))
    if (toTimestamp(target) === null) return undefined
    const id = setInterval(() => setT(calc(target)), 1000)
    return () => clearInterval(id)
  }, [target])
  return t
}

export function fmtCountdown(t) {
  if (!t) return null
  const hh = String(t.h).padStart(2, '0')
  const mm = String(t.m).padStart(2, '0')
  const ss = String(t.s).padStart(2, '0')
  return t.d > 0 ? `${t.d}天 ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`
}
