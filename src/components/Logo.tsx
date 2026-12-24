import { withSharecode } from '../lib/asset'
export function Logo({ size = 44, showText = true, sub = true }: { size?: number; showText?: boolean; sub?: boolean }) {
  return (
    <a className="brand" href="#/" aria-label="知行 首页">
      <img className="brand-mark" src={withSharecode('./logo.svg')} width={size} height={size} alt="知行 logo" />
      {showText && (
        <span className="brand-text">
          <span className="brand-name">知行</span>
          {sub && <span className="brand-sub">期末刷题 · 考前速览</span>}
        </span>
      )}
    </a>
  )
}
