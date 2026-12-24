import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://localhost:4173/'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' })
const page = await ctx.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(e.message))
const log = (...a) => console.log(...a)

await page.goto(BASE + '#/recite', { waitUntil: 'networkidle' })
await page.waitForSelector('.rc-card')
await page.waitForTimeout(500)
await page.screenshot({ path: 'shots/recite.png' })
log('recite cards:', await page.locator('.rc-card').count(), '| chapters:', await page.locator('.rc-chapter').count())
await page.locator('.rc-card').first().click()
await page.waitForTimeout(450)
await page.screenshot({ path: 'shots/recite-open.png' })
log('opened answer:', (await page.locator('.rc-ans').first().innerText()).slice(0, 50))

await page.evaluate(() => { location.hash = '#/about' })
await page.waitForSelector('.about-hero')
await page.waitForTimeout(500)
await page.screenshot({ path: 'shots/about.png', fullPage: true })
log('about title:', await page.locator('.about-hero h1').innerText())

await page.evaluate(() => { location.hash = '#/wrong/ai-lite' })
await page.waitForSelector('.col-hero')
await page.waitForTimeout(400)
await page.screenshot({ path: 'shots/wrong-empty.png' })

console.log('errors:', errors.length ? errors : 'none')
await browser.close()
