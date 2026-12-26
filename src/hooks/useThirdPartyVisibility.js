import { useState, useCallback, useEffect } from 'react'

const STORAGE_KEY = 'ff14navi-show-third-party'

function readStoredPreference() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === '1') return { showThirdParty: true, hasDecided: true }
    if (raw === '0') return { showThirdParty: false, hasDecided: true }
  } catch {}
  return { showThirdParty: false, hasDecided: false }
}

export function useThirdPartyVisibility() {
  const [state, setState] = useState(readStoredPreference)

  const setShowThirdParty = useCallback((nextValue) => {
    const enabled = Boolean(nextValue)
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0')
    } catch {}
    setState({ showThirdParty: enabled, hasDecided: true })
  }, [])

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setState(readStoredPreference())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return {
    showThirdParty: state.showThirdParty,
    hasDecided: state.hasDecided,
    setShowThirdParty,
  }
}
