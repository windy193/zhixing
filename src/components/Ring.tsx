import type { ReactNode } from 'react'

export function Ring({
  size = 132, stroke = 10, progress, color = 'var(--accent)', track = 'var(--ring-track)',
  onClick, ariaLabel, children,
}: {
  size?: number
  stroke?: number
  progress: number
  color?: string
  track?: string
  onClick?: () => void
  ariaLabel?: string
  children: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(1, progress))
  const offset = c * (1 - p)
  const inner: ReactNode = (
    <>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          className="ring-prog"
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-center">{children}</span>
    </>
  )
  if (onClick) {
    return (
      <button type="button" className="ring" style={{ width: size, height: size }} onClick={onClick} aria-label={ariaLabel}>
        {inner}
      </button>
    )
  }
  return <div className="ring" style={{ width: size, height: size }}>{inner}</div>
}
