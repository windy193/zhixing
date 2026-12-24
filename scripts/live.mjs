import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = process.argv[2]
const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--no-proxy-server', '--disable-features=NetworkServiceSandbox'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' })
const page = await ctx.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(e.message))
page.on('requestfailed', (r) => errors.push('REQ ' + r.url() + ' ' + (r.failure()?.errorText || '')))
const log = (...a) => console.log(...a)

await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForSelector('.hero-card', { timeout: 30000 })
await page.waitForTimeout(500)
await page.screenshot({ path: 'shots/live-home.png' })
log('title:', await page.title())
log('hero rings:', (await page.locator('.hero-rings').innerText()).replace(/\n/g, ' | '))
log('manifest subjects:', await page.locator('.subject-tab').count())

// 进入顺序刷题
await page.locator('.hero-item .ring').first().click()
await page.waitForSelector('.q-card', { timeout: 30000 })
await page.waitForTimeout(400)
log('study title:', await page.locator('.topbar-title').innerText(), '|', await page.locator('.q-index').innerText())
await page.locator('.opt').first().click()
await page.waitForTimeout(600)
log('feedback:', (await page.locator('.feedback').innerText()).replace(/\n/g, ' | ').slice(0, 80))
await page.screenshot({ path: 'shots/live-study.png' })

// 模考规则页
await page.evaluate(() => { location.hash = '#/exam/ai-lite' })
await page.waitForSelector('.rule-card', { timeout: 15000 })
await page.waitForTimeout(400)
await page.screenshot({ path: 'shots/live-exam-setup.png' })
const cta = await page.locator('.exam-cta .btn.primary').boundingBox()
log('exam cta box:', cta)

// 资料下载可访问
const pdf = await page.evaluate(async () => {
  const r = await fetch('files/sz-handbook.pdf', { method: 'HEAD' })
  return [r.status, r.headers.get('content-length')]
})
log('pdf head:', pdf.join(' / '))

// 速览
await page.evaluate(() => { location.hash = '#/recite' })
await page.waitForSelector('.rc-card', { timeout: 15000 })
log('recite cards:', await page.locator('.rc-card').count())

console.log('errors:', errors.length ? errors : 'none')
await browser.close()
