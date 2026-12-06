import { useEffect } from 'react'

// Progressive-enhancement scroll fade fallback (IntersectionObserver)
// when CSS scroll-driven animations (animation-timeline: scroll()) are unavailable.
export function useScrollFade(ref, depKey) {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (typeof CSS !== 'undefined' && CSS.supports('animation-timeline', 'scroll()')) {
      return undefined
    }

    const first = el.firstElementChild
    const last = el.lastElementChild
    if (!first || !last) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) {
          if (target === first) el.classList.toggle('more-start', intersectionRatio < 1)
          if (target === last) el.classList.toggle('more-end', intersectionRatio < 1)
        }
      },
      { root: el, threshold: 1, rootMargin: '1px' },
    )

    observer.observe(first)
    observer.observe(last)
    return () => observer.disconnect()
  }, [ref, depKey])
}

// Smoothly scroll a selected tab into view inside its horizontal rail only (never scrolling the page).
export function scrollTabIntoView(el) {
  if (!el || typeof el.scrollIntoView !== 'function') return
  try {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' })
  } catch {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}
