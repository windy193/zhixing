import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';

const BASE = 'https://windy193.github.io/zhixing/';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = path.resolve('shots');

const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  proxy: { server: 'http://127.0.0.1:7892' },
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));

const log = (...a) => console.log(...a);
const shot = async (name) => { await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true }); };

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
log('title:', await page.title());
log('brand:', await page.locator('.brand-name').first().textContent());
log('rings:', await page.locator('.ring-wrap, .hero-ring, .hero-card svg').count());
log('quick cards:', await page.locator('.quick-card').count());
log('subject tabs:', await page.locator('.subject-tab').count());
await shot('gh-home');

// 进入顺序刷题
await page.goto(BASE + '#/study/ai-full', { waitUntil: 'networkidle' });
await page.waitForSelector('.q-card');
log('study kicker:', await page.locator('.q-kicker').first().textContent());
log('q count meta:', await page.locator('.q-meta').first().innerText());
await shot('gh-study');

// 答一题：点第一个选项，观察反馈
const opts = page.locator('.opt');
await opts.first().click();
await page.waitForTimeout(300);
log('feedback shown:', await page.locator('.feedback').count());
await shot('gh-study-feedback');

// 模考入口
await page.goto(BASE + '#/exam/ai-lite', { waitUntil: 'networkidle' });
await page.waitForSelector('.exam-cta');
log('exam cta btn:', await page.locator('.exam-cta .btn.primary').evaluate((el) => {
  const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
  return { display: s.display, h: Math.round(r.height), w: Math.round(r.width) };
}));

// 资料下载
const dl = await page.evaluate(async () => {
  const res = await fetch('files/sz-handbook.pdf'); const b = await res.blob();
  return { status: res.status, size: b.size };
});
log('handbook:', JSON.stringify(dl));

// 背诵速览
await page.goto(BASE + '#/recite', { waitUntil: 'networkidle' });
await page.waitForSelector('.rc-card');
log('recite cards:', await page.locator('.rc-card').count());

// 关于页
await page.goto(BASE + '#/about', { waitUntil: 'networkidle' });
log('about mail:', await page.locator('a[href^="mailto:"]').first().getAttribute('href'));

log('errors:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
