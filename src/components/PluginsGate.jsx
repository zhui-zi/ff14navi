export default function PluginsGate({ onEnable, onGoHome }) {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-12">
      <section
        aria-labelledby="plugins-gate-title"
        className="glass-surface rounded-3xl p-6 sm:p-8 text-center flex flex-col items-center gap-4"
      >
        <span
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent-border)',
            color: 'var(--accent)',
            boxShadow: 'var(--glass-highlight)',
          }}
          aria-hidden="true"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
            <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
            <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
            <line x1="2" y1="2" x2="22" y2="22" />
          </svg>
        </span>

        <div className="flex flex-col gap-2 max-w-lg">
          <h1
            id="plugins-gate-title"
            className="font-bold tracking-tight m-0"
            style={{
              fontSize: 'clamp(1.25rem, 1.1rem + 0.6vw, 1.5rem)',
              color: 'var(--text-primary)',
            }}
          >
            Dalamud 第三方插件库当前已隐藏
          </h1>
          <p className="text-[0.875rem] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
            你尚未开启「显示第三方插件与工具」开关。开启后将显示 Dalamud 第三方插件库，并在导航页展示卫月、ACT、Mod 等第三方辅助工具链接；之后可随时在顶部「设置」中关闭。
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-2">
          <button
            type="button"
            onClick={onEnable}
            className="glass-btn-primary px-5 h-10 rounded-full text-[0.875rem]"
          >
            开启并查看插件库
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="glass-pill px-5 h-10 rounded-full text-[0.875rem] font-medium"
          >
            返回导航首页
          </button>
        </div>
      </section>
    </div>
  )
}
