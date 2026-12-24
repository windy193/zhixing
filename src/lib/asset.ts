/**
 * 托管环境（WorkBuddy 发布链接）要求每个请求都携带 sharecode 查询参数，
 * 否则静态资源会返回 403「链接不完整」页。这里统一为站内资源 URL 追加上当前页面的 sharecode。
 * 在 GitHub Pages 等没有 sharecode 的环境下原样返回，不影响任何行为。
 */
export function withSharecode(url: string): string {
  if (!url || typeof window === 'undefined') return url
  const sc = new URLSearchParams(window.location.search).get('sharecode')
  if (!sc) return url
  const hashAt = url.indexOf('#')
  const base = hashAt >= 0 ? url.slice(0, hashAt) : url
  const hash = hashAt >= 0 ? url.slice(hashAt) : ''
  if (/[?&]sharecode=/.test(base)) return url
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}sharecode=${encodeURIComponent(sc)}${hash}`
}

/** 以 blob 方式下载文件，保证文件名正确、且在 <a download> 被环境忽略时仍可下载 */
export async function downloadFile(url: string, filename: string): Promise<void> {
  const target = withSharecode(url)
  try {
    const res = await fetch(target)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const blob = await res.blob()
    const objUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = objUrl
    a.download = filename
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(objUrl), 4000)
  } catch {
    // 兜底：直接在新标签页打开，交给浏览器处理
    window.open(target, '_blank', 'noopener')
  }
}
