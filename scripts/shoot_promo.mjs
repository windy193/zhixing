import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const P = path.resolve('promo');
const shots = [
  ['poster-v.html', 'poster-vertical.png', 1080, 1920],
  ['poster-sq.html', 'poster-square.png', 1080, 1080],
  ['banner.html', 'banner-1280x640.png', 1280, 640],
  ['qr-card.html', 'qr-card.png', 720, 900],
];

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
for (const [src, out, width, height] of shots) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(P, src)).href, { waitUntil: 'load' });
  await page.waitForTimeout(350);
  // 检查是否出现溢出（scrollHeight > height）
  const info = await page.evaluate(() => ({
    sh: document.documentElement.scrollHeight,
    sw: document.documentElement.scrollWidth,
  }));
  await page.screenshot({ path: path.join(P, out) });
  console.log(out, `${width}x${height}`, 'scroll=', info.sw + 'x' + info.sh, info.sh > height + 1 ? '<< OVERFLOW' : 'ok');
  await ctx.close();
}
await browser.close();
