import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://localhost:4173/'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' })
const page = await ctx.newPage()
page.on('console', (m) => { if (m.type() === 'error') errors.push('[console] ' + m.text()) })
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message))
const shot = async (name, opts = {}) => { await page.screenshot({ path: `shots/${name}.png`, ...opts }) }
const log = (...a) => console.log(...a)

await page.goto(BASE + '#/exam/ai-lite', { waitUntil: 'networkidle' })
await page.waitForSelector('.rule-card')
await page.waitForTimeout(400)
await shot('exam-setup')

await page.locator('.exam-cta .btn.primary').click()
await page.waitForSelector('.q-card')
await page.waitForTimeout(350)
await shot('exam-run')
log('timer:', await page.locator('.timer').innerText())

// answer 12 questions: single -> click first option (auto-advance); multi -> pick 2 then next
let multiSeen = 0
for (let i = 0; i < 12; i++) {
  const kicker = await page.locator('.q-kicker').innerText()
  const before = await page.locator('.q-index').innerText()
  if (/多选/.test(kicker)) {
    multiSeen++
    await page.locator('.opt').nth(0).click()
    await page.locator('.opt').nth(1).click()
    await page.waitForTimeout(150)
    if (i === 0) await shot('exam-multi')
    await page.locator('.action-bar .btn').last().click()
  } else {
    await page.locator('.opt').first().click()
  }
  await page.waitForTimeout(330)
  const after = await page.locator('.q-index').innerText()
  if (before === after) log('  WARN did not advance at', i, kicker)
}
log('multi questions answered:', multiSeen)
log('after 8 picks, index:', await page.locator('.q-index').innerText(), '| status:', await page.locator('.exam-progress span').innerText())

// open sheet
await page.locator('.action-bar .btn').nth(1).click()
await page.waitForSelector('.modal-card')
await page.waitForTimeout(250)
await shot('exam-sheet')
log('sheet summary:', await page.locator('.sheet-summary span').innerText())
// jump to question 20
await page.locator('.sheet-cell').nth(19).click()
await page.waitForTimeout(300)
log('jumped index:', await page.locator('.q-index').innerText())
// multi-select test on a multi question: find next multiple via sheet? just click first option to keep single
await page.locator('.opt').first().click()
await page.waitForTimeout(350)

// submit -> confirm modal
await page.locator('.chip-btn.warn').click()
await page.waitForSelector('.modal-card')
await page.waitForTimeout(250)
await shot('exam-confirm')
log('confirm text:', (await page.locator('.modal-p').innerText()).slice(0, 60))
await page.locator('.modal-foot .btn.primary').click()
await page.waitForSelector('.result-hero')
await page.waitForTimeout(600)
await shot('exam-result')
log('result h2:', await page.locator('.result-hero h2').innerText(), '| grid:', (await page.locator('.result-grid').innerText()).replace(/\n/g, ' '))

// review
await page.locator('#review').scrollIntoViewIfNeeded()
await page.waitForTimeout(400)
await shot('exam-review')
log('review items (all):', await page.locator('.review-item').count())
await page.locator('.review-head .seg-item').nth(1).click()
await page.waitForTimeout(300)
const wrongCount = await page.locator('.review-item').count()
log('review items (wrong):', wrongCount)
await page.locator('#review').scrollIntoViewIfNeeded()
await page.waitForTimeout(300)
await shot('exam-review-wrong')

// home after exam
await page.evaluate(() => { location.hash = '#/' })
await page.waitForSelector('.hero-card')
await page.waitForTimeout(400)
// 切到刚考过的精简版题库，检查「最近模考」是否出现记录
const seg = page.locator('.seg-item').filter({ hasText: '精简版' }).first()
if (await seg.count()) { await seg.click(); await page.waitForTimeout(400) }
await shot('home-after', { fullPage: true })
log('recent exam rows:', await page.locator('.exam-row').count())
log('home ring:', (await page.locator('.hero-item').nth(1).innerText()).replace(/\n/g, ' '))
log('ls exams:', await page.evaluate(() => (JSON.parse(localStorage.getItem('zx:v1:bank:ai-lite') || '{}').exams || []).length))

console.log('errors:', errors.length ? errors : 'none')
await browser.close()
