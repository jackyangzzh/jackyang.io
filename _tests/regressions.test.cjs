const assert = require('node:assert/strict');
const { test } = require('node:test');
const openSite = require('./browser.cjs');

test('desktop project previews load only the filtered category until the filter changes', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 1440, height: 900 });
  const requested = new Set();
  page.on('request', request => {
    if (request.url().startsWith(origin + '/assets/img/projects/')) requested.add(request.url());
  });
  await page.goto(origin + '/projects/#research');
  await page.waitForSelector('.prow[data-cat="research"] .is-active');
  await page.waitForNetworkIdle();
  const research = await page.$$eval('.prow[data-cat="research"] a', links => links.map(link =>
    document.querySelector('[data-slide="' + link.dataset.preview + '"] img').currentSrc));
  assert.ok(research.length && research.every(Boolean));
  assert.deepEqual(requested, new Set(research));

  await page.click('[data-filter="all"]');
  await page.focus('.prow[data-cat="professional"] a');
  const preview = await page.$eval('[data-slide].is-on img', async img => {
    await img.decode();
    return img.currentSrc;
  });
  assert.ok(requested.has(preview) && !research.includes(preview));
});

test('resizing an open mobile menu restores keyboard access to the page', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  await page.click('.hd__burger');
  await page.focus('[data-menu] a');
  assert.ok(await page.$eval('main', main => main.inert));
  await page.setViewport({ width: 1280, height: 800 });
  await page.waitForSelector('[data-menu-toggle][aria-expanded="false"]', { timeout: 2000 });
  await page.focus('main a[href]');
  assert.ok(await page.$eval('main', main => main.contains(document.activeElement)));
});

test('a delayed clipboard denial leaves a newer search intact', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => new Promise((_, reject) => {
      window.denyCopy = () => reject(new DOMException('Denied', 'NotAllowedError'));
    });
  });
  await page.click('[data-cmdk-open]');
  await page.keyboard.type('copy email');
  await page.keyboard.press('Enter');
  await page.$eval('dialog input', input => input.select());
  await page.keyboard.type('writing');
  await page.evaluate(() => window.denyCopy());
  assert.equal(await page.$eval('dialog[open] input', input => input.value), 'writing');
  await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
  assert.equal(page.url(), origin + '/writing/');
});

test('showreel resumes on tab return unless the visitor paused it', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.goto(origin);
  const video = await page.waitForSelector('.animation video');
  await video.scrollIntoView();
  const playing = () => page.waitForFunction(v => !v.paused && v.currentTime > 0, { timeout: 4000 }, video);
  await playing();
  const other = await page.browserContext().newPage();
  await other.bringToFront();
  await page.waitForFunction(v => document.hidden && v.paused, { polling: 50, timeout: 3000 }, video);
  await page.bringToFront();
  await playing();
  await page.click('.animation button');
  assert.ok(await video.evaluate(v => v.paused));
  await other.bringToFront();
  await page.waitForFunction(() => document.hidden, { polling: 50, timeout: 3000 });
  await page.bringToFront();
  await page.waitForFunction(() => !document.hidden);
  assert.ok(await video.evaluate(v => v.paused));
});

test('rapid theme toggles keep state clean without unhandled rejections', async t => {
  const { page, origin } = await openSite(t);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.evaluateOnNewDocument(() => {
    window.__rejections = [];
    addEventListener('unhandledrejection', e => window.__rejections.push(String(e.reason)));
  });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.goto(origin);
  const toggle = await page.waitForSelector('[data-theme-toggle]:not([hidden])');
  const start = await page.evaluate(() =>
    document.documentElement.getAttribute('data-theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  await toggle.evaluate(el => {
    const click = () => el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    click();
    click();
  });
  await page.waitForFunction(() => !document.documentElement.classList.contains('theme-vt'), { timeout: 3000 });
  const end = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  const rejections = await page.evaluate(() => window.__rejections);
  assert.equal(end, start);
  assert.deepEqual(errors, []);
  assert.deepEqual(rejections, []);
});
