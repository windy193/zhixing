import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = process.env.BASE || 'http://localhost:4173/'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []
async function open(viewport, url) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: viewport.width < 500, hasTouch: viewport.width < 500, locale: 'zh-CN' })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') errors.push('[console] ' + m.text()) })
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message))
  await page.goto(BASE + url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  return { ctx, page }
}
const mobile = { width: 390, height: 844 }
const desktop = { width: 1280, height: 900 }

// home mobile
{
  const { ctx, page } = await open(mobile, '#/')
  await page.screenshot({ path: 'shots/home-mobile.png', fullPage: true })
  await ctx.close()
}
// home desktop
{
  const { ctx, page } = await open(desktop, '#/')
  await page.screenshot({ path: 'shots/home-desktop.png', fullPage: true })
  await ctx.close()
}
console.log('errors:', errors.length ? errors : 'none')
await browser.close()
