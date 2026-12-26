import { useState, useEffect, useRef, useId, useCallback } from 'react'
import { attachDialogFallbacks, closeDialogAnimated } from '../utils/dialog'
import CopyButton from './CopyButton'

function formatDownloads(n) {
  if (!n || n <= 0) return '—'
  if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`
  return n.toLocaleString('zh-CN')
}

function formatDate(ts) {
  if (!ts) return '未知'
  const d = new Date(ts * 1000)
  if (Number.isNaN(d.getTime())) return '未知'
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

export default function PluginDetailModal({
  plugin,
  preferredRepoId = null,
  currentApiLevel = null,
  categoryLabel,
  defaultLang = 'zh',
  onClose,
}) {
  const [lang, setLang] = useState(defaultLang)
  const [iconBroken, setIconBroken] = useState(false)
  const dialogRef = useRef(null)
  const titleId = useId()
  const repoUrlBaseId = useId()
  const internalNameId = useId()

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
    if (plugin) {
      setLang(defaultLang)
      setIconBroken(false)
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      closeDialogAnimated(dialog)
    }
    return undefined
  }, [plugin, defaultLang])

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

  const hasSeparateZh = Boolean(
    plugin &&
      ((plugin.punchlineZh && plugin.punchline && plugin.punchlineZh !== plugin.punchline) ||
        (plugin.descriptionZh && plugin.description && plugin.descriptionZh !== plugin.description)),
  )

  const displayPunchline = plugin
    ? lang === 'zh'
      ? plugin.punchlineZh || plugin.punchline
      : plugin.punchline || plugin.punchlineZh
    : ''

  const displayDescription = plugin
    ? lang === 'zh'
      ? plugin.descriptionZh || plugin.description
      : plugin.description || plugin.descriptionZh
    : ''

  const showSeparateDescription =
    displayDescription && displayDescription.trim() !== displayPunchline.trim()

  const orderedSources = plugin
    ? (() => {
        const list = plugin.sources?.length
          ? [...plugin.sources]
          : [
              {
                repoId: plugin.repoId,
                repoName: plugin.repoName,
                repoUrl: plugin.repoUrl,
                version: plugin.version,
                testingVersion: plugin.testingVersion,
                apiLevel: plugin.apiLevel,
              },
            ]
        if (preferredRepoId) {
          list.sort((a, b) => Number(b.repoId === preferredRepoId) - Number(a.repoId === preferredRepoId))
        }
        return list
      })()
    : []

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="glass-dialog plugin-detail-dialog"
    >
      {plugin && (
        <div className="p-5 sm:p-6">
          {/* Modal Header */}
          <div className="flex items-start justify-between gap-3 pb-4" style={{ borderBottom: '1px solid var(--glass-border)' }}>
            <div className="flex items-start gap-3.5 min-w-0">
              {plugin.iconUrl && !iconBroken ? (
                <img
                  src={plugin.iconUrl}
                  alt=""
                  width="52"
                  height="52"
                  referrerPolicy="no-referrer"
                  className="plugin-icon-lg flex-shrink-0 rounded-2xl object-cover"
                  onError={() => setIconBroken(true)}
                />
              ) : (
                <span className="plugin-icon-fallback plugin-icon-lg flex-shrink-0 rounded-2xl" aria-hidden="true">
                  {plugin.name.slice(0, 2).toUpperCase()}
                </span>
              )}

              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="text-[1.1875rem] font-bold tracking-tight m-0 break-words"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {plugin.name}
                </h2>
                <p className="text-[0.8125rem] mt-1 mb-0" style={{ color: 'var(--text-muted)' }}>
                  作者：{plugin.author} ·{' '}
                  {orderedSources.length > 1
                    ? `收录于 ${orderedSources.length} 个仓库`
                    : `来源：${orderedSources[0]?.repoName || plugin.repoName}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={requestClose}
              className="glass-icon-btn w-8 h-8 flex-shrink-0"
              aria-label="关闭插件详情"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Description Section */}
          <div className="py-4" style={{ borderBottom: '1px solid var(--glass-border)' }}>
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <h3 className="text-[0.875rem] font-semibold m-0" style={{ color: 'var(--text-secondary)' }}>
                插件说明
              </h3>
              {hasSeparateZh && (
                <div className="segmented-group" role="group" aria-label="说明语言切换">
                  <button
                    type="button"
                    data-active={lang === 'zh'}
                    onClick={() => setLang('zh')}
                    className="segmented-item px-2.5 h-6 text-[0.8125rem]"
                  >
                    中文译文
                  </button>
                  <button
                    type="button"
                    data-active={lang === 'en'}
                    onClick={() => setLang('en')}
                    className="segmented-item px-2.5 h-6 text-[0.8125rem]"
                  >
                    原文
                  </button>
                </div>
              )}
            </div>

            {displayPunchline && (
              <p
                className="text-[0.875rem] font-medium mt-0 mb-2 leading-relaxed max-w-[65ch]"
                style={{ color: 'var(--text-primary)' }}
              >
                {displayPunchline}
              </p>
            )}

            {showSeparateDescription ? (
              <p
                className="text-[0.875rem] m-0 leading-relaxed whitespace-pre-line max-w-[65ch]"
                style={{ color: 'var(--text-secondary)' }}
              >
                {displayDescription}
              </p>
            ) : !displayPunchline ? (
              <p className="text-[0.875rem] m-0" style={{ color: 'var(--text-muted)' }}>
                该仓库暂未提供详细说明。
              </p>
            ) : null}
          </div>

          {/* Install / Copy Repo URL(s) */}
          <div className="py-4" style={{ borderBottom: '1px solid var(--glass-border)' }}>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-[0.875rem] font-semibold m-0" style={{ color: 'var(--text-secondary)' }}>
                {orderedSources.length > 1
                  ? `可用第三方仓库订阅地址（${orderedSources.length} 个来源）`
                  : '第三方仓库订阅地址'}
              </h3>
              <span className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                复制任一地址填入 /xlplugins
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {orderedSources.map((src, idx) => {
                const urlId = `${repoUrlBaseId}-${idx}`
                const srcOutdated = Boolean(
                  currentApiLevel &&
                    Math.max(src.apiLevel ?? 0, src.testingApiLevel ?? 0) < currentApiLevel,
                )
                const meta = [
                  src.version ? `v${src.version}` : '',
                  src.apiLevel ? `API ${src.apiLevel}${srcOutdated ? '（过时）' : ''}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <div key={`${src.repoId}-${idx}`} className="glass-inset rounded-xl p-2.5 pl-3 flex flex-col gap-1.5">
                    {orderedSources.length > 1 && (
                      <div className="flex items-center justify-between gap-2 text-[0.8125rem]">
                        <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                          {src.repoName}
                        </span>
                        {meta && (
                          <span className="tabular-nums flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
                            {meta}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2.5">
                      <code
                        id={urlId}
                        className="text-[0.8125rem] break-all select-all flex-1 min-w-0"
                        style={{ color: orderedSources.length > 1 ? 'var(--text-secondary)' : 'var(--text-primary)' }}
                      >
                        {src.repoUrl}
                      </code>
                      <CopyButton
                        targetId={urlId}
                        label="复制地址"
                        className="glass-pill px-3 h-7 rounded-full text-[0.8125rem] font-medium"
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <p className="text-[0.8125rem] mt-2.5 mb-0" style={{ color: 'var(--text-muted)' }}>
              游戏内输入 <code className="plugin-inline-code">/xlplugins</code>，打开 设置 → 实验性 → 自定义插件仓库，粘贴上方链接并保存即可搜索安装。
            </p>
          </div>

          {/* Metadata List */}
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 py-4 m-0" style={{ borderBottom: '1px solid var(--glass-border)' }}>
            <div>
              <dt className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>分类</dt>
              <dd className="text-[0.875rem] font-medium m-0 mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {categoryLabel || '其他插件'}
              </dd>
            </div>
            <div>
              <dt className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>当前版本</dt>
              <dd className="text-[0.875rem] font-medium tabular-nums m-0 mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {plugin.version ? `v${plugin.version}` : '—'}
                {plugin.testingVersion && plugin.testingVersion !== plugin.version
                  ? ` (测试 v${plugin.testingVersion})`
                  : ''}
              </dd>
            </div>
            <div>
              <dt className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>Dalamud API</dt>
              <dd className="text-[0.875rem] font-medium tabular-nums m-0 mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {plugin.apiLevel ? `API ${plugin.apiLevel}` : '未标注'}
                {plugin.testingApiLevel && plugin.testingApiLevel !== plugin.apiLevel
                  ? ` / 测试 ${plugin.testingApiLevel}`
                  : ''}
                {currentApiLevel &&
                  Math.max(plugin.apiLevel ?? 0, plugin.testingApiLevel ?? 0) < currentApiLevel && (
                    <span className="ml-1 text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
                      （已过时）
                    </span>
                  )}
              </dd>
            </div>
            <div>
              <dt className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>下载统计</dt>
              <dd className="text-[0.875rem] font-medium tabular-nums m-0 mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {formatDownloads(plugin.downloadCount)}
              </dd>
            </div>
            <div>
              <dt className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>最近更新</dt>
              <dd className="text-[0.875rem] font-medium tabular-nums m-0 mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {formatDate(plugin.lastUpdate)}
              </dd>
            </div>
            <div>
              <dt className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>内部名称</dt>
              <dd className="text-[0.875rem] font-medium m-0 mt-0.5 flex items-center gap-1.5 min-w-0" style={{ color: 'var(--text-primary)' }}>
                <span id={internalNameId} className="truncate">{plugin.internalName}</span>
                <CopyButton
                  targetId={internalNameId}
                  iconOnly
                  ariaLabel={`复制内部名称 ${plugin.internalName}`}
                  className="glass-icon-btn w-6 h-6"
                />
              </dd>
            </div>
          </dl>

          {plugin.tags?.length > 0 && (
            <div className="py-3.5" style={{ borderBottom: '1px solid var(--glass-border)' }}>
              <span className="text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                关键词：{plugin.tags.join(' · ')}
              </span>
            </div>
          )}

          {plugin.changelog && (
            <details className="py-3.5" style={{ borderBottom: '1px solid var(--glass-border)' }}>
              <summary
                className="text-[0.875rem] font-medium cursor-pointer select-none"
                style={{ color: 'var(--text-secondary)' }}
              >
                查看最近更新日志
              </summary>
              <p
                className="text-[0.8125rem] mt-2.5 mb-0 whitespace-pre-line leading-relaxed max-w-[65ch]"
                style={{ color: 'var(--text-muted)' }}
              >
                {plugin.changelog}
              </p>
            </details>
          )}

          {/* Modal Footer */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4">
            {plugin.sourceRepoUrl && (
              <a
                href={plugin.sourceRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill px-4 h-9 rounded-full inline-flex items-center gap-1.5 text-[0.875rem] font-medium"
                style={{ textDecoration: 'none' }}
              >
                <span>打开项目主页</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <path d="M15 3h6v6" />
                  <path d="M10 14 21 3" />
                </svg>
              </a>
            )}
            <button
              type="button"
              onClick={requestClose}
              className="glass-btn-primary px-5 h-9 rounded-full text-[0.875rem]"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
