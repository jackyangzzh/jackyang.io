const assert = require('node:assert/strict');
const { test } = require('node:test');
const openSite = require('./browser.cjs');

test('loops respect motion changes and remember a manual pause', { timeout: 20000 }, async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', request => request.url().startsWith(origin + '/') ? request.continue() : request.abort());
  const motion = value => page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value }]);
  const paused = value => page.waitForFunction(expected => document.querySelector('video').paused === expected,
    { timeout: 3000 }, value);
  await motion('no-preference');
  await page.goto(origin + '/projects/holos/');
  const control = await page.waitForSelector('.loop__btn');
  await page.$eval('video', v => v.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
  await motion('reduce');
  await paused(true);
  await control.click();
  await paused(false);
  await control.click();
  await paused(true);
  await motion('no-preference');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction(() => document.querySelector('video').getBoundingClientRect().top > innerHeight);
  await control.scrollIntoView();
  await page.waitForNetworkIdle();
  assert.equal(await page.$eval('video', v => v.paused), true);
});

for (const [path, name, duration] of [['/', 'jack-yang-showreel', 20], ['/projects/fakehaul/', 'checkout', 15]]) {
  test(name + ' restores its poster and retries when every source fails', { timeout: 15000 }, async t => {
    const { browser, origin } = await openSite(t);
    const page = await browser.newPage();
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.setRequestInterception(true);
    let offline = true;
    page.on('request', req => offline && req.resourceType() === 'media' ? req.abort() : req.continue());
    await page.goto(origin + path);
    const button = await page.waitForSelector('.animation button:not([hidden])');
    await button.click();
    await page.waitForSelector('.animation button[aria-label="Retry video"]', { timeout: 3500 });
    assert.ok(await page.$eval('.animation video', v => v.paused && getComputedStyle(v).opacity === '0' &&
      getComputedStyle(v.parentElement).backgroundImage.includes(v.poster)));
    offline = false;
    await button.click();
    await page.waitForFunction(() => document.querySelector('.animation video').currentTime > 0);
    assert.equal(await button.evaluate(b => b.getAttribute('aria-label')), 'Pause animation');
  });

  test(name + ' loops silently in view and respects reduced motion and manual pause', { timeout: 20000 }, async t => {
    const { browser, origin } = await openSite(t);
    const page = await browser.newPage();
    const motion = value => page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value }]);
    const requests = new Set();
    await page.setRequestInterception(true);
    page.on('request', request => {
      if (!request.url().startsWith(origin + '/')) return request.abort();
      const url = new URL(request.url());
      if (url.pathname.includes(name) && !url.pathname.endsWith('.webp')) requests.add(url.pathname);
      return request.continue();
    });
    await motion('reduce');
    await page.goto(origin + path);
    const video = await page.waitForSelector('.animation video', { timeout: 3000 });
    const button = await page.waitForSelector('.animation button:not([hidden])');
    const playing = () => page.waitForFunction(v => !v.paused && v.currentTime > 0, { timeout: 4000 }, video);
    const paused = () => page.waitForFunction(v => v.paused, { timeout: 3000 }, video);
    await page.waitForNetworkIdle();
    assert.equal(requests.size, 0);
    assert.ok(await video.evaluate(v => v.paused && v.loop && v.playsInline && v.muted && !v.controls && v.poster.endsWith('.webp')));

    // Play must also work in the same task as scrolling the video into view.
    await button.evaluate(el => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      el.click();
    });
    await playing();
    assert.equal(await video.evaluate(v => v.duration), duration);
    await button.focus();
    await page.keyboard.press('Space');
    await paused();
    await motion('no-preference');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await video.scrollIntoView();
    await page.waitForNetworkIdle();
    assert.ok(await video.evaluate(v => v.paused));

    await page.reload();
    const loop = await page.waitForSelector('.animation video');
    await loop.scrollIntoView();
    await page.waitForFunction(v => !v.paused && v.currentTime > 0.2, { timeout: 4000 }, loop);
    const mobile = await loop.evaluate(v => new URL(v.currentSrc).pathname);
    assert.ok(mobile.endsWith(name + '-mobile.mp4'), mobile);
    assert.deepEqual([...requests], [mobile]);
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForFunction(v => v.paused, { timeout: 3000 }, loop);
    await loop.scrollIntoView();
    await page.waitForFunction(v => !v.paused, { timeout: 3000 }, loop);
    await loop.evaluate(v => { v.currentTime = v.duration - 0.25; });
    await page.waitForFunction(v => !v.paused && !v.seeking && v.currentTime < 1, { timeout: 3000 }, loop);
    await motion('reduce');
    await page.waitForFunction(v => v.paused, { timeout: 3000 }, loop);
    await motion('no-preference');
    await page.waitForFunction(v => !v.paused, { timeout: 3000 }, loop);
  });
}

test('the showreel highlights the matching project after seeking forward and back', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin);
  const video = await page.waitForSelector('.cover video');
  await page.click('.cover .animation button');
  await page.waitForSelector('.cover__links a[aria-current="time"]');
  await video.evaluate(v => v.pause());
  for (const [seconds, title] of [[2.5, 'Copilot'], [7.665, 'Mesh'], [12.83, 'Holos'], [17.665, 'FakeHaul'], [0, 'Copilot']]) {
    await video.evaluate((v, time) => new Promise(resolve => {
      v.addEventListener('seeked', () => resolve(), { once: true });
      v.currentTime = time;
    }), seconds);
    const active = await page.$$eval('.cover__links [aria-current="time"]', links =>
      links.map(a => [a.textContent.trim(), Number(a.style.getPropertyValue('--progress')).toFixed(2)]));
    assert.deepEqual(active, [[title, seconds ? '0.50' : '0.00']]);
  }
});

test('a slow desktop connection gets the smaller video only after Play', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'connection', { value: { downlink: 1.6 } });
  });
  const media = [];
  page.on('request', req => { if (req.resourceType() === 'media') media.push(new URL(req.url()).pathname); });
  await page.goto(origin + '/projects/fakehaul/');
  const button = await page.waitForSelector('.animation button:not([hidden])');
  assert.deepEqual(media, []);
  await button.click();
  await page.waitForFunction(() => document.querySelector('.animation video').currentTime > 0);
  assert.deepEqual([...new Set(media)], ['/assets/video/fakehaul/checkout-mobile.mp4']);
});
