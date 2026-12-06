import { useState, useEffect, useRef, useId, useCallback } from 'react'
import { attachDialogFallbacks, closeDialogAnimated } from '../utils/dialog'

const STYLES = [
  { id: 'basic',  label: '默认', dot: '#94A3B8' },
  { id: 'blue',   label: '蓝',   dot: '#60A5FA' },
  { id: 'green',  label: '绿',   dot: '#4ADE80' },
  { id: 'red',    label: '红',   dot: '#F87171' },
  { id: 'pink',   label: '粉',   dot: '#F472B6' },
  { id: 'orange', label: '橙',   dot: '#FB923C' },
  { id: 'teal',   label: '青',   dot: '#2DD4BF' },
  { id: 'violet', label: '紫',   dot: '#C084FC' },
  { id: 'yellow', label: '黄',   dot: '#FACC15' },
  { id: 'brown',  label: '棕',   dot: '#D6B09A' },
]

export default function AddLinkModal({ open, onAdd, onClose }) {
  const [name, setName]   = useState('')
  const [url, setUrl]     = useState('')
  const [style, setStyle] = useState('basic')
  const [error, setError] = useState('')
  const dialogRef = useRef(null)
  const nameRef   = useRef(null)
  const titleId   = useId()

  const requestClose = useCallback(() => {
    const dialog = dialogRef.current
    if (dialog?.open) {
      closeDialogAnimated(dialog)
    } else {
      onClose()
    }
  }, [onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined
    if (open) {
      setName('')
      setUrl('')
      setStyle('basic')
      setError('')
      if (!dialog.open) dialog.showModal()
      nameRef.current?.focus()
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
      onClose()
    }
    dialog.addEventListener('close', handleClose)
    const detach = attachDialogFallbacks(dialog, requestClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      detach()
    }
  }, [onClose, requestClose])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!name.trim()) { setError('请输入链接名称'); return }
    let normalizedUrl = url.trim()
    if (!normalizedUrl) { setError('请输入链接地址'); return }
    if (!/^https?:\/\//i.test(normalizedUrl)) normalizedUrl = 'https://' + normalizedUrl
    try { new URL(normalizedUrl) } catch { setError('链接地址格式不正确'); return }

    onAdd({ id: Date.now().toString(), name: name.trim(), url: normalizedUrl, style })
    requestClose()
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="glass-dialog"
    >
      <div className="p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 id={titleId} className="text-[1.125rem] font-bold m-0" style={{ color: 'var(--text-primary)' }}>
            添加自定义链接
          </h2>
          <button
            type="button"
            onClick={requestClose}
            className="glass-icon-btn w-8 h-8"
            aria-label="关闭弹窗"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label htmlFor={`${titleId}-name`} className="block text-[0.8125rem] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              链接名称
            </label>
            <input
              id={`${titleId}-name`}
              ref={nameRef}
              autoFocus
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setError('') }}
              placeholder="例如：常用配装计算器"
              className="glass-inset glass-input w-full px-3.5 py-2.5 rounded-xl text-[0.875rem]"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div className="mb-4">
            <label htmlFor={`${titleId}-url`} className="block text-[0.8125rem] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              链接地址
            </label>
            <input
              id={`${titleId}-url`}
              type="url"
              value={url}
              onChange={e => { setUrl(e.target.value); setError('') }}
              placeholder="https://..."
              className="glass-inset glass-input w-full px-3.5 py-2.5 rounded-xl text-[0.875rem]"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div className="mb-4">
            <span id={`${titleId}-color`} className="block text-[0.8125rem] font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
              标记色
            </span>
            <div role="radiogroup" aria-labelledby={`${titleId}-color`} className="flex flex-wrap gap-1.5">
              {STYLES.map(s => {
                const active = style === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-active={active}
                    onClick={() => setStyle(s.id)}
                    className="glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[0.8125rem] font-medium select-none"
                  >
                    <span className="w-2 h-2 rounded-full" style={{ background: s.dot }} aria-hidden="true" />
                    <span>{s.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {name && (
            <div className="mb-4 flex items-center gap-2">
              <span className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>预览</span>
              <span className={`link-chip chip-${style} inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-[0.875rem] font-medium pointer-events-none`}>
                {style !== 'basic' && <span className="chip-dot" aria-hidden="true" />}
                <span>{name}</span>
              </span>
            </div>
          )}

          {error && (
            <p className="text-[0.8125rem] mb-4 m-0" style={{ color: 'var(--status-danger)' }} role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={requestClose}
              className="glass-pill px-5 py-2 rounded-full text-[0.875rem] font-medium"
            >
              取消
            </button>
            <button
              type="submit"
              className="glass-btn-primary px-5 py-2 rounded-full text-[0.875rem]"
            >
              确认添加
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
