import type { CSSProperties, ReactNode } from 'react'

export type IconName =
  | 'back' | 'star' | 'grid' | 'clock' | 'check' | 'x' | 'download' | 'eye' | 'cards'
  | 'bookmark' | 'info' | 'chevron' | 'refresh' | 'trash' | 'alert' | 'arrow-right' | 'file'
  | 'target' | 'spark' | 'flame' | 'home' | 'shield'

const PATHS: Record<IconName, ReactNode> = {
  back: <polyline points="15 18 9 12 15 6" />,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />,
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <polyline points="12 7.5 12 12 15 13.8" />
    </>
  ),
  check: <polyline points="5 12.5 10 17.5 19 7.5" />,
  x: (
    <>
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v10.5" />
      <polyline points="7.5 10.5 12 15 16.5 10.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  cards: (
    <>
      <rect x="3.5" y="7" width="13" height="13" rx="2.5" />
      <path d="M7.5 4h9.5a3 3 0 0 1 3 3v9.5" />
      <path d="M7.5 12h5M7.5 15.5h3.5" />
    </>
  ),
  bookmark: <path d="M6.5 4h11v16.5L12 16.8l-5.5 3.7z" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <line x1="12" y1="11" x2="12" y2="16" />
      <circle cx="12" cy="7.8" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
  chevron: <polyline points="9 6 15 12 9 18" />,
  refresh: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <polyline points="19.5 4.5 19.5 8.5 15.5 8.5" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12h9.4l.8-12" />
      <line x1="10" y1="11" x2="10" y2="15.5" />
      <line x1="14" y1="11" x2="14" y2="15.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4l9 15.5H3z" />
      <line x1="12" y1="10" x2="12" y2="14" />
      <circle cx="12" cy="16.6" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
  'arrow-right': (
    <>
      <line x1="4.5" y1="12" x2="19" y2="12" />
      <polyline points="13.5 6.5 19 12 13.5 17.5" />
    </>
  ),
  file: (
    <>
      <path d="M6 3.5h8l4.5 4.5v12.5H6z" />
      <polyline points="14 3.5 14 8 18.5 8" />
      <path d="M9 12.5h6M9 16h4" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3l1.9 5.4L19.5 10l-5.6 1.6L12 17l-1.9-5.4L4.5 10l5.6-1.6z" />
      <path d="M18.5 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </>
  ),
  flame: <path d="M12 3.5c3.2 3.6 6 6.4 6 10.2a6 6 0 0 1-12 0c0-1.9.8-3.6 2.2-5.3.3 1.6 1 2.6 2 3.1.1-2.9.6-5.4 1.8-8z" />,
  home: (
    <>
      <path d="M4 11.5L12 4.5l8 7" />
      <path d="M6 10.5v9h12v-9" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5l7.5 3v5.4c0 4.3-3 7.6-7.5 9.1-4.5-1.5-7.5-4.8-7.5-9.1V6.5z" />
      <polyline points="8.8 12.2 11.2 14.6 15.4 10" />
    </>
  ),
}

export function Icon({
  name, size = 22, strokeWidth = 1.8, solid = false, style, className = '',
}: {
  name: IconName
  size?: number
  strokeWidth?: number
  solid?: boolean
  style?: CSSProperties
  className?: string
}) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}
