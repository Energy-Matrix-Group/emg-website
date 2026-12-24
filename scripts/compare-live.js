// npm run compare. Photographs every page here and on the live WordPress site, and counts the pixels that differ.
//   node scripts/compare-live.js [--base http://127.0.0.1:4321] [--width 1440,768,390] [--page home,about]
// Chromium now and then smooths the text of a whole page slightly differently, even between two photographs of the same
// site, so a page is only reported when it differs three times running. Differences are drawn in compare/. It needs Playwright and its Chromium, and is only useful until WordPress is off.
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const { values } = parseArgs({ options: { base: { type: 'string', default: 'http://127.0.0.1:4321' }, live: { type: 'string', default: 'https://www.energymatrix.com.au' }, width: { type: 'string', default: '1440,390' }, page: { type: 'string' } } });
const folder = new URL('../src/content/pages/', import.meta.url);
const wanted = values.page?.split(',');
const pages = readdirSync(folder).filter((f) => f.endsWith('.json')).map((f) => ({ name: f.slice(0, -5), ...JSON.parse(readFileSync(new URL(f, folder))) }))
  .filter((p) => !wanted || wanted.includes(p.name));
const out = path.resolve('compare');
await mkdir(out, { recursive: true });

// The same photograph from both sites: the same visitor's state, no captcha or analytics, animations finished.
async function photograph(browser, url, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && r.url() !== url) problems.push(`${r.status()} ${r.url()}`); });
  await page.route(/ipinfo\.io/, (r) => r.fulfill({ json: { region: 'Western Australia', country: 'AU' } }));
  await page.route(/googletagmanager|google-analytics|hcaptcha\.com/, (r) => r.abort());
  await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((resolve) => { setTimeout(resolve, 80); });
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(4500);
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' });
  // A film's frame depends on the moment; a blank one does not.
  await page.evaluate(() => document.querySelectorAll('video').forEach((v) => { v.style.visibility = 'hidden'; }));
  const image = PNG.sync.read(await page.screenshot({ fullPage: true }));
  await context.close();
  return { image, problems };
}

const pad = (png, width, height) => {
  const to = new PNG({ width, height });
  PNG.bitblt(png, to, 0, 0, png.width, png.height, 0, 0);
  return to;
};

const browser = await chromium.launch();
const jobs = values.width.split(',').flatMap((width) => pages.map((page) => ({ page, width: Number(width) })));
let failures = 0;
async function photographBoth(page, width) {
  const [ours, live] = await Promise.all([photograph(browser, values.base + page.path, width), photograph(browser, values.live + page.path, width)]);
  const height = Math.max(ours.image.height, live.image.height);
  const [a, b] = [pad(ours.image, width, height), pad(live.image, width, height)];
  const diff = new PNG({ width, height });
  const count = pixelmatch(a.data, b.data, diff.data, width, height, { threshold: 0.1 });
  return { ours, live, height, a, b, diff, count };
}

async function worker() {
  while (jobs.length) {
    const { page, width } = jobs.shift();
    let shot = await photographBoth(page, width);
    for (let again = 0; shot.count && again < 2; again += 1) shot = await photographBoth(page, width);
    const { ours, live, height, a, b, diff, count } = shot;
    const name = `${page.name.slice(0, 40)}-${width}`;
    if (count) {
      failures += 1;
      await Promise.all([['ours', a], ['live', b], ['diff', diff]].map(([kind, png]) => writeFile(path.join(out, `${name}-${kind}.png`), PNG.sync.write(png))));
    }
    const sizes = ours.image.height === live.image.height ? '' : `, height ${ours.image.height} not ${live.image.height}`;
    console.log(`${count ? 'DIFFERS' : 'same   '} ${name}: ${count} pixels (${((100 * count) / (width * height)).toFixed(3)}%)${sizes}${ours.problems.length ? ` | here: ${ours.problems.join('; ')}` : ''}`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
await browser.close();
process.exitCode = failures ? 1 : 0;
