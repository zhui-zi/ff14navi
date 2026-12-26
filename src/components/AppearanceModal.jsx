import { useState, useEffect, useRef, useId, useCallback } from 'react'
import { THEME_PALETTES } from '../hooks/useTheme'
import { attachDialogFallbacks, closeDialogAnimated } from '../utils/dialog'

const THEME_MODES = [
  { id: 'auto',  label: '跟随系统' },
  { id: 'light', label: '浅色' },
  { id: 'dark',  label: '深色' },
]

const BG_MODES = [
  { id: 'default', label: '默认流光' },
  { id: 'bing',    label: 'Bing 每日壁纸', shortLabel: 'Bing 壁纸' },
  { id: 'custom',  label: '自定义背景' },
]

function formatBingDate(yyyymmdd) {
  if (!yyyymmdd || yyyymmdd.length !== 8) return ''
  return `${yyyymmdd.slice(0, 4)}.${yyyymmdd.slice(4, 6)}.${yyyymmdd.slice(6, 8)}`
}

function ThemeModeIcon({ mode }) {
  if (mode === 'light') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    )
  }
  if (mode === 'dark') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    )
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  )
}

export default function AppearanceModal({
  open,
  onClose,
  theme,
  bg,
  showThirdParty = false,
  onSetShowThirdParty,
}) {
  const { pref, effective, sysDark, setPref, palette, setPalette } = theme
  const {
    settings,
    updateSettings,
    activeImageUrl,
    localObjectUrl,
    bingMeta,
    bingLoading,
    bingError,
    uploadLocalImage,
    clearLocalImage,
    setCustomUrl,
    resetVisualParams,
  } = bg

  const [urlInput, setUrlInput] = useState(settings.customUrl || '')
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [dragging, setDragging] = useState(false)
  const [testingUrl, setTestingUrl] = useState(false)

  const dialogRef = useRef(null)
  const fileRef = useRef(null)
  const titleId = useId()
  const blurId = useId()
  const dimId = useId()
  const urlId = useId()
  const thirdPartySwitchId = useId()
  const thirdPartyDescId = useId()

  useEffect(() => {
    if (typeof window !== 'undefined' && !('switch' in HTMLInputElement.prototype)) {
      import('input-switch-polyfill/input-switch-polyfill.css')
      import('input-switch-polyfill')
    }
  }, [])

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
      setUrlInput(settings.customUrl || '')
      setErrorMsg('')
      setStatusMsg('')
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      closeDialogAnimated(dialog)
    }
    return undefined
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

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

  const handleFile = async (file) => {
    if (!file) return
    setErrorMsg('')
    setStatusMsg('')
    try {
      await uploadLocalImage(file)
      setStatusMsg(`已应用本地图片：${file.name}`)
    } catch (err) {
      setErrorMsg(err.message || '图片读取失败')
    }
  }

  const handleApplyUrl = (e) => {
    e.preventDefault()
    setErrorMsg('')
    setStatusMsg('')
    const trimmed = urlInput.trim()
    if (!trimmed) {
      setErrorMsg('请输入图片链接')
      return
    }
    let normalized = trimmed
    if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized
    try {
      new URL(normalized)
    } catch {
      setErrorMsg('链接格式不正确')
      return
    }

    setTestingUrl(true)
    const probe = new Image()
    probe.onload = () => {
      setTestingUrl(false)
      setCustomUrl(normalized)
      setStatusMsg('已应用网络图片背景')
    }
    probe.onerror = () => {
      setTestingUrl(false)
      setErrorMsg('无法加载该图片，请检查链接是否可直接访问或支持跨域展示')
    }
    probe.src = normalized
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer?.files?.[0]
    if (file) handleFile(file)
  }

  const isPhotoMode = settings.mode === 'bing' || settings.mode === 'custom'
  const currentSwatch = THEME_PALETTES.find(s => s.key === palette) ?? THEME_PALETTES[0]
  const themeHint =
    pref === 'auto'
      ? `系统当前：${sysDark ? '深色' : '浅色'}`
      : pref === 'light'
        ? '已固定浅色'
        : '已固定深色'

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="glass-dialog appearance-dialog"
    >
      <div className="p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 id={titleId} className="text-[1.125rem] font-bold m-0" style={{ color: 'var(--text-primary)' }}>
            偏好设置
          </h2>
          <button
            type="button"
            autoFocus
            onClick={requestClose}
            className="glass-icon-btn w-8 h-8"
            aria-label="关闭偏好设置"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Section 1: Light / Dark / System Mode */}
        <div className="mb-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[0.8125rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
              深浅模式
            </span>
            <span className="text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
              {themeHint}
            </span>
          </div>
          <div
            role="group"
            aria-label="深浅模式"
            className="segmented-group w-full"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
          >
            {THEME_MODES.map(opt => {
              const active = pref === opt.id
              const ariaLabel =
                opt.id === 'auto'
                  ? `跟随系统（当前系统为${sysDark ? '深色' : '浅色'}）`
                  : `${opt.label}模式`
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  aria-label={ariaLabel}
                  data-active={active}
                  onClick={() => setPref(opt.id)}
                  className="segmented-item py-1.5 px-2 text-[0.8125rem] inline-flex items-center justify-center gap-1.5 select-none"
                >
                  <ThemeModeIcon mode={opt.id} />
                  <span>{opt.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Section 2: Accent Color Palette */}
        <div className="mb-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[0.8125rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
              主题色
            </span>
            <span className="text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
              {currentSwatch.label}
            </span>
          </div>
          <div
            role="group"
            aria-label="主题色"
            className="grid grid-cols-3 gap-2"
          >
            {THEME_PALETTES.map(s => {
              const active = palette === s.key
              const dotColor = effective === 'light' ? s.lightColor : s.color
              return (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={active}
                  data-active={active}
                  onClick={() => setPalette(s.key)}
                  className="glass-pill h-9 px-2.5 rounded-xl inline-flex items-center justify-center gap-2 text-[0.8125rem] font-medium select-none"
                >
                  <span
                    className="flex-shrink-0 rounded-full"
                    style={{
                      width: 10,
                      height: 10,
                      background: dotColor,
                      boxShadow: active ? `0 0 8px ${dotColor}` : 'none',
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{s.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Section 3: Feature Visibility */}
        {typeof onSetShowThirdParty === 'function' && (
          <div className="mb-4 pt-4" style={{ borderTop: '1px solid var(--glass-border)' }}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[0.8125rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
                功能显示
              </span>
              <span className="text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
                {showThirdParty ? '已开启' : '默认隐藏'}
              </span>
            </div>
            <div className="glass-inset rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor={thirdPartySwitchId}
                  className="block text-[0.875rem] font-medium cursor-pointer select-none"
                  style={{ color: 'var(--text-primary)' }}
                >
                  显示第三方插件与工具
                </label>
                <p
                  id={thirdPartyDescId}
                  className="text-[0.75rem] mt-0.5 mb-0 leading-relaxed"
                  style={{ color: 'var(--text-muted)' }}
                >
                  包含 Dalamud 插件库入口，以及卫月、ACT、Mod 等相关导航网址
                </p>
              </div>
              <input
                id={thirdPartySwitchId}
                type="checkbox"
                checked={showThirdParty}
                aria-describedby={thirdPartyDescId}
                onChange={e => onSetShowThirdParty(e.target.checked)}
                {...{ switch: '' }}
                className="glass-switch"
              />
            </div>
          </div>
        )}

        {/* Section 4: Background & Wallpaper */}
        <div className="pt-4" style={{ borderTop: '1px solid var(--glass-border)' }}>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[0.8125rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
              背景与壁纸
            </span>
          </div>

          {/* 3-way Segmented Background Mode Switcher */}
          <div
            role="tablist"
            aria-label="背景模式"
            className="segmented-group w-full mb-3.5"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
          >
            {BG_MODES.map(opt => {
              const active = settings.mode === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-active={active}
                  onClick={() => {
                    setErrorMsg('')
                    setStatusMsg('')
                    updateSettings({ mode: opt.id })
                  }}
                  className="segmented-item py-1.5 px-1.5 sm:px-2 text-[0.8125rem] text-center whitespace-nowrap select-none"
                >
                  {opt.shortLabel ? (
                    <>
                      <span className="sm:hidden">{opt.shortLabel}</span>
                      <span className="hidden sm:inline">{opt.label}</span>
                    </>
                  ) : (
                    opt.label
                  )}
                </button>
              )
            })}
          </div>

          {/* Mode 1: Default Silk Backdrop */}
          {settings.mode === 'default' && (
            <div key="default" className="tray-swap flex flex-col gap-2.5">
              <div
                className="relative rounded-2xl overflow-hidden aspect-[16/9]"
                style={{
                  background: `
                    radial-gradient(ellipse 80% 65% at 18% 12%, var(--canvas-mesh-1) 0%, transparent 65%),
                    radial-gradient(ellipse 68% 60% at 90% 25%, var(--canvas-mesh-2) 0%, transparent 62%),
                    radial-gradient(ellipse 72% 55% at 72% 94%, var(--canvas-mesh-3) 0%, transparent 60%),
                    var(--canvas-bg)
                  `,
                  border: '1px solid var(--glass-border-strong)',
                }}
              >
                <svg viewBox="0 0 640 360" fill="none" className="w-full h-full" aria-hidden="true">
                  <path
                    d="M-40 330 C 130 280, 290 200, 680 86 L 680 390 L -40 390 Z"
                    fill="var(--wave-fill-1)"
                    fillOpacity="0.18"
                  />
                  <path
                    d="M-40 330 C 130 280, 290 200, 680 86"
                    stroke="var(--ribbon-stroke-1)"
                    strokeWidth="2"
                  />
                  <path
                    d="M-30 76 C 170 135, 360 55, 670 155"
                    stroke="var(--ribbon-stroke-2)"
                    strokeWidth="1.5"
                  />
                </svg>
                <div
                  className="absolute bottom-3 left-3 px-3 py-1 rounded-full text-[0.8125rem] font-medium"
                  style={{
                    background: 'var(--glass-shell)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  流光曲面 · 自适应深浅与主题色
                </div>
              </div>
              <p className="text-[0.8125rem] m-0 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                极简低噪点曲面光影背景，随主题色与深浅模式实时联动，兼顾清晰度与磨砂玻璃层次感。
              </p>
            </div>
          )}

          {/* Mode 2: Bing Daily Wallpaper */}
          {settings.mode === 'bing' && (
            <div key="bing" className="tray-swap flex flex-col gap-3">
              <div
                className="relative rounded-2xl overflow-hidden aspect-[16/9]"
                style={{
                  background: 'var(--glass-inset)',
                  border: '1px solid var(--glass-border-strong)',
                }}
              >
                {bingLoading && !bingMeta?.url ? (
                  <div className="skeleton w-full h-full" />
                ) : bingMeta?.url ? (
                  <img
                    src={bingMeta.thumbUrl || bingMeta.url}
                    alt={bingMeta.title || 'Bing 每日壁纸'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                    {bingError || '正在获取 Bing 壁纸…'}
                  </div>
                )}

                {bingMeta?.title && (
                  <div
                    className="absolute inset-x-0 bottom-0 px-3.5 py-2.5"
                    style={{
                      background: 'linear-gradient(to top, rgba(6,8,15,0.82) 0%, rgba(6,8,15,0) 100%)',
                    }}
                  >
                    <div className="text-[0.8125rem] font-semibold text-white line-clamp-1">
                      {bingMeta.title}
                    </div>
                    <div className="tabular-nums text-[0.75rem] text-white/75 mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate">{bingMeta.copyright}</span>
                      {bingMeta.startDate && (
                        <span className="flex-shrink-0">{formatBingDate(bingMeta.startDate)}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Browse past 8 days of Bing wallpapers */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                  {settings.bingIdx === 0 ? '今日必应壁纸（每日自动更新）' : `${settings.bingIdx} 天前的必应壁纸`}
                </span>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    disabled={settings.bingIdx >= 7 || bingLoading}
                    onClick={() => updateSettings(s => ({ ...s, bingIdx: Math.min(7, s.bingIdx + 1) }))}
                    className="glass-pill px-2.5 h-8 rounded-full text-[0.8125rem] font-medium disabled:opacity-35 disabled:pointer-events-none"
                  >
                    前一天
                  </button>
                  <button
                    type="button"
                    disabled={settings.bingIdx === 0 || bingLoading}
                    onClick={() => updateSettings(s => ({ ...s, bingIdx: 0 }))}
                    className="glass-pill px-2.5 h-8 rounded-full text-[0.8125rem] font-medium disabled:opacity-35 disabled:pointer-events-none"
                  >
                    今日
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Mode 3: Custom Background (Local Upload + URL) */}
          {settings.mode === 'custom' && (
            <div key="custom" className="tray-swap flex flex-col gap-3.5">
              {activeImageUrl && (
                <div
                  className="relative rounded-2xl overflow-hidden aspect-[16/9]"
                  style={{ border: '1px solid var(--glass-border-strong)' }}
                >
                  <img
                    src={activeImageUrl}
                    alt="当前自定义背景预览"
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full text-[0.75rem] font-medium"
                    style={{
                      background: 'rgba(6, 8, 15, 0.72)',
                      color: '#F4F6FB',
                      border: '1px solid rgba(255,255,255,0.16)',
                    }}
                  >
                    {settings.customType === 'local'
                      ? `本地图片${settings.customFileName ? ` · ${settings.customFileName}` : ''}`
                      : '网络图片'}
                  </div>
                </div>
              )}

              {/* Drag & drop / Click to upload local image */}
              <div
                onDragOver={e => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className="glass-inset rounded-2xl p-4 text-center"
                style={{
                  borderStyle: 'dashed',
                  borderColor: dragging ? 'var(--accent)' : 'var(--glass-border-strong)',
                  transition: 'border-color 0.16s var(--ease-out)',
                }}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={e => {
                    handleFile(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="glass-pill px-4 py-2 rounded-full text-[0.8125rem] font-medium inline-flex items-center gap-1.5"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    <span>选择本地图片</span>
                  </button>

                  {localObjectUrl && (
                    <>
                      {settings.customType !== 'local' && (
                        <button
                          type="button"
                          onClick={() => updateSettings({ customType: 'local' })}
                          className="glass-pill px-3 py-2 rounded-full text-[0.8125rem] font-medium"
                        >
                          使用已上传图片
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={clearLocalImage}
                        className="glass-pill px-3 py-2 rounded-full text-[0.8125rem] font-medium"
                        style={{ color: 'var(--status-danger)' }}
                      >
                        移除本地图
                      </button>
                    </>
                  )}
                </div>
                <p className="text-[0.75rem] mt-2 mb-0" style={{ color: 'var(--text-muted)' }}>
                  支持拖拽 JPG / PNG / WebP 至此处（最大 15 MB，仅保存在本地浏览器）
                </p>
              </div>

              {/* Network image URL input */}
              <form onSubmit={handleApplyUrl} className="flex flex-col gap-1.5">
                <label htmlFor={urlId} className="text-[0.8125rem] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  或使用网络图片链接
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id={urlId}
                    type="url"
                    value={urlInput}
                    onChange={e => { setUrlInput(e.target.value); setErrorMsg('') }}
                    placeholder="https://example.com/wallpaper.jpg"
                    className="glass-inset glass-input flex-1 min-w-0 px-3.5 py-2 rounded-xl text-[0.8125rem]"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <button
                    type="submit"
                    disabled={testingUrl}
                    className="glass-btn-primary flex-shrink-0 px-4 py-2 rounded-xl text-[0.8125rem] disabled:opacity-50"
                  >
                    {testingUrl ? '验证中…' : '应用'}
                  </button>
                </div>
              </form>

              {errorMsg && (
                <p className="text-[0.8125rem] m-0" style={{ color: 'var(--status-danger)' }} role="alert">
                  {errorMsg}
                </p>
              )}
              {statusMsg && !errorMsg && (
                <p className="text-[0.8125rem] m-0" style={{ color: 'var(--status-live)' }}>
                  {statusMsg}
                </p>
              )}
            </div>
          )}

          {/* Photo Readability Controls: Blur & Dim Veil */}
          {isPhotoMode && (
            <div
              className="mt-4 pt-4 flex flex-col gap-3"
              style={{ borderTop: '1px solid var(--glass-border)' }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[0.8125rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  画面与可读性调节
                </span>
                <button
                  type="button"
                  onClick={resetVisualParams}
                  className="text-[0.75rem] font-medium hover:underline bg-transparent border-0 p-0 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  恢复默认
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between text-[0.8125rem] mb-0.5">
                    <label htmlFor={blurId} style={{ color: 'var(--text-secondary)' }}>背景模糊</label>
                    <span className="tabular-nums font-medium" style={{ color: 'var(--text-primary)' }}>
                      {settings.blur} px
                    </span>
                  </div>
                  <input
                    id={blurId}
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={settings.blur}
                    aria-valuetext={`${settings.blur} 像素`}
                    onChange={e => updateSettings({ blur: Number(e.target.value) })}
                    className="glass-slider"
                    style={{
                      '--attr-min': 0,
                      '--attr-max': 24,
                      '--control-value': settings.blur,
                    }}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[0.8125rem] mb-0.5">
                    <label htmlFor={dimId} style={{ color: 'var(--text-secondary)' }}>遮罩深度</label>
                    <span className="tabular-nums font-medium" style={{ color: 'var(--text-primary)' }}>
                      {settings.dim}%
                    </span>
                  </div>
                  <input
                    id={dimId}
                    type="range"
                    min={0}
                    max={75}
                    step={1}
                    value={settings.dim}
                    aria-valuetext={`${settings.dim}%`}
                    onChange={e => updateSettings({ dim: Number(e.target.value) })}
                    className="glass-slider"
                    style={{
                      '--attr-min': 0,
                      '--attr-max': 75,
                      '--control-value': settings.dim,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
