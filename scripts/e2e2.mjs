import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://localhost:4173/'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN', storageState: undefined })
const page = await ctx.newPage()
page.on('console', (m) => { if (m.type() === 'error') errors.push('[console] ' + m.text()) })
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message))
const shot = async (name, opts = {}) => { await page.screenshot({ path: `shots/${name}.png`, ...opts }) }
const log = (...a) => console.log(...a)

await page.goto(BASE + '#/study/ai-lite', { waitUntil: 'networkidle' })
await page.waitForSelector('.q-card')
await page.waitForTimeout(300)

// --- multi at idx 3 (4th question) ---
await page.locator('.chip-btn', { hasText: '答题卡' }).click()
await page.waitForSelector('.modal-card')
await page.locator('.sheet-cell').nth(3).click()
await page.waitForTimeout(350)
await page.locator('.opt').nth(0).click()
await page.locator('.opt').nth(1).click()
await page.waitForTimeout(200)
await shot('study-multi-selected')
await page.locator('.multi-row .btn').click()
await page.waitForTimeout(360)
await shot('study-multi-answered')
log('multi fb:', (await page.locator('.feedback').innerText()).replace(/\n/g, ' | ').slice(0, 140))
await page.waitForTimeout(1000)

// --- fill at idx 9 (question 10) ---
await page.locator('.chip-btn', { hasText: '答题卡' }).click()
await page.waitForSelector('.modal-card')
await page.locator('.sheet-cell').nth(9).click()
await page.waitForTimeout(350)
const kicker0 = await page.locator('.q-kicker').innerText()
if (!/填空/.test(kicker0)) log('WARN idx9 is', kicker0)
await shot('study-fill-blank')
await page.locator('.fill-reveal').click()
await page.waitForTimeout(250)
await shot('study-fill-revealed')
await page.locator('.assess-btns .btn').first().click()  // 没记住 -> wrong
await page.waitForTimeout(350)
await shot('study-fill-assessed')

// --- wrong book page ---
await page.goto(BASE + '#/wrong/ai-lite', { waitUntil: 'networkidle' })
await page.waitForSelector('.col-item')
await page.waitForTimeout(300)
await shot('wrong-page', { fullPage: true })
log('wrong items:', await page.locator('.col-item').count())

// --- practice wrong mode ---
await page.locator('.col-actions .btn.primary').click()
await page.waitForSelector('.q-card')
await page.waitForTimeout(300)
await shot('practice-wrong')
log('practice topbar:', await page.locator('.topbar-title').innerText())

// --- raptor image question: navigate to study ai-lite, jump to idx 206 ---
await page.goto(BASE + '#/study/ai-lite', { waitUntil: 'networkidle' })
await page.waitForSelector('.q-card')
await page.locator('.chip-btn', { hasText: '答题卡' }).click()
await page.waitForSelector('.modal-card')
await page.locator('.sheet-cell').nth(206).scrollIntoViewIfNeeded()
await page.locator('.sheet-cell').nth(206).click()
await page.waitForTimeout(400)
await shot('study-raptor')
log('raptor image count:', await page.locator('.stem-fig img').count(), 'kicker:', await page.locator('.q-kicker').innerText())

console.log('errors:', errors.length ? errors : 'none')
await browser.close()
