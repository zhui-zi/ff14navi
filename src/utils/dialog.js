// Native <dialog> progressive enhancement helpers:
// 1. Light-dismiss fallback when `closedby="any"` is unsupported (Safari)
// 2. Top-layer exit animation fallback when `overlay` or discrete `display` transition is unsupported

let supportsDisplayTransition

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false
  }
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  getComputedStyle(probe).display
  probe.style.display = 'none'
  supportsDisplayTransition = getComputedStyle(probe).display === 'block'
  probe.remove()
  return supportsDisplayTransition
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay())
}

export async function closeDialogAnimated(dialog) {
  if (!dialog || !dialog.open) return
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '')
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map(a => a.finished)),
        new Promise(r => setTimeout(r, 400)),
      ])
    }
    if (!dialog.hasAttribute('data-closing')) return
    dialog.removeAttribute('data-closing')
  }
  if (dialog.open) dialog.close()
}

export function attachDialogFallbacks(dialog, onRequestClose) {
  if (!dialog) return () => {}
  const cleanups = []

  // Route Esc / native cancel through animated close when exit fallback is needed
  const handleCancel = (e) => {
    if (!supportsTopLayerExit()) {
      e.preventDefault()
      onRequestClose()
    }
  }
  dialog.addEventListener('cancel', handleCancel)
  cleanups.push(() => dialog.removeEventListener('cancel', handleCancel))

  // Pointer-position light-dismiss fallback for browsers lacking HTMLDialogElement.closedBy
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const onPointerDown = (e) => { pressedOutside = isOutside(e) }
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        pressedOutside = false
        onRequestClose()
      }
    }
    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)
    cleanups.push(() => {
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    })
  }

  return () => cleanups.forEach(fn => fn())
}
