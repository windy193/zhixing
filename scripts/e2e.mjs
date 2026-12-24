import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = process.env.BASE || 'http://localhost:4173/'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' })
const page = await ctx.newPage()
page.on('console', (m) => { if (m.type() === 'error') errors.push('[console] ' + m.text()) })
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message))
page.on('requestfailed', (r) => errors.push('[reqfail] ' + r.url() + ' ' + r.failure()?.errorText))
const shot = async (name, opts = {}) => { await page.screenshot({ path: `shots/${name}.png`, ...opts }) }
const log = (...a) => console.log(...a)

// ---------- 1. home & sz subject ----------
await page.goto(BASE + '#/', { waitUntil: 'networkidle' })
await page.locator('.subject-tab', { hasText: '思想道德与法治' }).click()
await page.waitForTimeout(300)
await shot('home-sz', { fullPage: true })
log('sz materials:', await page.locator('.mat-card').count(), '| bank seg:', await page.locator('.seg-item').first().innerText())

// check handbook file reachable
const r = await page.request.get(BASE + 'files/sz-handbook.pdf')
log('handbook status', r.status(), 'bytes', (await r.body()).length)

// ---------- 2. sz study flow ----------
await page.locator('.hero-item .ring').first().click()
await page.waitForSelector('.q-card')
await page.waitForTimeout(300)
await shot('study-sz')
// click first option
await page.locator('.opt').first().click()
await page.waitForTimeout(350)
await shot('study-sz-answered')
const fb = await page.locator('.feedback').count()
log('sz feedback shown:', fb, '| text:', (await page.locator('.feedback').innerText()).replace(/\n/g, ' | ').slice(0, 120))
// next
await page.locator('.action-bar .btn').last().click()
await page.waitForTimeout(300)
log('after next idx text:', await page.locator('.q-index').innerText())

// ---------- 3. AI lite wrong feedback + nav ----------
await page.goto(BASE + '#/', { waitUntil: 'networkidle' })
await page.locator('.subject-tab', { hasText: '人工智能通识' }).click()
await page.waitForTimeout(250)
await page.locator('.seg-item', { hasText: '精简版' }).click()
await page.waitForTimeout(250)
await page.locator('.hero-item .ring').first().click()
await page.waitForSelector('.q-card')
await page.waitForTimeout(300)
// choose a wrong option for q1: correct is A (idx 0) -> click B (idx 1)
await page.locator('.opt').nth(1).click()
await page.waitForTimeout(350)
await shot('study-ai-wrong')
await page.waitForTimeout(1100)
log('after wrong (should stay):', await page.locator('.q-index').innerText())
await page.locator('.action-bar .btn').last().click()   // next -> q2
await page.waitForTimeout(300)
// q2 correct is C (idx 2)
await page.locator('.opt').nth(2).click()
await page.waitForTimeout(250)
await shot('study-ai-correct')
await page.waitForTimeout(1100)
log('after correct auto-next (should be q3):', await page.locator('.q-index').innerText())

// answer sheet modal
await page.locator('.chip-btn', { hasText: '答题卡' }).click()
await page.waitForSelector('.modal-card')
await page.waitForTimeout(250)
await shot('sheet-modal')
// jump to q11 (multiple choice in lite: index 10)
await page.locator('.sheet-cell').nth(10).click()
await page.waitForTimeout(350)
// multi: select A and B
await page.locator('.opt').nth(0).click()
await page.locator('.opt').nth(1).click()
await page.waitForTimeout(150)
await shot('study-multi-selected')
await page.locator('.multi-row .btn').click()
await page.waitForTimeout(350)
await shot('study-multi-answered')
log('multi feedback:', (await page.locator('.feedback').innerText()).replace(/\n/g, ' | ').slice(0, 120))
await page.waitForTimeout(1100)

// fill question: jump via sheet. lite idx: q11 index 10 is multi; fill first occurs? find by chip text in sheet is hard; use direct nav after closing
await page.locator('.chip-btn', { hasText: '答题卡' }).click()
await page.waitForSelector('.modal-card')
await page.locator('.sheet-cell').nth(0).click()   // back to q1 (already answered wrong, show feedback)
await page.waitForTimeout(300)
await shot('study-revisit-wrong')

// jump to fill: use sheet & find index by scanning DOM? Instead try lite index 10+... determine from bank data separately. Use sheet cell index computed outside:
await ctx.close()
console.log('errors so far:', errors.length ? errors : 'none')
await browser.close()
