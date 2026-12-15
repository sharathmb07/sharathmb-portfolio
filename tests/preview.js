import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const facts = JSON.parse(readFileSync('portfolio_data.json', 'utf8'));
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
let browser,
  server,
  base = process.env.PREVIEW_URL;
const errors = [],
  external = [];
async function page(width, options = {}) {
  const p = await browser.newPage({ viewport: { width, height: 850 }, ...options });
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on('response', (r) => {
    if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  // Exercise the contact fallback without depending on a remote service.
  await p.route('**/*', (r) => {
    if (r.request().url().startsWith(base)) return r.continue();
    external.push(r.request().url());
    return r.abort();
  });
  return p;
}

async function checkLayout(p) {
  await p.evaluate(() => document.fonts.ready);
  const check = await p.evaluate(() => ({
    excess: document.documentElement.scrollWidth - innerWidth,
    robots: document.querySelector('meta[name=robots]')?.content,
    empty: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
    links: [...document.links].filter(
      (a) => a.getAttribute('href').startsWith('#') && !document.getElementById(a.hash.slice(1))
    ).length,
  }));
  assert.ok(
    check.excess <= 1,
    p.url() + ' overflows at ' + p.viewportSize().width + ' by ' + check.excess
  );
  assert.match(check.robots, /noindex/);
  assert.deepEqual(check.empty, []);
  assert.equal(check.links, 0);
}
async function audit(p) {
  await p.addScriptTag({ path: axePath });
  const issues = await p.evaluate(async () => {
    const report = await axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return report.violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target.join(' ') + ': ' + n.failureSummary),
    ]);
  });
  assert.deepEqual(issues, []);
}
async function controls(p) {
  const tabs = p.getByRole('tab');
  await tabs.nth(0).focus();
  await p.keyboard.press('ArrowRight');
  await p.waitForSelector('#panel-1:visible');
  assert.equal(await p.locator('.hops li').count(), 3);
  await p.keyboard.press('End');
  assert.match(await p.locator('#panel-2:visible').innerText(), /ChromaDB/);
  await p.locator('.advance').click();
  await p.waitForSelector('#panel-0:visible');
  await p.locator('.advance').click();
  await p.locator('.advance').click();
  await p.waitForSelector('#panel-2:visible a');
  await p.locator('.advance').click();
}
async function onScreen(p, i) {
  await p.waitForFunction((index) => {
    const bounds = document.querySelectorAll('.slide a')[index].getBoundingClientRect();
    const edge = document.querySelector('.rail').getBoundingClientRect();
    return bounds.x >= edge.x - 1.5 && bounds.right <= edge.right + 1.5;
  }, i);
}
async function desktop() {
  const p = await page(1440);
  await p.goto(base);
  await checkLayout(p);
  await p.waitForSelector('.graph[data-ready] canvas');
  await p.waitForSelector('[data-engine=smooothy]');
  assert.equal(external.length, 0);
  const canvas = p.locator('.field canvas');
  await canvas.press('ArrowRight');
  await canvas.press('Home');
  await p.locator('.replay').click();
  await p.waitForTimeout(400);
  await p.locator('.graph .motion').click();
  await p.waitForSelector('body[data-motion=off]');
  assert.equal(await p.locator('.replay').isVisible(), false);
  await p.mouse.move(0, 0);
  await p.waitForTimeout(320);
  await audit(p);
  const frame = await canvas.screenshot();
  await p.waitForTimeout(230);
  assert.ok(frame.equals(await canvas.screenshot()), 'motion did not pause');
  await p.locator('.graph .motion').click();
  await p.waitForTimeout(350);
  assert.ok(!frame.equals(await canvas.screenshot()), 'animation did not resume');
  await canvas.evaluate((c) => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await p.waitForSelector('.field canvas', { state: 'detached' });
  assert.ok(await p.locator('.field img').isVisible());
  await p.locator('.primary').click();
  await p.locator('.next').click();
  await onScreen(p, 3);
  await p.locator('.prev').click();
  await onScreen(p, 0);
  await p.locator('#rail').press('End');
  await onScreen(p, 3);
  await p.locator('.slide a').first().focus();
  await onScreen(p, 0);
  await p.keyboard.press('End');
  await onScreen(p, 3);
  await p.keyboard.press('Enter');
  await p.waitForURL('**/n8n-rag.html');
  await checkLayout(p);
  assert.equal(
    await p.locator('.study aside a').getAttribute('href'),
    facts.projects.find((a) => a.id === 'n8n-rag').github
  );
  await p.locator('.study>a').first().click();
  await p.waitForSelector('#rail');
  await controls(p);
  await p.locator('summary').first().click();
  assert.ok(await p.locator('details[open] li').first().isVisible());
  await p.locator('#contact').scrollIntoViewIfNeeded();
  assert.equal(await p.locator('.email').getAttribute('href'), 'mailto:' + facts.email);
  assert.equal(await p.locator('.social a').last().getAttribute('href'), facts.linkedin);
  assert.equal(await p.locator('.social a').first().getAttribute('href'), facts.github);
  await p.locator('script[src*=unicornstudio]').waitFor({ state: 'attached' });
  await p.waitForTimeout(850);
  assert.ok(external.some((url) => url.includes('unicornstudio')));
  await p.locator('footer .motion').click();
  await p.locator('.back').click();
  await p.reload();
  await p.waitForSelector('body[data-motion=off]');
  await p.close();
  console.log(
    'Desktop controls, WebGL pause/resume, keyboard navigation, tabs and CDN fallback passed.'
  );
}
async function mobile() {
  const p = await page(390, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await p.goto(base);
  await p.locator('.menu').tap();
  assert.ok(await p.locator('nav').isVisible());
  await p.locator('nav a[href="#projects"]').tap();
  await p.waitForSelector('[data-engine=smooothy]');
  assert.equal(await p.locator('nav').isVisible(), false);
  await p.locator('.next').tap();
  await onScreen(p, 1);
  const cdp = await p.context().newCDPSession(p);
  const bounds = await p.locator('.rail').boundingBox();
  const y = Math.round(bounds.y + 95);
  const send = (type, x) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
  await send('touchStart', 330);
  for (let x = 315; x > 55; x -= 22) await send('touchMove', x);
  await send('touchEnd');
  await onScreen(p, 2);
  await p.locator('.slide a').nth(2).tap();
  await p.waitForURL('**/guardrails.html');
  await checkLayout(p);
  await p.locator('.menu').tap();
  await p.locator('nav a').nth(2).tap();
  await p.waitForSelector('#step-0');
  await p.locator('#step-2').tap();
  await p.locator('#panel-2 a').tap();
  await p.waitForURL('**/n8n-rag.html#method');
  await p.close();
  console.log('Mobile menu, taps, touch drag, case links and evidence link passed.');
}
async function widths() {
  const p = await page(320, { reducedMotion: 'reduce' });
  const before = external.length;
  await p.goto(base);
  await p.waitForSelector('body[data-motion=off]');
  const links = await p.locator('.slide a').evaluateAll((as) => as.map((a) => a.href));
  assert.equal(links.length, 4);
  for (const url of [base, ...links]) {
    await p.goto(url);
    for (const width of [
      320, 360, 390, 430, 620, 621, 740, 741, 768, 860, 900, 1024, 1061, 1280, 1440,
    ]) {
      await p.setViewportSize({ width, height: 820 });
      await checkLayout(p);
      if (url === base) {
        assert.equal(await p.locator('canvas').count(), 0);
        if (width === 320 || width === 1440) await audit(p);
      } else {
        assert.deepEqual(await p.locator('.study-body section h2').allTextContents(), [
          'Problem',
          'Method',
          'Limitations',
        ]);
        if (width === 320) await audit(p);
      }
    }
  }
  await p.goto(base + '#contact');
  await p.waitForTimeout(250);
  assert.equal(external.length, before);
  await controls(p);
  await p.locator('#step-1').click();
  await audit(p);
  await p.locator('#step-2').click();
  await audit(p);
  await p.close();
  console.log('Five pages × 15 widths, noindex, reduced motion and automated axe WCAG checks passed.');
}
async function fallbacks() {
  const p = await page(390, { javaScriptEnabled: false });
  await p.goto(base);
  await checkLayout(p);
  assert.equal(await p.locator('.panels section:visible').count(), 3);
  assert.equal(await p.locator('.email:visible').count(), 1);
  for (let i = 0; i < 4; i++) {
    await p.locator('.slide a').nth(i).click();
    await p.waitForURL('**/cases/*.html');
    assert.equal(await p.locator('.study-body section:visible').count(), 3);
    await p.locator('.study>a').first().click();
  }
  await p.close();
  const q = await page(1024);
  await q.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type.startsWith('webgl') ? null : original.call(this, type, ...rest);
    };
  });
  await q.route('**/lib/smooothy.js', (r) => r.abort());
  await q.route('**/lib/anime.js', (r) => r.abort());
  await q.goto(base);
  await q.waitForTimeout(350);
  assert.equal(await q.locator('.field canvas').count(), 0);
  assert.ok(await q.locator('.field img').isVisible());
  await q.locator('#rail').press('End');
  await onScreen(q, 3);
  await controls(q);
  await q.close();
  console.log(
    'No-JS cases and trace, no-WebGL poster, and failed slider and animation modules passed.'
  );
}

try {
  if (!base) {
    server = spawn(
      'python3',
      ['-u', '-m', 'http.server', '0', '--directory', 'public', '--bind', '127.0.0.1'],
      { stdio: ['ignore', 'pipe', 'ignore'] }
    );
    const [header] = await once(server.stdout, 'data');
    base = 'http://127.0.0.1:' + header.toString().match(/port (\d+)/)[1] + '/';
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  await desktop();
  await mobile();
  await widths();
  await fallbacks();
  assert.deepEqual(errors, []);
  console.log('No page exceptions or failing local HTTP responses.');
} finally {
  await browser?.close();
  server?.kill();
}
