import { useEffect, useState } from 'react'

function currentHash(): string {
  const h = window.location.hash.replace(/^#/, '')
  return h || '/'
}

export function useHash(): string {
  const [hash, setHash] = useState(currentHash)
  useEffect(() => {
    const onChange = () => setHash(currentHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return hash
}

export function navigate(path: string) {
  const target = path.startsWith('/') ? path : `/${path}`
  if (currentHash() === target) return
  window.location.hash = target
}
