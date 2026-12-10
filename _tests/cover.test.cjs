const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createServer } = require('http-server');
const { launch } = require('puppeteer-core');

test('the showreel seeks to the last cold drag position and responds to keyboard input', { timeout: 30000 }, async (t) => {
  const server = createServer({ root: '_site', cache: -1 }).server;
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  t.after(async () => {
    try { await browser?.close(); }
    finally { await new Promise(resolve => server.close(resolve)); }
  });
  const url = `http://127.0.0.1:${server.address().port}/`;

  browser = await launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    defaultViewport: { width: 390, height: 844 },
  });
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
  assert.ok(firstPlayTime >= .95 && firstPlayTime < 1.5, `First play started at ${firstPlayTime}s`);
  await page.click(play);
  await page.waitForSelector(`${play}[aria-pressed="false"]`);
});
