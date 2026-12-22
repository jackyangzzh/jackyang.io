const assert = require('node:assert/strict');
const { test } = require('node:test');
const openSite = require('./browser.cjs');

test('waveform resumes from the chosen pause and the agent takes its turn', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin);
  const stage = await page.waitForSelector('[data-signal-stage][role="slider"]');
  await stage.scrollIntoView();
  const stops = await page.$$('.signal__stop');
  assert.equal(stops.length, 3);
  assert.deepEqual(await page.$$eval('.signal__stop', els => els.map(el => el.dataset.does)), ['waits', 'waits', 'speaks']);
  for (const stop of stops) {
    const { x, y, width } = await stop.boundingBox();
    await page.mouse.click(x + width / 2 + 7, y + 3);
    const head = await page.$eval('[data-signal-head]', el => el.getBoundingClientRect().x);
    assert.ok(Math.abs(head - x - width / 2) < 1);
  }
  await stage.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  const time = () => page.$eval('[data-signal-time]', el => Number(el.textContent.split(':')[1]));
  const pause = await time();
  assert.ok(pause > 4 && pause < 4.5);
  await page.click('[data-signal-play]');
  await page.waitForSelector('[data-signal][data-state="playing"]');
  await page.waitForFunction(() => document.querySelector('.signal__text.is-live'));
  assert.ok(await time() >= pause - .05, 'Resume went back to the beginning');
  await page.waitForSelector('.signal__text.is-live.is-agent', { timeout: 1800 });
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /^Agent:/);
  assert.ok(await stage.evaluate(el => Number(el.getAttribute('aria-valuenow'))) > pause);
});

test('the waveform stops when motion preferences change, then allows manual playback', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.goto(origin);
  const figure = await page.waitForSelector('[data-signal]');
  await figure.scrollIntoView();
  const state = name => page.waitForSelector(`[data-signal][data-state="${name}"]`, { timeout: 3500 });
  await state('playing');
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await state('held');
  await page.click('[data-signal-play]');
  await state('playing');
});

test('search prioritizes the work visitors see on the homepage', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.goto(origin + '/writing/');
  for (const query of ['Copilot', 'Teams', 'AI', 'showreel']) {
    await page.click('[data-cmdk-open]');
    await page.keyboard.type(query);
    const first = await page.$eval('dialog', dialog => dialog.querySelector('[aria-selected="true"]')?.textContent);
    assert.match(first || '', query === 'showreel' ? /Showreel/ : /Teams AI/, query);
    await page.keyboard.press('Escape');
  }
});

test('search offers a selectable email when clipboard access is denied', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.goto(origin);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError'); };
  });
  await page.click('[data-cmdk-open]');
  await page.keyboard.type('copy email');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const field = document.querySelector('dialog[open] input');
    const email = JSON.parse(document.querySelector('#cmdk-data').textContent).email;
    return field && field.value.slice(field.selectionStart, field.selectionEnd) === email;
  }, { timeout: 2000 });
});

test('search from an open mobile menu leaves the destination interactive', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin);
  await page.click('.hd__burger');
  assert.equal(await page.$eval('main', el => el.inert), true);
  await page.click('[data-cmdk-open]');
  await page.keyboard.type('showreel');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#work:target');
  assert.equal(await page.$eval('main', el => el.inert), false);
  assert.equal(await page.$eval('[data-menu-toggle]', el => el.checked), false);
});

