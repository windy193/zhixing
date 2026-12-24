import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 云托管 / 反向代理会把对外端口通过 PORT 注入，本地开发默认 5173
const port = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.PORT) || 5173

export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', assetsDir: 'assets', sourcemap: false },
  // 允许在云托管 / 反向代理域名下访问（本地 dev / preview 同样适用）
  server: { host: '0.0.0.0', allowedHosts: true, port, strictPort: true },
  preview: { host: '0.0.0.0', allowedHosts: true, port, strictPort: true },
})
