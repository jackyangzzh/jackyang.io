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

test('navigating from a hash section to the résumé PDF raises no ViewTransition error', async t => {
  const { page, origin } = await openSite(t);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.evaluateOnNewDocument(() => {
    window.__rejections = [];
    addEventListener('unhandledrejection', e => window.__rejections.push(String(e.reason)));
  });
  await page.goto(origin + '/#experience');
  await page.waitForSelector('#experience a[href$=".pdf"]');
  await Promise.all([
    page.waitForNavigation(),
    page.click('#experience a[href$=".pdf"]'),
  ]);
  await new Promise(resolve => setTimeout(resolve, 400));
  assert.deepEqual(errors, []);
});

test('sticky header keeps an opaque background when JavaScript is disabled', async t => {
  const { page, origin } = await openSite(t);
  await page.setJavaScriptEnabled(false);
  await page.goto(origin);
  const opacity = await page.$eval('.hd', el => getComputedStyle(el, '::before').opacity);
  assert.equal(opacity, '1');
});

test('projects results region label tracks the active filter', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin + '/projects/');
  const label = () => page.$eval('.pindex', el => el.getAttribute('aria-label'));
  assert.equal(await label(), 'All projects');
  await page.click('[data-filter="research"]');
  assert.equal(await label(), 'Research projects');
  await page.click('[data-filter="all"]');
  assert.equal(await label(), 'All projects');
  await page.goto(origin + '/projects/#professional');
  await page.waitForSelector('.prow[data-cat="professional"] .is-active');
  assert.equal(await label(), 'Professional projects');
});

test('waveform cues, career timeline, and FakeHaul hero expose clean accessible names', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  await page.waitForSelector('[data-signal-stage][role="slider"]');
  await page.waitForSelector('.signal__stop');
  assert.equal(await page.$eval('[data-signal-head]', el => el.getAttribute('aria-hidden')), 'true');
  assert.ok(await page.$$eval('.signal__stop', els => els.length > 0 && els.every(el => el.getAttribute('aria-hidden') === 'true')));
  assert.equal(await page.$eval('[data-signal-stage]', el => el.getAttribute('aria-label')), 'Hiring conversation timeline');
  assert.equal(await page.$eval('figure.tl', el => el.getAttribute('aria-label')), 'Career timeline');

  await page.goto(origin + '/projects/fakehaul/');
  const heroLabel = await page.$eval('.cs__hero', el => el.getAttribute('aria-label') || '');
  assert.ok(heroLabel.includes('virtual package'), `expected FakeHaul hero label, got: ${heroLabel}`);
});

test('conversation anchor leaves the waveform time readout clear of the sticky header', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 1440, height: 900 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin + '/#conversation');
  const stage = await page.waitForSelector('[data-signal-stage][role="slider"]');
  await stage.focus();
  await page.keyboard.press('ArrowRight');
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const gap = await page.evaluate(() => {
    const hd = document.querySelector('.hd').getBoundingClientRect().bottom;
    const time = document.querySelector('[data-signal-time]').getBoundingClientRect().top;
    return time - hd;
  });
  assert.ok(gap >= 0, `expected time readout below sticky header, got gap ${gap}`);
});

test('command menu highlights diacritic-insensitive matches without dropping accents', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  await page.click('[data-cmdk-open]');
  await page.keyboard.type('resume');
  const markForPlain = await page.$$eval('.cmdk__item', rows => {
    const row = rows.find(el => el.textContent.includes('Open résumé (PDF)'));
    return row?.querySelector('mark')?.textContent ?? '';
  });
  assert.equal(markForPlain, 'résumé');
  await page.$eval('.cmdk__input', input => input.select());
  await page.keyboard.type('résumé');
  const markForAccented = await page.$$eval('.cmdk__item', rows => {
    const row = rows.find(el => el.textContent.includes('Open résumé (PDF)'));
    return row?.querySelector('mark')?.textContent ?? '';
  });
  assert.equal(markForAccented, 'résumé');
});

