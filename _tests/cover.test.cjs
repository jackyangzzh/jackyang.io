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
  for (const [path, button] of [['/', '[data-cover-toggle]'], ['/projects/holos/', '.loop__btn']]) {
    await motion('no-preference');
    await page.goto(origin + path);
    const control = await page.waitForSelector(button);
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
  }
});

test('the showreel seeks to the last cold drag position and responds to keyboard input', { timeout: 30000 }, async (t) => {
  const { browser, origin } = await openSite(t);
  const url = origin + '/';
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);

  let releaseMedia;
  const mediaReady = new Promise(resolve => { releaseMedia = resolve; });
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (!request.url().startsWith(url)) return request.abort();
    if (request.resourceType() === 'media') return mediaReady.then(() => request.continue());
    return request.continue();
  });

  const slider = '[data-cover-scrub]';
  const video = '[data-cover-video]';
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const control = await page.waitForSelector(`${slider}:not([hidden])`);
  assert.equal(await control.evaluate(el => el.type), 'range');
  assert.equal(await control.evaluate(el => el.getAttribute('aria-label')), 'Showreel position');
  await control.scrollIntoView();
  const { x, y, width, height } = await control.boundingBox();
  const trackY = y + height / 2;
  await page.mouse.move(x + width * .2, trackY);
  await page.mouse.down();
  await page.mouse.move(x + width * .8, trackY, { steps: 5 });
  await page.mouse.up();

  const endOfDrag = await control.evaluate(el => el.valueAsNumber);
  assert.ok(endOfDrag >= 75 && endOfDrag <= 85);
  assert.equal(await page.$eval(video, el => el.readyState), 0);
  releaseMedia();
  await page.waitForFunction((selector, percent) => {
    const el = document.querySelector(selector);
    return Math.abs(el.currentTime / el.duration * 100 - percent) < .1;
  }, { timeout: 7000 }, video, endOfDrag);
  assert.equal(await page.$eval(video, el => el.paused), true);

  await control.focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await control.evaluate(el => el.valueAsNumber), endOfDrag - 1);
  await page.waitForFunction((selector, percent) => {
    const el = document.querySelector(selector);
    return Math.abs(el.currentTime / el.duration * 100 - percent) < .1;
  }, { timeout: 7000 }, video, endOfDrag - 1);

  await page.reload({ waitUntil: 'domcontentloaded' });
  const play = '[data-cover-toggle]';
  await page.$eval(video, el => el.addEventListener('playing', () => {
    el.dataset.firstPlayTime = String(el.currentTime);
  }, { once: true }));
  await page.click(play);
  await page.waitForSelector(`${video}[data-first-play-time]`, { timeout: 7000 });
  const firstPlayTime = await page.$eval(video, el => Number(el.dataset.firstPlayTime));
  assert.ok(firstPlayTime >= 0 && firstPlayTime < .25, `First play started at ${firstPlayTime}s`);
  assert.equal(await page.$eval(video, el => el.duration), 20);
  await page.click(play);
  await page.waitForSelector(`${play}[aria-pressed="false"]`);

  for (const [title, start, href] of [
    ['Holos', 10 + 1 / 3, '/projects/holos/'],
    ['FakeHaul', 15 + 1 / 3, '/projects/fakehaul/'],
    ['Mesh', 5, '/projects/mesh-avatars/'],
    ['Copilot', 0, '/#exp-teams-ai'],
  ]) {
    await page.click(`[aria-label="Play ${title} chapter"]`);
    await page.waitForFunction(start => {
      const film = document.querySelector('[data-cover-video]');
      return !film.paused && !film.seeking && Math.abs(film.currentTime - start) < 1;
    }, { timeout: 5000 }, start);
    assert.equal(await page.$eval('.cover__more', a => a.getAttribute('href')), href);
    assert.equal(await page.$eval('.cover__chapters [aria-current]', b => b.getAttribute('aria-label')), `Play ${title} chapter`);
  }
  await page.click('.cover__more');
  await page.waitForSelector('#exp-teams-ai:target');
  await page.waitForSelector('.hd__nav [data-section="experience"][aria-current]');
});
