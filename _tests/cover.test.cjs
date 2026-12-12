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

for (const [path, name] of [['/', 'jack-yang-showreel'], ['/projects/fakehaul/', 'checkout']]) {
  test(name + ' animates as an image, respects reduced motion and remembers Stop', { timeout: 18000 }, async t => {
    const { browser, origin } = await openSite(t);
    const page = await browser.newPage();
    const motion = value => page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value }]);
    const requests = [];
    await page.setRequestInterception(true);
    page.on('request', request => {
      if (!request.url().startsWith(origin + '/')) return request.abort();
      if (request.resourceType() === 'media' || request.url().includes(name + '.')) requests.push(request.url());
      return request.continue();
    });
    await motion('reduce');
    await page.goto(origin + path);
    const image = await page.waitForSelector('.animation img', { timeout: 2000 });
    const button = await page.waitForSelector('.animation button:not([hidden])');
    const loaded = ext => page.waitForFunction(suffix => {
      const img = document.querySelector('.animation img');
      return img.naturalWidth && img.complete && new URL(img.currentSrc).pathname.endsWith(suffix);
    }, { timeout: 4000 }, name + '.' + ext);
    assert.match(await image.evaluate(el => el.src), /\.gif($|\?)/);
    await page.waitForNetworkIdle();
    assert.equal(requests.some(url => /\.(gif|avif)$/.test(url)), false);
    // Play must also work in the same task as scrolling the image into view.
    await button.evaluate(el => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      el.click();
    });
    await loaded('avif');
    await button.focus();
    await page.keyboard.press('Space');
    await loaded('webp');
    await motion('no-preference');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await image.scrollIntoView();
    await loaded('webp');

    requests.length = 0;
    await page.reload();
    const loop = await page.waitForSelector('.animation img');
    await loop.scrollIntoView();
    await loaded('avif');
    const before = await loop.screenshot();
    await new Promise(resolve => setTimeout(resolve, 550));
    assert.notDeepEqual(await loop.screenshot(), before);
    assert.ok(requests.every(url => url.includes(name + '.avif')), requests.join(', '));
    await motion('reduce');
    await loaded('webp');
    await motion('no-preference');
    await loaded('avif');
  });
}
