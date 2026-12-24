import { withSharecode } from '../lib/asset'
import type { ReactNode } from 'react'
import type { Question } from '../types'
import { TYPE_LABEL } from '../lib/bank'
import { Icon } from './Icon'

export function TypeBadge({ type }: { type: Question['type'] }) {
  return <span className={`type-badge t-${type}`}>{TYPE_LABEL[type]}</span>
}

export function Stem({ q }: { q: Question }) {
  return (
    <div className="stem-wrap">
      <div className="stem-text">{q.stem}</div>
      {q.image && (
        <div className="stem-fig">
          <img src={withSharecode(q.image)} alt="题目配图" loading="lazy" />
        </div>
      )}
    </div>
  )
}

export type OptState = 'idle' | 'selected' | 'correct' | 'wrong' | 'missed' | 'dim'

export function OptionRow({
  letter, text, state = 'idle', multi = false, onClick, readonly = false,
}: {
  letter: string
  text: string
  state?: OptState
  multi?: boolean
  onClick?: () => void
  readonly?: boolean
}) {
  const mark: ReactNode =
    state === 'correct' ? <Icon name="check" size={16} strokeWidth={2.6} /> :
    state === 'wrong' ? <Icon name="x" size={16} strokeWidth={2.6} /> :
    letter
  const cls = `opt ${state} ${multi ? 'multi' : 'single'}`
  if (readonly) {
    return (
      <div className={cls}>
        <span className="opt-mark">{mark}</span>
        <span className="opt-text">{text}</span>
      </div>
    )
  }
  return (
    <button type="button" className={cls} onClick={onClick} aria-pressed={state === 'selected'}>
      <span className="opt-mark">{mark}</span>
      <span className="opt-text">{text}</span>
    </button>
  )
}

export function TopBar({
  title, subtitle, onBack, right,
}: {
  title: ReactNode
  subtitle?: ReactNode
  onBack: () => void
  right?: ReactNode
}) {
  return (
    <div className="topbar">
      <button type="button" className="icon-btn" onClick={onBack} aria-label="返回">
        <Icon name="back" />
      </button>
      <div className="topbar-mid">
        <div className="topbar-title">{title}</div>
        {subtitle && <div className="topbar-sub">{subtitle}</div>}
      </div>
      <div className="topbar-right">{right}</div>
    </div>
  )
}
