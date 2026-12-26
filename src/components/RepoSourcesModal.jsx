import { useState, useEffect, useRef, useId, useCallback, useMemo } from 'react'
import { attachDialogFallbacks, closeDialogAnimated } from '../utils/dialog'
import CopyButton from './CopyButton'

const SUBMIT_REPO_ISSUE_URL =
  'https://github.com/zhui-zi/ff14navi/issues/new?template=submit-plugin-repo.yml&title=' +
  encodeURIComponent('[插件库投稿] ')

export default function RepoSourcesModal({ open, repos = [], updatedAt, onSelectRepo, onClose }) {
  const [filter, setFilter] = useState('')
  const dialogRef = useRef(null)
  const titleId = useId()
  const baseId = useId()
  const filterId = useId()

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
      setFilter('')
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      closeDialogAnimated(dialog)
    }
    return undefined
  }, [open])

  const filteredRepos = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return repos
    return repos.filter(r =>
      `${r.name} ${r.description || ''} ${r.url}`.toLowerCase().includes(q),
    )
  }, [repos, filter])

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

  const formattedSync = updatedAt
    ? new Date(updatedAt).toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : ''

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="glass-dialog plugin-detail-dialog"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 pb-4" style={{ borderBottom: '1px solid var(--glass-border)' }}>
          <div>
            <h2 id={titleId} className="text-[1.125rem] font-bold m-0" style={{ color: 'var(--text-primary)' }}>
              已收录的第三方插件仓库
            </h2>
            <p className="text-[0.8125rem] mt-1 mb-0" style={{ color: 'var(--text-muted)' }}>
              在游戏内执行 <code className="plugin-inline-code">/xlplugins</code> → 设置 → 实验性 → 自定义插件仓库 中添加下方链接。
              {formattedSync ? ` 最近同步：${formattedSync}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="glass-icon-btn w-8 h-8 flex-shrink-0"
            aria-label="关闭仓库列表"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="pt-3.5 pb-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <label htmlFor={filterId} className="sr-only">
            筛选第三方仓库
          </label>
          <input
            id={filterId}
            type="search"
            value={filter}
            onChange={e => setFilter(e.target.value)}
            placeholder={`搜索 ${repos.length} 个仓库名称或链接…`}
            className="glass-inset glass-input flex-1 min-w-0 px-3.5 py-2 rounded-xl text-[0.875rem]"
            style={{ color: 'var(--text-primary)' }}
          />
          <a
            href={SUBMIT_REPO_ISSUE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-pill px-3.5 h-9 rounded-xl inline-flex items-center justify-center gap-1.5 text-[0.8125rem] font-medium flex-shrink-0"
            style={{ textDecoration: 'none' }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>提交新仓库</span>
          </a>
        </div>

        <ul className="list-none p-0 m-0 divide-y" style={{ '--tw-divide-opacity': 1, borderColor: 'var(--glass-border)' }}>
          {filteredRepos.map((repo, idx) => {
            const urlId = `${baseId}-repo-${idx}`
            return (
              <li
                key={repo.id}
                className="py-3.5 first:pt-4 last:pb-2"
                style={{ borderColor: 'var(--glass-border)' }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="text-[0.9375rem] font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {repo.name}
                    </span>
                    <span className="tabular-nums text-[0.8125rem]" style={{ color: 'var(--text-muted)' }}>
                      {repo.pluginCount} 款插件
                      {repo.region === 'cn' ? ' · 中文适配' : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[0.8125rem]">
                    {onSelectRepo && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRepo(repo.id)
                          requestClose()
                        }}
                        className="underline underline-offset-4 hover:text-[var(--text-primary)]"
                        style={{ color: 'var(--accent)', transition: 'color 0.16s var(--ease-out)' }}
                      >
                        只看此仓库
                      </button>
                    )}
                    {repo.homepage && (
                      <a
                        href={repo.homepage}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-4 hover:text-[var(--text-primary)]"
                        style={{ color: 'var(--text-muted)', transition: 'color 0.16s var(--ease-out)' }}
                      >
                        项目主页
                      </a>
                    )}
                  </div>
                </div>

                {repo.description && (
                  <p className="text-[0.8125rem] mt-0 mb-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {repo.description}
                  </p>
                )}

                <div className="glass-inset rounded-xl p-2 pl-3 flex items-center justify-between gap-2">
                  <code
                    id={urlId}
                    className="text-[0.8125rem] break-all select-all flex-1 min-w-0"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {repo.url}
                  </code>
                  <CopyButton
                    targetId={urlId}
                    label="复制"
                    className="glass-pill px-3 h-7 rounded-full text-[0.8125rem] font-medium"
                  />
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </dialog>
  )
}