test('the mobile UI exposes current state, fallbacks, and accessible controls', { timeout: 30000 }, async (t) => {
  const { browser, origin } = await openSite(t);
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
  await page.keyboard.press('ArrowUp');
  const selected = () => page.evaluate(() => {
    const active = document.querySelectorAll('[role="option"][aria-selected="true"]');
    return {
      ids: [...active].map(option => option.id),
      descendant: document.querySelector('dialog input').getAttribute('aria-activedescendant'),
    };
  });
  const last = await page.$$eval('[role="option"]', options => options.at(-1).id);
  assert.deepEqual(await selected(), { ids: [last], descendant: last });
  await page.keyboard.type('zzqqxx');
  await page.waitForFunction(() => document.querySelector('dialog[open] [aria-live]')?.textContent === 'No results for zzqqxx');
  assert.match(await spoken(), /No results for zzqqxx/);
  assert.deepEqual(await selected(), { ids: [], descendant: null });
  await page.keyboard.press('Escape');

  // The shortcut is visible at desktop width, so it must be part of the name.
  await page.setViewport({ width: 1024, height: 768 });
  const searchTree = await page.accessibility.snapshot({ interestingOnly: false });
  assert.match(JSON.stringify(searchTree), /"name":"Search the site (⌘K|Ctrl K)"/);

  // A category hash filters before projects.js loads, then future hash changes
  // update the same filter instead of leaving the address bar out of sync.
  const cold = await browser.newPage();
  await cold.setRequestInterception(true);
  cold.on('request', request => {
    if (request.resourceType() === 'script') return request.abort();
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
  await cold.click('.hd__burger');
  await cold.waitForSelector('.mnav', { visible: true, timeout: 1000 });
  assert.equal(await cold.$$eval('[data-cmdk-open], [data-theme-toggle]', buttons =>
    buttons.some(button => button.offsetWidth)), false);
  await cold.close();

  await page.goto(`${origin}/projects/`, { waitUntil: 'load' });
  assert.equal(await page.$$eval('[data-filter]', buttons => new Set(buttons.map(b => b.offsetTop)).size), 1);
  await page.evaluate(() => { location.hash = 'personal'; });
  await page.waitForFunction(() => document.querySelector('[data-filter="personal"]')?.getAttribute('aria-pressed') === 'true');
  const personal = await page.$$eval('.prow', rows => rows.filter(row => row.getClientRects().length).map(row => row.dataset.cat));
  assert.ok(personal.length);
  assert.ok(personal.every(category => category === 'personal'));

  await page.click('[data-filter="research"]');
  const preview = await page.evaluate(() => ({
    hash: location.hash,
    link: document.querySelector('[data-viewer-link]').href,
    first: [...document.querySelectorAll('.prow')].find(row => row.getClientRects().length).querySelector('a').href,
    slide: document.querySelector('[data-slide].is-on').dataset.slide,
    active: document.querySelector('.prow__link.is-active').dataset.preview,
  }));
  assert.equal(preview.hash, '#research');
  assert.equal(preview.link, preview.first);
  assert.equal(preview.slide, preview.active);
  assert.equal(await page.$eval('.viewer__hud', el => el.textContent.trim()), '01 / 02');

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

  const actions = await page.$$eval('.hero__btns a', links => links.map(link => link.href));
  assert.deepEqual(actions, await page.$$eval('.ft a', links => {
    const resume = links.find(link => link.pathname.endsWith('.pdf'));
    const linkedin = links.find(link => link.hostname.endsWith('linkedin.com'));
    return [resume.href, linkedin.href];
  }));
  assert.ok(await page.$eval('.signal__btn', button => button.offsetHeight >= 44));
  const stage = await page.waitForSelector('[data-signal-stage][role="slider"]');
  await stage.focus();
  const captionHeight = () => page.$eval('.signal__cap', el => el.offsetHeight);
  const initialHeight = await captionHeight();
  assert.equal(await page.$eval('.signal__cta', link => getComputedStyle(link).visibility), 'hidden');
  await page.keyboard.press('End');
  assert.equal(await captionHeight(), initialHeight);
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => document.activeElement.matches('.signal__cta') &&
    !document.activeElement.closest('[aria-hidden="true"]')));
  await page.keyboard.down('Shift');
  await page.keyboard.press('Tab');
  await page.keyboard.up('Shift');
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /^Agent:/);
  assert.equal(await page.$eval('.signal__cta', a => a.href), await page.$eval('[data-signal]', fig => fig.dataset.signalSchedule));
  await page.keyboard.press('ArrowLeft');
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /0.75 s pause/);
  await page.keyboard.press('Home');
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /^Hiring manager:/);
});

