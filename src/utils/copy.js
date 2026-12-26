// Accessible copy-to-clipboard manager using Invoker Commands (`command="--copy"`)
// with automatic fallback when `CommandEvent` is unsupported, plus VoiceOver live-region dedup.

let initialized = false
let lastMessage = ''
const timers = new WeakMap()

function legacyCopy(text) {
  const previousFocus = document.activeElement
  const field = Object.assign(document.createElement('textarea'), { value: text })
  field.setAttribute('readonly', '')
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0'
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy')
  } finally {
    field.remove()
    previousFocus?.focus?.({ preventScroll: true })
  }
}

function report(button, ok) {
  const tip = button.nextElementSibling
  clearTimeout(timers.get(button))
  button.removeAttribute('data-copied')
  button.removeAttribute('data-failed')

  let message = ok ? '已复制' : '复制失败'
  if (message === lastMessage) message += '\u00A0'
  lastMessage = message

  if (tip) tip.textContent = ''
  void button.offsetWidth
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '')
  requestAnimationFrame(() => {
    if (tip) tip.textContent = message
  })

  timers.set(
    button,
    setTimeout(() => {
      button.removeAttribute('data-copied')
      button.removeAttribute('data-failed')
      if (tip) tip.textContent = ''
    }, 2000),
  )
}

async function performCopy(button, target) {
  const text = target.matches('input, textarea')
    ? target.value
    : (target.innerText || target.textContent || '').trim()
  if (!text) return
  try {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      if (!legacyCopy(text)) throw new Error('Copy failed')
    }
    report(button, true)
  } catch {
    report(button, false)
  }
}

export function initCopyCommands() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  if ('CommandEvent' in window) {
    document.addEventListener(
      'command',
      (event) => {
        if (event.command === '--copy' && event.source && event.target) {
          performCopy(event.source, event.target)
        }
      },
      true,
    )
  } else {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return
      const button = event.target?.closest?.('button[command="--copy"]')
      if (!button) return
      const targetId = button.getAttribute('commandfor')
      if (!targetId) return
      const target = document.getElementById(targetId)
      if (target) performCopy(button, target)
    })
  }
}
