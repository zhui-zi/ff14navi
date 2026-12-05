import { useState, useEffect } from 'react'

export default function BackgroundLayer({ imageUrl, blur = 4, dim = 36, effectiveTheme = 'dark' }) {
  const [loadedUrl, setLoadedUrl] = useState('')

  useEffect(() => {
    if (!imageUrl) {
      setLoadedUrl('')
      return undefined
    }
    let cancelled = false
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => { if (!cancelled) setLoadedUrl(imageUrl) }
    img.onerror = () => { if (!cancelled) setLoadedUrl('') }
    img.src = imageUrl
    return () => { cancelled = true }
  }, [imageUrl])

  const showPhoto = Boolean(imageUrl && loadedUrl === imageUrl)
  // Slight scale prevents blur edge halo along viewport boundaries
  const blurScale = blur > 0 ? 1 + Math.min(0.08, blur * 0.004) : 1
  const veilAlpha = (dim / 100).toFixed(2)
  const veilColor = effectiveTheme === 'light'
    ? `rgba(242, 245, 252, ${veilAlpha})`
    : `rgba(6, 8, 15, ${veilAlpha})`

  return (
    <div className="ambient-stage" aria-hidden="true">
      {/* Default architectural silk-wave backdrop (also acts as clean placeholder while photo loads) */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="ambient-default-svg"
        style={{
          opacity: showPhoto ? 0 : 1,
          transition: 'opacity 0.45s var(--ease-out)',
        }}
      >
        <defs>
          {/* Sculpted translucent wave fills */}
          <linearGradient id="silk-fill-1" x1="0%" y1="100%" x2="90%" y2="0%">
            <stop offset="0%" stopColor="var(--wave-fill-1)" stopOpacity="0.02" />
            <stop offset="48%" stopColor="var(--wave-fill-1)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--wave-fill-2)" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="silk-fill-2" x1="100%" y1="100%" x2="10%" y2="10%">
            <stop offset="0%" stopColor="var(--wave-fill-2)" stopOpacity="0.04" />
            <stop offset="55%" stopColor="var(--wave-fill-2)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--wave-fill-1)" stopOpacity="0.0" />
          </linearGradient>

          {/* Crisp specular refraction rim strokes */}
          <linearGradient id="ribbon-edge-1" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--ribbon-stroke-1)" stopOpacity="0" />
            <stop offset="35%" stopColor="var(--ribbon-stroke-1)" stopOpacity="0.95" />
            <stop offset="72%" stopColor="var(--ribbon-stroke-2)" stopOpacity="0.85" />
            <stop offset="100%" stopColor="var(--ribbon-stroke-2)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ribbon-edge-2" x1="8%" y1="0%" x2="92%" y2="100%">
            <stop offset="0%" stopColor="var(--ribbon-stroke-2)" stopOpacity="0" />
            <stop offset="46%" stopColor="var(--ribbon-stroke-1)" stopOpacity="0.72" />
            <stop offset="100%" stopColor="var(--ribbon-stroke-1)" stopOpacity="0" />
          </linearGradient>

          <filter id="silk-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="24" />
          </filter>
          <filter id="silk-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="2" stitchTiles="stitch" />
          </filter>
        </defs>

        {/* Sculptural lower sweeping silk fold */}
        <path
          d="M-120 820 C 280 710, 620 510, 1560 220 L 1560 960 L -120 960 Z"
          fill="url(#silk-fill-1)"
        />
        {/* Upper counter-sweeping glass horizon */}
        <path
          d="M-100 180 C 360 340, 820 120, 1540 390 L 1540 -60 L -100 -60 Z"
          fill="url(#silk-fill-2)"
        />

        {/* Luminous soft bloom along main ridge */}
        <path
          d="M-120 820 C 280 710, 620 510, 1560 220"
          stroke="url(#ribbon-edge-1)"
          strokeWidth="26"
          filter="url(#silk-glow)"
          className="silk-ambient-glow"
        />
        <path
          d="M-120 820 C 280 710, 620 510, 1560 220"
          stroke="url(#ribbon-edge-1)"
          strokeWidth="1.4"
        />

        {/* Secondary delicate upper refraction line */}
        <path
          d="M-100 180 C 360 340, 820 120, 1540 390"
          stroke="url(#ribbon-edge-2)"
          strokeWidth="18"
          filter="url(#silk-glow)"
          className="silk-ambient-glow"
          style={{ animationDelay: '-10s' }}
        />
        <path
          d="M-100 180 C 360 340, 820 120, 1540 390"
          stroke="url(#ribbon-edge-2)"
          strokeWidth="1.1"
        />

        {/* Microscopic tactile grain prevents OLED/Retina gradient banding */}
        <rect
          width="1440"
          height="900"
          filter="url(#silk-grain)"
          opacity="0.028"
          style={{ mixBlendMode: 'overlay' }}
        />
      </svg>

      {/* Photo Wallpaper Layer (Bing Daily or Custom) */}
      {imageUrl && (
        <img
          src={imageUrl}
          alt=""
          decoding="async"
          className="wallpaper-photo"
          style={{
            opacity: showPhoto ? 1 : 0,
            filter: blur > 0 ? `blur(${blur}px)` : 'none',
            transform: `scale(${blurScale})`,
          }}
        />
      )}

      {/* Adaptive Readability Veil over Photo Wallpaper */}
      {showPhoto && (
        <div
          className="wallpaper-veil"
          style={{ backgroundColor: veilColor }}
        />
      )}
    </div>
  )
}
