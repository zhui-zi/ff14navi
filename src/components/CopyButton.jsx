import { useEffect } from 'react'
import { initCopyCommands } from '../utils/copy'

export default function CopyButton({
  targetId,
  label = '复制',
  ariaLabel,
  className = '',
  iconOnly = false,
}) {
  useEffect(() => {
    initCopyCommands()
  }, [])

  const commandAttrs = {
    command: '--copy',
    commandfor: targetId,
  }

  return (
    <span className="copy-control">
      <button
        type="button"
        {...commandAttrs}
        aria-label={iconOnly ? ariaLabel || label : undefined}
        className={`copy-button ${className}`.trim()}
      >
        <span className="copy-icon copy-icon-default" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </span>
        <span className="copy-icon copy-icon-done" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
        {!iconOnly && <span>{label}</span>}
      </button>
      <span className="copy-tip" role="status" />
    </span>
  )
}
