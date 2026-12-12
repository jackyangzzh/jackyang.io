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