test('reduced motion keeps demo clips on their posters until Play', { timeout: 15000 }, async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const media = [];
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (request.resourceType() === 'media') media.push(request.url());
    return request.url().startsWith(origin + '/') ? request.continue() : request.abort();
  });
  await page.goto(origin + '/projects/holos/');
  const play = await page.waitForSelector('.loop__btn');
  await play.scrollIntoView();
  await page.waitForNetworkIdle();
  assert.equal(media.length, 0);
  await play.click();
  await page.waitForFunction(() => document.querySelector('.loop video').currentTime > 0);
  assert.ok(media.length > 0);
  await play.click();
  assert.equal(await page.$eval('.loop video', video => video.paused), true);
});

test('showreel links lead directly to each featured project', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin);
  const links = await page.$$eval('.cover__links a', items =>
    items.map(a => [a.textContent.trim(), a.getAttribute('href')]));
  assert.deepEqual(links, [
    ['Copilot', '/#exp-teams-ai'],
    ['Mesh', '/projects/mesh-avatars/'],
    ['Holos', '/projects/holos/'],
    ['FakeHaul', '/projects/fakehaul/'],
  ]);
  await page.click('.cover__links a');
  await page.waitForSelector('#exp-teams-ai:target');
  await page.waitForSelector('.hd__nav [data-section="experience"][aria-current]');
});

test('mobile contents jumps to a section, closes, and stays available while reading', { timeout: 15000 }, async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin + '/projects/fakehaul/');
  await page.waitForSelector('[data-toc-list] a');
  const toggle = '[data-toc] button';
  const links = '[data-toc-list] a';
  assert.equal(await page.$eval(links, link => link.getClientRects().length), 0);
  await page.click(toggle);
  const destination = await page.$eval(links, link => link.hash);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.waitForFunction(hash => location.hash === hash, {}, destination);
  assert.equal(await page.$eval(toggle, button => button.getAttribute('aria-expanded')), 'false');
  const bounds = await page.evaluate(() => ({
    header: document.querySelector('[data-hd]').getBoundingClientRect().bottom,
    button: document.querySelector('[data-toc] button').getBoundingClientRect().toJSON(),
    target: document.querySelector(':target').getBoundingClientRect().top,
    focused: document.activeElement.matches(':target'),
  }));
  assert.ok(bounds.focused);
  assert.ok(bounds.button.top >= bounds.header && bounds.button.bottom <= bounds.target);
  assert.ok(bounds.target < 400);

  await page.click(toggle);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval(toggle, button => button === document.activeElement), true);
  assert.equal(await page.$eval(links, link => link.getClientRects().length), 0);
  await page.setViewport({ width: 844, height: 390 });
  await page.click(toggle);
  const last = await page.$('[data-toc-list] li:last-of-type a');
  await last.click();
  await page.waitForSelector('[data-toc-list] li:last-of-type a[aria-current="location"]');
  assert.equal(await last.evaluate(link => link.hash), new URL(page.url()).hash);
  assert.equal(await page.$eval('.toc__current', el => el.textContent), 'Press coverage');
  const total = await page.$$eval('[data-prose] > h2', headings => headings.length);
  assert.equal(await page.$eval('.toc__count', el => el.textContent), `${total} / ${total}`);

  await page.setViewport({ width: 1280, height: 800 });
  assert.equal(await page.$eval(toggle, button => button.getClientRects().length), 0);
  // Resizing reflows the article. Use the desktop list to reach a new heading.
  const second = '[data-toc-list] li:nth-child(2) a';
  await page.click(second);
  await page.waitForSelector(second + '[aria-current="location"]', { visible: true });
  assert.equal(await page.$eval(second, link => link.hash), new URL(page.url()).hash);
});

