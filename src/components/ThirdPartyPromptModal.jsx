import { useEffect, useRef, useId, useCallback } from 'react'
import { attachDialogFallbacks, closeDialogAnimated } from '../utils/dialog'

export default function ThirdPartyPromptModal({ open, onChoose }) {
  const dialogRef = useRef(null)
  const decidedRef = useRef(false)
  const titleId = useId()
  const descId = useId()

  const requestClose = useCallback(() => {
    const dialog = dialogRef.current
    if (dialog?.open) {
      closeDialogAnimated(dialog)
    }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined
    if (open) {
      decidedRef.current = false
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      closeDialogAnimated(dialog)
    }
    return undefined
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined
    const handleClose = () => {
      dialog.returnValue = ''
      if (!decidedRef.current) {
        decidedRef.current = true
        onChoose(false)
      }
    }
    dialog.addEventListener('close', handleClose)
    const detach = attachDialogFallbacks(dialog, requestClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      detach()
    }
  }, [onChoose, requestClose])

  const handleSelect = (enabled) => {
    decidedRef.current = true
    onChoose(enabled)
    requestClose()
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      aria-describedby={descId}
      className="glass-dialog prompt-dialog"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent)',
              }}
              aria-hidden="true"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                <path d="M12 8v4" />
                <path d="M12 16h.01" />
              </svg>
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="text-[1.0625rem] font-bold m-0" style={{ color: 'var(--text-primary)' }}>
                第三方插件与工具显示设置
              </h2>
              <p className="text-[0.75rem] mt-0.5 mb-0" style={{ color: 'var(--text-muted)' }}>
                首次访问偏好确认 · 默认关闭
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSelect(false)}
            className="glass-icon-btn w-8 h-8 flex-shrink-0"
            aria-label="关闭并保持默认隐藏"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div id={descId} className="flex flex-col gap-2.5 text-[0.875rem] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <p className="m-0">
            本站默认仅展示官方资源与常规网页导航。是否同时开启显示第三方插件及辅助工具内容？
          </p>
          <ul className="m-0 pl-4 flex flex-col gap-1 text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
            <li>顶部「插件库」入口（Dalamud 第三方插件聚合目录）</li>
            <li>导航中的卫月 / Dalamud、ACT、PostNamazu、Mod 站等相关网址</li>
          </ul>
          <p className="text-[0.8125rem] m-0" style={{ color: 'var(--text-muted)' }}>
            选择将保存在当前浏览器，你随时可在顶部「设置」中重新切换。
          </p>
        </div>

        <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => handleSelect(false)}
            className="glass-pill px-4 h-10 rounded-full text-[0.875rem] font-medium"
          >
            暂不显示（默认）
          </button>
          <button
            type="button"
            onClick={() => handleSelect(true)}
            className="glass-btn-primary px-5 h-10 rounded-full text-[0.875rem]"
          >
            开启显示
          </button>
        </div>
      </div>
    </dialog>
  )
}