test('offline YouTube poster stays visible with a reconnect message and recovers online', async t => {
  const { page, origin } = await openSite(t);
  await page.setRequestInterception(true);
  page.on('request', req => {
    const url = req.url();
    if (url.startsWith('https://i.ytimg.com/')) {
      return req.respond({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"/>' });
    }
    if (url.startsWith('https://www.youtube-nocookie.com/')) {
      return req.respond({ status: 200, contentType: 'text/html', body: '<!doctype html><body>stub</body>' });
    }
    req.continue();
  });
  await page.goto(origin + '/projects/holos/');
  await page.waitForSelector('.video__poster');
  await page.setOfflineMode(true);
  await page.evaluate(() => {
    window.__realOnline = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine');
    Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true });
  });
  await page.click('.video__poster');
  assert.equal(await page.$('.video__frame iframe'), null);
  const offlineText = await page.$eval('.video__meta', el => el.textContent);
  assert.ok(offlineText.includes('Offline'), `expected Offline message, got: ${offlineText}`);
  const announced = await page.$eval('body > [aria-live]', el => new Promise(resolve => setTimeout(() => resolve(el.textContent), 100)));
  assert.ok(announced.includes('Offline'), `expected live announcement, got: ${announced}`);

  await page.setOfflineMode(false);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
    dispatchEvent(new Event('online'));
  });
  const restoredText = await page.$eval('.video__meta', el => el.textContent);
  assert.ok(!restoredText.includes('Offline'), `expected poster title restored, got: ${restoredText}`);
  await page.click('.video__poster');
  await page.waitForSelector('.video__frame iframe');
});

test('FakeHaul press coverage grid reflows to two columns at 640px and three on desktop', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 640, height: 400 });
  await page.goto(origin + '/projects/fakehaul/');
  const cols = () => page.$eval('.press-quotes-grid', el => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length);
  assert.equal(await cols(), 2);
  await page.setViewport({ width: 1280, height: 800 });
  assert.equal(await cols(), 3);
});

test('Experience timeline includes Georgia Tech HCI within the Now line', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    await page.setViewport({ width, height });
    await page.goto(origin + '/#experience');
    await page.waitForSelector('.tl__bar[href="#exp-georgia-tech-hci"]');
    const metrics = await page.evaluate(() => {
      const bar = document.querySelector('.tl__bar[href="#exp-georgia-tech-hci"]');
      const lane = bar.closest('.tl__lane').querySelector('.tl__lane-label').textContent.trim();
      const nowEl = document.querySelector('.tl__now');
      const nowX = nowEl.getBoundingClientRect().x + nowEl.offsetWidth * parseFloat(getComputedStyle(nowEl).getPropertyValue('--l')) / 100;
      return {
        lane,
        isNow: bar.classList.contains('is-now'),
        label: bar.textContent.trim(),
        overflow: bar.getBoundingClientRect().right - nowX,
      };
    });
    assert.equal(metrics.lane, 'Research');
    assert.equal(metrics.isNow, true);
    assert.equal(metrics.label, 'GT HCI');
    assert.ok(metrics.overflow <= 2, `at ${width}px bar extends ${metrics.overflow}px past Now line`);
  }
});

test('timeline completes revealing at mid-screen and clears mobile right fade', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 1280, height: 800 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.goto(origin);
  await page.evaluate(() => document.fonts.ready);
  await page.$eval('.tl', el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.55, behavior: 'instant' }));
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const hidden = await page.$eval('.tl__track', el => {
    const clip = getComputedStyle(el).clipPath;
    return clip === 'none' ? 0 : parseFloat(clip.split(' ')[1]) / 100;
  });
  assert.equal(hidden, 0);

  await page.setViewport({ width: 390, height: 844 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const edge = await page.evaluate(() => {
    const scroller = document.querySelector('[data-tl-scroll]');
    scroller.scrollLeft = scroller.scrollWidth;
    const bar = document.querySelector('.tl__bar[href="#exp-georgia-tech"]');
    const gutter = parseFloat(getComputedStyle(scroller).paddingRight);
    return { right: bar.getBoundingClientRect().right, limit: innerWidth - gutter + 1 };
  });
  assert.ok(edge.right <= edge.limit, JSON.stringify(edge));
});

test('colophon Donda swatch uses a visible muted border in dark mode', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await page.goto(origin + '/colophon/');
  const info = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = 'var(--muted)';
    const muted = getComputedStyle(probe).color;
    probe.remove();
    const shadow = getComputedStyle(document.querySelector('.palette dt'), '::before').boxShadow;
    return { muted, shadow };
  });
  assert.ok(info.shadow.includes(info.muted), `expected ${info.muted} in ${info.shadow}`);
});