test('Back returns to the same featured project at its original scroll position', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  await page.setViewport({ width: 1169, height: 820 });
  await page.goto(origin);
  await page.waitForSelector('.signal__wave');
  await page.evaluate(() => document.fonts.ready);
  const card = '.card[href="/projects/fakehaul/"]';
  await page.$eval(card, a => a.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForSelector('.hd__nav [data-section="work"][aria-current]');
  const top = () => page.$eval(card, a => a.getBoundingClientRect().top);
  const before = await top();
  await page.focus(card);
  await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
  await page.waitForSelector('.cs__highlight[href="#press-coverage"]');
  await page.goBack();
  await page.waitForSelector('.hd__nav [data-section="work"][aria-current]');
  await page.evaluate(() => document.fonts.ready);
  assert.ok(Math.abs(await top() - before) <= 1);
});

test('phones get the contents bar at first paint, 40px targets, and an intro in landscape', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  const phone = { width: 390, height: 844, isMobile: true, hasTouch: true };
  await page.setViewport(phone);

  // Without the scripts these still hold their place, so they can't move the page later.
  const cold = await browser.newPage();
  await cold.setViewport(phone);
  await cold.setRequestInterception(true);
  cold.on('request', request => request.resourceType() === 'script' ? request.abort() : request.continue());
  await cold.goto(origin + '/projects/holos/', { waitUntil: 'domcontentloaded' });
  for (const reserved of ['.toc__toggle', '.copy']) assert.ok(await cold.$eval(reserved, el => el.offsetHeight) > 0, reserved);

  // A tap 19px above or below the middle of a small control still lands on it.
  const missed = () => page.evaluate(() => {
    const controls = '.hd__mark, .cs__back, .cs__links a, .loop__btn, .addr, .copy, .ft__email, .ft__list a, .ft__site a, .ft__top';
    return [...document.querySelectorAll(controls)].filter(el => el.getClientRects().length).flatMap(el => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const box = el.getBoundingClientRect();
      return [-19, 19].filter(dy => !el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2 + dy)))
        .map(dy => `${el.className} ${el.textContent.trim()} ${dy}`);
    });
  });
  for (const path of ['/', '/projects/holos/']) {
    await page.goto(origin + path);
    await page.waitForSelector('[data-cmdk-open]:not([hidden])');
    assert.deepEqual(await missed(), []);
  }

  await page.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true });
  await page.goto(origin);
  assert.ok(await page.$eval('.hero__intro', el => el.getBoundingClientRect().top) < 390);
});

test('the career timeline draws up to today with the scroll, and is whole without motion', async t => {
  const { browser, origin } = await openSite(t);
  const page = await browser.newPage();
  // How far right of the track's visible part the "now" line sits, in pixels.
  const at = async (share) => {
    await page.$eval('.tl', (el, share) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * share, behavior: 'instant' }), share);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    return page.evaluate(() => {
      const track = document.querySelector('.tl__track');
      const clip = getComputedStyle(track).clipPath;
      const hidden = clip === 'none' ? 0 : parseFloat(clip.split(' ')[1]) / 100;
      const now = document.querySelector('.tl__now');
      const line = now.getBoundingClientRect().x + now.offsetWidth * parseFloat(getComputedStyle(now).getPropertyValue('--l')) / 100;
      const box = track.getBoundingClientRect();
      return { hidden, gap: Math.abs(line - (box.right - box.width * hidden)) };
    });
  };
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewport({ width, height });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
    await page.goto(origin);
    const drawing = await at(.7);
    assert.ok(drawing.hidden > .1 && drawing.gap < 1, JSON.stringify(drawing));
    assert.equal((await at(.4)).hidden, 0);
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    assert.equal((await at(.7)).hidden, 0);
  }
});
