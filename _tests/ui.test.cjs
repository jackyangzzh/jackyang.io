const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createServer } = require('http-server');
const { launch } = require('puppeteer-core');

test('the mobile UI exposes current state, fallbacks, and accessible controls', { timeout: 30000 }, async (t) => {
  const server = createServer({ root: '_site', cache: -1 }).server;
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  t.after(async () => {
    try { await browser?.close(); }
    finally { await new Promise(resolve => server.close(resolve)); }
  });
  const origin = `http://127.0.0.1:${server.address().port}`;

  browser = await launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    defaultViewport: { width: 390, height: 844 },
  });
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setRequestInterception(true);
  page.on('request', request => request.url().startsWith(origin + '/') ? request.continue() : request.abort());

  // A case study belongs to Projects in both navigations.
  await page.goto(`${origin}/projects/fakehaul/`, { waitUntil: 'load' });
  const current = await page.$$eval('nav [aria-current="page"]', links => links.map(a => [a.closest('nav').getAttribute('aria-label'), a.textContent.replace(/^\d+/, '').trim()]));
  assert.deepEqual(current, [['Primary', 'Projects'], ['Mobile', 'Projects'], ['Site', 'Projects']]);

  // Outside an open modal dialog the page is inert, so its live region is silent.
  await page.click('[data-cmdk-open]');
  await page.waitForSelector('dialog[open] input');
  const spoken = async () => JSON.stringify(await page.accessibility.snapshot({ interestingOnly: false }));
  await page.keyboard.type('zzqqxx');
  await page.waitForFunction(() => document.querySelector('dialog[open] [aria-live]')?.textContent === 'No results for zzqqxx');
  assert.match(await spoken(), /No results for zzqqxx/);
  await page.keyboard.press('Escape');

  // The shortcut is visible at desktop width, so it must be part of the name.
  await page.setViewport({ width: 1024, height: 768 });
  const searchTree = await page.accessibility.snapshot({ interestingOnly: false });
  assert.match(JSON.stringify(searchTree), /"name":"Search the site (⌘K|Ctrl K)"/);

  // A category hash filters before site.js loads, then future hash changes
  // update the same filter instead of leaving the address bar out of sync.
  const cold = await browser.newPage();
  await cold.setRequestInterception(true);
  cold.on('request', request => {
    if (request.url().includes('/assets/js/site.js')) return request.abort();
    return request.url().startsWith(origin + '/') ? request.continue() : request.abort();
  });
  await cold.goto(`${origin}/projects/#research`, { waitUntil: 'domcontentloaded' });
  const coldState = await cold.$$eval('.prow', rows => ({
    categories: rows.filter(row => row.getClientRects().length).map(row => row.dataset.cat),
    selected: document.querySelector('[data-filter][aria-pressed="true"]')?.dataset.filter,
    root: document.documentElement.dataset.projects,
  }));
  assert.ok(coldState.categories.length);
  assert.ok(coldState.categories.every(category => category === 'research'));
  assert.equal(coldState.selected, 'research');
  assert.equal(coldState.root, 'research');
  await cold.close();

  await page.goto(`${origin}/projects/`, { waitUntil: 'load' });
  await page.evaluate(() => { location.hash = 'personal'; });
  await page.waitForFunction(() => document.querySelector('[data-filter="personal"]')?.getAttribute('aria-pressed') === 'true');
  const personal = await page.$$eval('.prow', rows => rows.filter(row => row.getClientRects().length).map(row => row.dataset.cat));
  assert.ok(personal.length);
  assert.ok(personal.every(category => category === 'personal'));

  // With JavaScript disabled, the checkbox still opens the menu and the
  // footer exposes the main destinations.
  const nojs = await browser.newPage();
  await nojs.setJavaScriptEnabled(false);
  await nojs.setViewport({ width: 390, height: 844 });
  await nojs.goto(`${origin}/projects/`, { waitUntil: 'load' });
  await nojs.click('.hd__burger');
  await new Promise(resolve => setTimeout(resolve, 300));
  const noScriptState = await nojs.evaluate(() => ({
    className: document.documentElement.className,
    checked: document.querySelector('.mnav-toggle').checked,
    opacity: getComputedStyle(document.querySelector('.mnav')).opacity,
    visibility: getComputedStyle(document.querySelector('.mnav')).visibility,
  }));
  assert.equal(noScriptState.className, '');
  assert.equal(noScriptState.checked, true);
  assert.equal(noScriptState.opacity, '1');
  assert.equal(noScriptState.visibility, 'visible');
  const footerLinks = await nojs.$$eval('.ft__site a', links => links.map(link => link.getAttribute('href')));
  assert.deepEqual(footerLinks, ['/', '/projects/', '/#experience', '/writing/']);
  await nojs.close();

  // The time label is hidden at rest but still begins within the 320px
  // viewport; otherwise its centering transform creates horizontal overflow.
  await page.setViewport({ width: 320, height: 720 });
  await page.goto(origin, { waitUntil: 'load' });
  await page.waitForSelector('.signal__wave');
  const label = await page.$eval('[data-signal-time]', element => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right, viewport: innerWidth };
  });
  assert.ok(label.left >= 0);
  assert.ok(label.right <= label.viewport);
});
