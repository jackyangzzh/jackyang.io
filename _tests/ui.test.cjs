const assert = require('node:assert/strict');
const { test } = require('node:test');
const openSite = require('./browser.cjs');

test('waveform resumes from the chosen pause and the agent takes its turn', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin);
  const stage = await page.waitForSelector('[data-signal-stage][role="slider"]');
  await stage.scrollIntoView();
  const stops = await page.$$('.signal__stop');
  assert.equal(await stage.evaluate(el => el.getAttribute('aria-valuemax')), '12.0');
  assert.deepEqual(await page.$$eval('.signal__stop', els => els.map(el => el.dataset.duration)), ['0.2', '0.3', '0.75']);
  assert.ok(await page.$$eval('.signal__stop', stops => stops.every(stop => {
    const label = getComputedStyle(stop, '::after');
    return parseFloat(label.height) <= parseFloat(label.lineHeight) + 1;
  })));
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
  assert.equal(pause, 8.4);
  await page.click('[data-signal-play]');
  await page.waitForSelector('[data-signal][data-state="playing"]');
  await page.waitForFunction(() => document.querySelector('.signal__text.is-live'));
  assert.ok(await time() >= pause - .05, 'Resume went back to the beginning');
  await page.waitForSelector('.signal__text.is-live.is-agent', { timeout: 1800 });
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /^Agent:/);
  assert.ok(await stage.evaluate(el => Number(el.getAttribute('aria-valuenow'))) > pause);
});

test('the waveform reserves its full height before scripts start', async t => {
  const { page, origin } = await openSite(t);
  let block;
  await page.setRequestInterception(true);
  page.on('request', req => block && req.resourceType() === 'script' ? req.abort() : req.continue());
  const height = () => page.$eval('.signal__cap', el => el.offsetHeight);
  for (const width of [320, 390, 480]) {
    await page.setViewport({ width, height: 844 });
    block = true;
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.$$eval('.signal__intro a, .hero__email [data-copy]', controls =>
      controls.length === 2 && controls.every(el => getComputedStyle(el).visibility === 'hidden')));
    const initial = await height();
    block = false;
    await page.reload();
    await page.waitForSelector('.signal__wave');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await height(), initial, width + 'px');
  }
});

test('the hiring conversation links to Jack’s product work in About', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin);
  await page.waitForSelector('[data-signal-play]', { visible: true });
  assert.deepEqual(await page.$$eval('#conversation button', buttons => buttons.map(b => b.textContent.trim())), ['Play']);
  assert.equal(await page.$eval('.signal__cta', link => getComputedStyle(link).visibility), 'hidden');
  assert.equal(await page.$eval('.signal__cta', link => link.href), await page.$eval('.ft__list a', link => link.href));
  assert.equal(await page.$eval('#conversation a', a => a.innerText), 'What I build');
  await page.focus('[data-signal-stage]');
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => document.activeElement.matches('#conversation a')));
  await page.keyboard.press('Enter');
  await page.waitForSelector('#about:target');
});

test('the hiring waveform pauses, resumes and ends with a booking link', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin);
  const button = await page.waitForSelector('[data-signal-play]', { visible: true });
  await button.click();
  assert.equal(await button.evaluate(el => el.textContent), 'Pause');
  await page.waitForFunction(() => document.querySelector('[data-signal-stage]').ariaValueNow > 0);
  await button.click();
  assert.equal(await button.evaluate(el => el.textContent), 'Resume');
  assert.ok(await page.$('.signal__text.is-current'));
  await button.click();
  // Advance the playback clock to the end of the conversation.
  await page.evaluate(() => {
    const now = performance.now.bind(performance);
    performance.now = () => now() + 12000;
  });
  await page.waitForSelector('[data-signal][data-state="ended"]');
  assert.equal(await button.evaluate(el => el.textContent), 'Replay');
  const link = await page.waitForSelector('.signal__cta', { visible: true });
  assert.match(await link.evaluate(el => el.textContent), /book 30 minutes/);
  assert.equal(await link.evaluate(el => el.href), await page.$eval('.ft__list a', el => el.href));
  await button.click();
  await page.waitForSelector('[data-signal][data-state="playing"] .signal__cta', { hidden: true });
  assert.match(await page.$eval('.signal__text.is-current', el => el.textContent), /Hiring manager/);
});

test('selecting a pause label seeks to that decision on a phone and desktop', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  for (const width of [320, 390, 1280]) {
    const touch = width < 600;
    await page.setViewport({ width, height: 844, isMobile: touch, hasTouch: touch });
    await page.goto(origin);
    await page.waitForSelector('.signal__stop');
    await page.evaluate(() => document.fonts.ready);
    const labels = await page.$$eval('.signal__stop', stops => stops.map(stop => {
      const label = getComputedStyle(stop, '::after');
      const rect = stop.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2 + parseFloat(label.width) / 2 - 2,
        y: rect.top + parseFloat(label.top) + parseFloat(label.height) / 2,
      };
    }));
    const expected = ['0.2 s gap', '0.3 s gap', '0.75 s pause'];
    assert.equal(labels.length, expected.length);
    for (const [i, { x, y }] of labels.entries()) {
      if (touch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      assert.equal(await page.$eval('[data-signal]', el => el.dataset.state), 'paused');
      const caption = await page.$eval('.signal__text.is-current', el => el.textContent);
      assert.ok(caption.startsWith(expected[i]), width + 'px, expected ' + expected[i] + ', got ' + caption);
    }
  }
});

test('the waveform stops when motion preferences change, then allows manual playback', async t => {
  const { page, origin } = await openSite(t);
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
  const { page, origin } = await openSite(t);
  await page.goto(origin + '/writing/');
  for (const query of ['Copilot', 'Teams', 'AI', 'showreel']) {
    await page.click('[data-cmdk-open]');
    await page.keyboard.type(query);
    const first = await page.$eval('dialog', dialog => dialog.querySelector('[aria-selected="true"]')?.textContent);
    assert.match(first || '', query === 'showreel' ? /Showreel/ : /Teams AI/, query);
    await page.keyboard.press('Escape');
  }
});

test('search opens the colophon and conversation demo by topic', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin + '/writing/');
  for (const query of ['Akira', 'typography', 'Colophon', 'waveform', 'turn-taking']) {
    await page.keyboard.down('Control');
    await page.keyboard.press('k');
    await page.keyboard.up('Control');
    await page.keyboard.type(query);
    const demo = ['waveform', 'turn-taking'].includes(query);
    const first = await page.$eval('dialog', d => d.querySelector('[aria-selected="true"]')?.textContent);
    assert.match(first || '', demo ? /Conversation waveform/ : /Colophon/, query);
    if (query === 'Colophon' || query === 'waveform') {
      await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
      assert.equal(page.url(), origin + (demo ? '/#conversation' : '/colophon/'));
    } else await page.keyboard.press('Escape');
  }
});

test('confirming text composition keeps search open until a separate Enter', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  await page.click('[data-cmdk-open]');
  const client = await page.createCDPSession();
  await client.send('Input.imeSetComposition', { text: 'writing', selectionStart: 7, selectionEnd: 7 });
  await page.keyboard.press('Enter');
  assert.ok(await page.$('dialog[open]'));
  await client.send('Input.insertText', { text: 'writing' });
  await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
  assert.equal(page.url(), origin + '/writing/');
});

test('Copy selects the adjacent address when the clipboard is unavailable or denied', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument(() => {
    if (innerWidth < 600) Object.defineProperty(navigator, 'clipboard', { value: undefined });
    else navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError'); };
  });
  for (const width of [390, 1280]) {
    await page.setViewport({ width, height: 844 });
    await page.goto(origin);
    for (const row of ['.hero__email', '.ft__email-row']) {
      await page.click(row + ' [data-copy]');
      assert.ok(await page.$eval(row + ' a', link => {
        const selection = getSelection();
        return link.contains(selection.anchorNode) && selection.toString() === link.textContent;
      }));
    }
  }
});

test('search offers a selectable email when clipboard access is denied', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError'); };
  });
  await page.click('[data-cmdk-open]');
  await page.keyboard.type('copy email');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const field = document.querySelector('dialog[open] input');
    const email = document.querySelector('[data-copy]').dataset.copy;
    return field && field.value.slice(field.selectionStart, field.selectionEnd) === email;
  }, { timeout: 2000 });
});

test('search from an open mobile menu leaves the destination interactive', async t => {
  const { page, origin } = await openSite(t);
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
  const { page, origin } = await openSite(t);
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
  await page.waitForFunction(() => document.querySelector('dialog[open] [aria-live]')?.textContent === 'No results for “zzqqxx”. Try a project name or topic.');
  assert.match(await spoken(), /No results for “zzqqxx”/);
  assert.deepEqual(await selected(), { ids: [], descendant: null });
  await page.keyboard.press('Escape');

  // The shortcut is visible at desktop width, so it must be part of the name.
  await page.setViewport({ width: 1024, height: 768 });
  const searchTree = await page.accessibility.snapshot({ interestingOnly: false });
  assert.match(JSON.stringify(searchTree), /"name":"Search the site (⌘K|Ctrl K)"/);

  // A category hash filters before projects.js loads, then future hash changes
  // update the same filter instead of leaving the address bar out of sync.
  const cold = await page.browserContext().newPage();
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
  await cold.setViewport({ width: 1280, height: 800 });
  assert.ok(await cold.$$eval('.filters, .viewer', elements => elements.every(el => !el.checkVisibility({ visibilityProperty: true }))));
  await cold.goto(origin);
  assert.ok(await cold.$eval('#signal-hint', el => !el.checkVisibility({ visibilityProperty: true })));
  assert.equal(await cold.$('#about [data-copy], #about a[href^="mailto:"]'), null);
  for (const selector of ['.hero__email a', '.ft__email']) {
    assert.ok(await cold.$eval(selector, el => el.protocol === 'mailto:' && el.getClientRects().length > 0));
  }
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

  await page.goBack();
  await page.waitForFunction(() => document.querySelector('[data-filter="personal"]')?.getAttribute('aria-pressed') === 'true');
  assert.equal(await page.evaluate(() => location.hash), '#personal');

  // With JavaScript disabled, the checkbox still opens the menu and the
  // footer exposes the main destinations.
  const nojs = await page.browserContext().newPage();
  await nojs.setJavaScriptEnabled(false);
  await nojs.setViewport({ width: 390, height: 844 });
  await nojs.goto(`${origin}/projects/`, { waitUntil: 'load' });
  await nojs.click('.hd__burger');
  await nojs.$eval('.mnav', menu => Promise.all(menu.getAnimations().map(animation => animation.finished)));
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
  assert.deepEqual(footerLinks, ['/#about', '/projects/', '/#experience', '/writing/']);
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

  const actions = await page.$$eval('.hero__links a, .hero__email a', links => links.map(link => link.href));
  assert.deepEqual(actions, await page.$$eval('.ft a', links => {
    const resume = links.find(link => link.pathname.endsWith('.pdf'));
    const linkedin = links.find(link => link.hostname.endsWith('linkedin.com'));
    const email = links.find(link => link.protocol === 'mailto:');
    return [email.href, resume.href, linkedin.href];
  }));
  assert.equal(await page.$eval('#about a[aria-label="LinkedIn"]', link => link.href), actions[2]);
  assert.ok(await page.$$eval('.hero__links a, .hero__email a, .hero__email button', links => links.every(link =>
    link.offsetWidth >= 44 && link.offsetHeight >= 44 && link.getBoundingClientRect().bottom <= innerHeight)));
  const email = await page.$eval('.hero__email a', link => link.textContent);
  assert.equal(actions[0], 'mailto:' + email);
  await page.evaluate(() => { navigator.clipboard.writeText = async text => { window.copied = text; }; });
  await page.click('.hero__email button');
  assert.equal(await page.evaluate(() => window.copied), email);
  assert.ok(await page.$('.hero__email .copy.is-done'));
  await page.waitForFunction(() => document.querySelector('body > [aria-live]').textContent === 'Email address copied');
  assert.ok(await page.$eval('.signal__btn', button => button.offsetHeight >= 44));
  const stage = await page.waitForSelector('[data-signal-stage][role="slider"]');
  await stage.focus();
  const captionHeight = () => page.$eval('.signal__cap', el => el.offsetHeight);
  const initialHeight = await captionHeight();
  const value = () => stage.evaluate(el => Number(el.getAttribute('aria-valuenow')));
  assert.equal(await page.$eval('.signal__cta', link => getComputedStyle(link).visibility), 'hidden');
  assert.equal(await page.$eval('.signal__cta', link => link.href), await page.$eval('.ft__list a', link => link.href));
  assert.equal(await page.$eval('#conversation a', el => el.hash), '#about');
  assert.match(await page.$eval('.ft__list a', link => link.href), /^https:\/\/calendly\.com\//);
  await page.keyboard.press('End');
  assert.equal(await value(), await stage.evaluate(el => Number(el.getAttribute('aria-valuemax'))));
  assert.equal(await captionHeight(), initialHeight);
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => document.activeElement.matches('.signal__cta') &&
    !document.activeElement.closest('[aria-hidden="true"]')));
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => document.activeElement.matches('[data-signal-play]')));
  await page.keyboard.down('Shift');
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => document.activeElement.matches('.signal__cta')));
  await page.keyboard.press('Tab');
  await page.keyboard.up('Shift');
  assert.ok(await stage.evaluate(el => document.activeElement === el));
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /^Agent:/);
  assert.match(await page.$eval('.signal__text.is-current', el => el.textContent), /Actually, it made national news[.] The New York Times, NBC’s TODAY, and a few others[.] Want me to book 30 minutes[?]/);
  await page.keyboard.press('ArrowLeft');
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /0.75 s pause/);
  await page.keyboard.press('Home');
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /^Hiring manager: Who’s built a product from scratch[?]$/);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await value(), 0);
  await page.keyboard.press('ArrowUp');
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /0.2 s gap/);
  await page.keyboard.press('ArrowRight');
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /^Eng lead: Jack Yang.*Copilot for Teams.*launched FakeHaul solo[.]$/);
  await page.keyboard.press('ArrowRight');
  assert.match(await stage.evaluate(el => el.getAttribute('aria-valuetext')), /0.3 s gap/);
  await page.keyboard.press('ArrowRight');
  assert.equal(await stage.evaluate(el => el.getAttribute('aria-valuetext')), 'Hiring manager: Did anyone notice?');
});

test('reduced motion keeps demo clips on their posters until Play', { timeout: 15000 }, async t => {
  const { page, origin } = await openSite(t);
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

test('the publication label stays clickable after hover', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(origin);
  await page.evaluate(() => document.fonts.ready);
  await page.hover('.pub__kind');
  assert.ok(await page.$eval('.pub__kind', async label => {
    const card = label.closest('.pub');
    await Promise.all(card.getAnimations({ subtree: true }).map(animation => animation.finished));
    const { x, y, width, height } = label.getBoundingClientRect();
    return document.elementFromPoint(x + width / 2, y + height / 2).closest('a') === card.querySelector('a');
  }));
});

test('About goes to the section and the wordmark returns to the top', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  for (const width of [1280, 390]) {
    await page.setViewport({ width, height: 800 });
    await page.goto(origin + '/#experience');
    await page.waitForSelector('.signal__wave');
    if (width === 390) await page.click('.hd__burger');
    await page.click((width === 390 ? '.mnav__nav' : '.hd__nav') + ' a[data-section="about"]');
    assert.equal(new URL(page.url()).hash, '#about');
    assert.ok(await page.$eval('#about-title', el => {
      const rect = el.getBoundingClientRect();
      return rect.top >= document.querySelector('.hd').getBoundingClientRect().bottom && rect.bottom <= innerHeight;
    }));
    await page.click('.hd__mark');
    assert.equal(new URL(page.url()).hash, '');
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert.equal(await page.$('.hd__nav [aria-current]'), null);
  }
});

test('showreel links lead directly to each featured project', async t => {
  const { page, origin } = await openSite(t);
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
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(origin + '/projects/fakehaul/');
  await page.waitForSelector('[data-toc-list] a');
  const toggle = '[data-toc] button';
  const links = '[data-toc-list] a';
  assert.equal(await page.$eval(links, link => link.getClientRects().length), 0);
  await page.click(toggle);
  const destination = await page.$eval(links, link => link.hash);
  await page.keyboard.press('Tab');
  assert.ok(await page.$eval('[data-toc-list]', list => list.scrollWidth === list.clientWidth));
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

  await page.setViewport({ width: 1280, height: 800 });
  assert.equal(await page.$eval(toggle, button => button.getClientRects().length), 0);
  // Resizing reflows the article. Use the desktop list to reach a new heading.
  const second = '[data-toc-list] li:nth-child(2) a';
  await page.click(second);
  await page.waitForSelector(second + '[aria-current="location"]', { visible: true });
  assert.equal(await page.$eval(second, link => link.hash), new URL(page.url()).hash);
});

test('Back returns to the same featured project at its original scroll position', async t => {
  const { page, origin } = await openSite(t);
  for (const [width, height] of [[1169, 820], [390, 844]]) {
    await page.setViewport({ width, height });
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
    await page.waitForSelector('.signal__wave');
    await page.waitForSelector('.hd__nav [data-section="work"][aria-current]');
    await page.evaluate(() => document.fonts.ready);
    assert.ok(Math.abs(await top() - before) <= 1);
  }
});

test('phones get the contents bar at first paint, 40px targets, and an intro in landscape', async t => {
  const { page, origin } = await openSite(t);
  const phone = { width: 390, height: 844, isMobile: true, hasTouch: true };
  await page.setViewport(phone);

  // Without the scripts these still hold their place, so they can't move the page later.
  const cold = await page.browserContext().newPage();
  await cold.setViewport(phone);
  await cold.setRequestInterception(true);
  cold.on('request', request => request.resourceType() === 'script' ? request.abort() : request.continue());
  await cold.goto(origin + '/projects/holos/', { waitUntil: 'domcontentloaded' });
  for (const reserved of ['.toc__toggle', '.copy']) {
    assert.ok(await cold.$eval(reserved, el => el.offsetHeight) > 0, reserved);
    assert.equal(await cold.$eval(reserved, el => getComputedStyle(el).visibility), 'hidden');
  }

  // A tap 19px above or below the middle of a small control still lands on it.
  const missed = () => page.evaluate(() => {
    const controls = '.hd__mark, .hero__foot .qlink, .cs__back, .cs__links a, .loop__btn, .hero__email a, .copy, .ft__email, .ft__list a, .ft__site a, .ft__top';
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
  assert.ok(await page.$eval('.hero__foot', el => el.getBoundingClientRect().bottom) <= 390);
});

test('the career timeline draws up to today with the scroll, and is whole without motion', async t => {
  const { page, origin } = await openSite(t);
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
    await page.evaluate(() => document.fonts.ready);
    const years = await page.$$eval('.tl__tick span', labels => labels.map(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    }));
    assert.ok(years.length && years.every(lines => lines === 1), 'Each year fits on one line');
    assert.equal(await page.$eval('.tl__now', el => getComputedStyle(el, '::after').animationName), 'none');
    const drawing = await at(.7);
    assert.ok(drawing.hidden > .1 && drawing.gap < 1, JSON.stringify(drawing));
    assert.equal((await at(.4)).hidden, 0);
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    assert.equal((await at(.7)).hidden, 0);
  }
});

test('headings, menu, local time and current year fit after resizing', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const fits = async selector => {
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.$$eval(selector, elements =>
      elements.map(el => el.scrollWidth - el.clientWidth));
    assert.ok(overflow.length && Math.max(...overflow) <= 1, selector + ' overflow: ' + overflow);
  };
  await page.setViewport({ width: 320, height: 480 });
  await page.goto(origin);
  const menuX = () => page.$eval('.hd__burger', button => button.getBoundingClientRect().left);
  const closedX = await menuX();
  await page.click('.hd__burger');
  assert.equal(await menuX(), closedX);
  await page.keyboard.press('Escape');
  await page.addStyleTag({ content: 'html, .mnav { scrollbar-gutter: stable; }' });
  await fits('.hero__line');
  await page.click('.hd__burger');
  await fits('.mnav__nav a');
  await page.goto(origin + '/projects/');
  await fits('.phead__title, .phead__row');
  await page.setViewport({ width: 1024, height: 768 });
  await page.goto(origin);
  await page.waitForFunction(() => document.querySelector('[data-local-time]').textContent);
  await fits('.about__location');
  await page.waitForSelector('.signal__wave');
  await page.setViewport({ width: 390, height: 844 });
  await page.waitForFunction(() => {
    const today = document.querySelector('.tl__now-label').getBoundingClientRect();
    return today.left > 0 && today.right <= innerWidth;
  }, { timeout: 1500 });
  await page.$eval('[data-tl-scroll]', el => { el.scrollLeft = 80; });
  await page.setViewport({ width: 360, height: 740 });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await page.$eval('[data-tl-scroll]', el => el.scrollLeft), 80);
});

test('failed writing thumbnails leave the rows in place', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 1440, height: 900 });
  await page.setRequestInterception(true);
  let gate;
  page.on('request', req => req.url().startsWith(origin + '/') ? req.continue() : gate.promise.then(() => req.abort()));
  for (const path of ['/', '/writing/']) {
    gate = Promise.withResolvers();
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      document.querySelectorAll('.post__thumb img').forEach(img => { img.loading = 'eager'; });
    });
    const heights = () => page.$$eval('.post', rows => rows.map(row => row.offsetHeight));
    const before = await heights();
    assert.ok(await page.$('.post__thumb img'));
    gate.resolve();
    await page.waitForFunction(() => [...document.querySelectorAll('.post__thumb img')].every(img => img.complete));
    assert.deepEqual(await heights(), before, path);
  }
});

async function openVideoPosters(t) {
  const { page, origin } = await openSite(t);
  await page.setRequestInterception(true);
  page.on('request', req => req.url().startsWith(origin + '/') ? req.continue() : req.abort());
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setViewport({ width: 320, height: 640 });
  await page.goto(origin + '/projects/project-virtualso/');
  return { page, origin };
}

test('starting another demo restores the old poster and leaves a direct video link', async t => {
  const { page } = await openVideoPosters(t);
  const posters = await page.$$('.video__poster');
  assert.equal(posters.length, 2);
  const links = [];
  for (const poster of posters) {
    const url = await poster.evaluate(a => a.href);
    await poster.focus();
    await page.keyboard.press('Enter');
    const players = await page.$$eval('.video iframe', frames => frames.map(f => f.src));
    assert.equal(players.length, 1);
    assert.equal(new URL(players[0]).pathname, '/embed/' + new URL(url).searchParams.get('v'));
    links.push(await page.$$eval('.video__frame + figcaption a', anchors => anchors[0]?.href));
  }
  assert.equal(await posters[0].evaluate(a => a.isConnected), true);
  assert.deepEqual(links, await Promise.all(posters.map(poster => poster.evaluate(a => a.href))));
});

test('video posters fit on phones and the TODAY clip opens at its timestamp', async t => {
  const { page, origin } = await openVideoPosters(t);
  await page.evaluate(() => document.fonts.ready);
  await page.$eval('.video__poster img', img => img.scrollIntoView());
  await page.waitForFunction(() => document.querySelector('.video__poster img').complete);
  assert.equal(await page.$eval('.video__poster img', img => getComputedStyle(img).visibility), 'hidden');
  const labelsFit = () => page.$$eval('.video__poster', posters => posters.length > 0 && posters.every(a =>
    a.querySelector('.video__play').getBoundingClientRect().bottom < a.querySelector('.video__meta').getBoundingClientRect().top));
  assert.ok(await labelsFit());

  const session = await page.createCDPSession();
  await session.send('Page.setFontSizes', { fontSizes: { standard: 24 } });
  await page.goto(origin + '/projects/fakehaul/');
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await labelsFit());
  const today = await page.$eval('.video__poster', a => [a.href, a.target, a.hasAttribute('data-video-id')]);
  assert.deepEqual(today, ['https://www.youtube.com/watch?v=BnSd8iSkFLQ&t=62', '_blank', false]);
});

test('reverse tabbing keeps mobile menu links below the header', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 844, height: 390 });
  await page.goto(origin);
  await page.click('.hd__burger');
  const links = await page.$$('.mnav a');
  await links.pop().focus();
  await page.keyboard.down('Shift');
  for (const link of links.reverse()) {
    await page.keyboard.press('Tab');
    assert.ok(await link.evaluate(el => el === document.activeElement &&
      el.getBoundingClientRect().top >= document.querySelector('.hd').getBoundingClientRect().bottom));
  }
});

test('landscape search leaves room for the selected result and only shows available shortcuts', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 844, height: 200 });
  await page.goto(origin);
  await page.click('[data-cmdk-open]');
  await page.keyboard.type('writing');
  assert.ok(await page.$eval('.cmdk__list', list => {
    const row = list.querySelector('[aria-selected=true]').getBoundingClientRect();
    return row.top >= list.getBoundingClientRect().top && row.bottom <= list.getBoundingClientRect().bottom;
  }));
  await page.setViewport({ width: 844, height: 390 });
  await page.keyboard.type('zzzz');
  assert.equal(await page.$eval('.cmdk__foot', el => el.innerText.trim()), 'Esc Close');
});

test('reopening search shows the selected result', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  const open = () => page.click('[data-cmdk-open]');
  await open();
  await page.evaluate(() => document.fonts.ready);
  await page.keyboard.press('End');
  await page.waitForFunction(() => document.querySelector('.cmdk__list').scrollTop > 0);
  await page.keyboard.press('Escape');
  await open();
  assert.ok(await page.$eval('.cmdk__list', list => {
    const selected = list.querySelector('[aria-selected="true"]').getBoundingClientRect();
    return selected.top >= list.getBoundingClientRect().top && selected.bottom <= list.getBoundingClientRect().bottom;
  }));
});

test('search keeps the email address and pasted queries readable on phones', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  await page.click('[data-cmdk-open]');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [390, 320]) {
    await page.setViewport({ width, height: 844 });
    assert.ok(await page.$eval('.cmdk__meta', email =>
      email.clientHeight <= parseFloat(getComputedStyle(email).lineHeight) + 1 &&
      email.scrollWidth <= email.clientWidth), width + 'px');
  }
  await page.keyboard.sendCharacter('x'.repeat(120));
  assert.equal(await page.$eval('.cmdk__input', input => input.getAttribute('aria-expanded')), 'false');
  assert.ok(await page.$eval('.cmdk__list', list => list.hidden));
  assert.ok(await page.$eval('.cmdk__empty', message => message.clientWidth > 0 && message.scrollWidth === message.clientWidth));
  await page.$eval('.cmdk__input', input => input.select());
  await page.keyboard.press('Backspace');
  assert.equal(await page.$eval('.cmdk__input', input => input.getAttribute('aria-expanded')), 'true');
  assert.ok(await page.$eval('.cmdk__list', list => !list.hidden && list.querySelector('[aria-selected="true"]') !== null));
});

test('the hero groups contacts below the role and keeps Play in view', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  for (const [width, height] of [[320, 720], [390, 844], [1280, 720], [1440, 900]]) {
    await page.setViewport({ width, height });
    await page.goto(origin);
    await page.waitForSelector('.signal__btn', { visible: true });
    await page.evaluate(() => document.fonts.ready);
    const layout = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const role = box('.hero__identity p');
      const email = box('.hero__email');
      const resume = box('.hero__links a:first-child');
      const linkedin = box('.hero__links a:last-child');
      return {
        below: role.top > box('.hero__title').bottom && email.top >= role.bottom && email.left === role.left,
        paired: resume.top === linkedin.top && resume.right < linkedin.left,
        stacked: resume.top >= email.bottom && resume.left === email.left,
        inline: resume.top === email.top && email.right < resume.left,
        inView: linkedin.right <= innerWidth && linkedin.bottom <= innerHeight && email.bottom <= innerHeight,
        play: box('.signal__btn').bottom <= innerHeight,
      };
    });
    assert.deepEqual(layout, {
      below: true, paired: true, stacked: width < 600, inline: width >= 600, inView: true, play: true,
    }, `${width} × ${height}`);
  }
});

test('secondary text stays consistent and the phone headline grows with the reader’s font', async t => {
  const { page, origin } = await openSite(t);
  const session = await page.createCDPSession();
  let previous = 0;
  for (const size of [16, 32]) {
    await session.send('Page.setFontSizes', { fontSizes: { standard: size } });
    await page.goto(origin);
    await page.waitForSelector('.signal__stop');
    await page.evaluate(() => document.fonts.ready);
    const headline = await page.$eval('.hero__title', el => parseFloat(getComputedStyle(el).fontSize));
    assert.ok(headline > previous);
    previous = headline;
    const styles = await page.evaluate(() => ['.signal__stop', '.eyebrow', '.about__location', '.tl__lane-label'].map(selector => {
      const style = getComputedStyle(document.querySelector(selector), selector === '.signal__stop' ? '::after' : null);
      return [style.fontFamily.split(',')[0], style.fontSize];
    }));
    for (const style of styles) assert.deepEqual(style, ['Archivo', size * .9375 + 'px']);
  }
});

test('traffic bars share a baseline and counts fit at phone width', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 320, height: 568 });
  await page.goto(origin + '/projects/fakehaul/');
  await page.evaluate(() => document.fonts.ready);
  const bars = await page.$$eval('.visits dd', counts => counts.map(count => {
    const range = document.createRange();
    range.selectNodeContents(count);
    return { lines: range.getClientRects().length, bottom: count.getBoundingClientRect().bottom };
  }));
  assert.equal(bars.length, 6);
  assert.ok(bars.every(bar => bar.lines === 1 && bar.bottom === bars[0].bottom));
});

test('Amangiri sandstone and Donda black share the same Akira red', async t => {
  const { page, origin } = await openSite(t);
  const red = 'rgb(229, 41, 31)';
  for (const [theme, background] of [['light', 'rgb(219, 211, 199)'], ['dark', 'rgb(0, 0, 0)']]) {
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: theme },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ]);
    await page.goto(origin);
    await page.waitForSelector('.signal__wave path[stroke]');
    const icon = theme === 'light' ? '.hd__moon' : '.hd__sun';
    assert.equal(await page.$eval(icon, el => getComputedStyle(el).opacity), '1');
    assert.deepEqual(await page.evaluate(() => ({
      background: getComputedStyle(document.body).backgroundColor,
      headline: getComputedStyle(document.querySelector('.hero__title em')).color,
      agent: getComputedStyle(document.querySelector('.signal__wave path[stroke]')).stroke,
    })), { background, headline: red, agent: red }, theme);
  }
});

test('print uses dark text on white paper even with a dark theme', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await page.goto(origin);
  await page.emulateMediaType('print');
  for (const theme of ['system', 'dark']) {
    if (theme === 'dark') await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    assert.deepEqual(await page.evaluate(() => [
      getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).color,
    ]), ['rgb(255, 255, 255)', 'rgb(15, 14, 13)']);
  }
});

test('headlines and navigation fit with fallback fonts or double-sized text', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 320, height: 568 });
  const session = await page.createCDPSession();
  await page.setRequestInterception(true);
  const blockFonts = request => request.resourceType() === 'font' ? request.abort() : request.continue();
  page.on('request', blockFonts);
  for (const size of [16, 32]) {
    if (size === 32) {
      page.off('request', blockFonts);
      await page.setRequestInterception(false);
    }
    await session.send('Page.setFontSizes', { fontSizes: { standard: size } });
    for (const path of ['/', '/projects/', '/projects/mesh-avatars/']) {
      await page.goto(origin + path);
      await page.evaluate(() => document.fonts.ready);
      const clipped = await page.$$eval('.hd__tools, .hero__line, .sh__title, .phead__title, .filters, .about__location, .cs__title, .ft__email', elements =>
        elements.filter(el => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth + 1)
          .map(el => el.className));
      assert.deepEqual(clipped, [], path + ' at ' + size + 'px');
      if (path === '/') {
        const stage = await page.waitForSelector('[data-signal-stage][role="slider"]');
        await stage.scrollIntoView();
        const { x, y } = await stage.boundingBox();
        await page.mouse.click(x + 32, y + 5);
        assert.ok(await page.$eval('[data-signal-time]', el =>
          el.getBoundingClientRect().left >= el.closest('[role="slider"]').getBoundingClientRect().left - 1));
      }
    }
  }
});

test('the waveform magnifies locally and respects reduced motion', async t => {
  const { page, origin } = await openSite(t);
  await page.setViewport({ width: 1280, height: 800 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.goto(origin);
  const stage = await page.waitForSelector('[data-signal-stage][role="slider"]');
  const { x, y, width } = await stage.boundingBox();
  const lens = await page.$('.signal__lens');
  for (const fraction of [.1, .8]) {
    await page.mouse.move(x + width * fraction, y + 12);
    const center = await lens.evaluate(el => parseFloat(el.style.getPropertyValue('--x')));
    assert.ok(Math.abs(center - width * fraction) < 1);
  }
  assert.ok(await lens.evaluate(el => el.getBBox().width > 0 && getComputedStyle(el).maskImage !== 'none'));
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  assert.equal(await lens.evaluate(el => getComputedStyle(el).display), 'none');
});

test('the footer colophon shows the palette and links back to the waveform', async t => {
  const { page, origin } = await openSite(t);
  await page.goto(origin);
  await page.focus('.ft__colophon');
  await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
  assert.equal(await page.evaluate(() => location.href), origin + '/colophon/');
  assert.deepEqual(await page.$$eval('.palette dt', names => names.map(name =>
    [name.textContent, getComputedStyle(name, '::before').backgroundColor])), [
    ['Amangiri', 'rgb(219, 211, 199)'], ['Donda', 'rgb(0, 0, 0)'], ['Akira', 'rgb(229, 41, 31)'],
  ]);
  const references = links => links.map(link => [link.textContent, link.href]);
  assert.deepEqual(await page.$$eval('.palette + p a', references), await page.$$eval('.palette dt a', references));
  // The page transition temporarily covers the swatches during hit testing.
  await page.evaluate(() => document.activeViewTransition?.finished);
  for (const width of [390, 1280]) {
    await page.setViewport({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const destinations = await page.$$eval('.palette dt', swatches => swatches.map(dt => {
      const { left, top } = dt.getBoundingClientRect();
      const link = document.elementFromPoint(left + 12, top + 12)?.closest('a');
      return link && link === dt.querySelector('a') ? link.href : null;
    }));
    assert.deepEqual(destinations, [
      'https://www.aman.com/resorts/amangiri',
      'https://en.wikipedia.org/wiki/Donda',
      'https://www.imdb.com/title/tt0094625/',
    ]);
  }
  await page.focus('main a[href="/#conversation"]');
  await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
  await page.waitForSelector('#conversation:target .signal__wave', { visible: true });
});

test('the 404 pulse responds to focus, stays still with reduced motion and keeps a way home', async t => {
  const { page, origin } = await openSite(t);
  for (const motion of ['no-preference', 'reduce']) {
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }]);
    await page.goto(origin + '/404.html');
    const result = await page.evaluate(() => {
      const pulse = document.querySelector('.lost__pulse');
      const home = document.querySelector('[data-lost-said] a');
      const initial = pulse.getAnimations().length;
      home.focus();
      return [home.pathname, initial, pulse.getAnimations().length];
    });
    assert.deepEqual(result, ['/', 0, motion === 'reduce' ? 0 : 1]);
  }
});

test('hero links, writing rows and résumé columns stay aligned', async t => {
  const { page, origin } = await openSite(t);
  // A zero-height inline block sits on the baseline of the text it precedes.
  const baseline = selector => page.$eval(selector, el => {
    const probe = document.createElement('span');
    probe.style.display = 'inline-block';
    el.prepend(probe);
    const y = probe.getBoundingClientRect().bottom + scrollY;
    probe.remove();
    return y;
  });
  const level = async (a, b, width) => {
    const gap = Math.abs(await baseline(a) - await baseline(b));
    assert.ok(gap < .5, `${width}px: ${a} and ${b} are ${gap}px apart`);
  };
  for (const width of [900, 1024, 1440]) {
    await page.setViewport({ width, height: 900 });
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    await level('.post__meta time', '.post__title', width);
    if (width >= 1024) await level('#education .entry__when time', '.cert__name', width);
  }
  const link = await page.$eval('.hero__links .qlink', el => {
    const range = document.createRange();
    range.selectNodeContents(el.firstChild);
    const text = range.getBoundingClientRect(), box = el.getBoundingClientRect();
    const offset = Number(getComputedStyle(el).backgroundPositionY.match(/50% \+ ([\d.]+)px/)[1]);
    return (box.height - 1) / 2 + offset - (text.bottom - box.top);
  });
  assert.ok(link >= 0 && link < 4, `the hover underline is ${link}px below the text`);

  await page.goto(origin + '/writing/');
  await page.evaluate(() => document.fonts.ready);
  const gaps = await page.$$eval('.post__link', rows => rows.map(row =>
    row.querySelector('.post__main').getBoundingClientRect().top - row.querySelector('.post__meta').getBoundingClientRect().bottom));
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < .5, `date to title gaps vary: ${gaps}`);
});

test('keyboard focus answers with the same response as hover', async t => {
  const { page, origin } = await openSite(t);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setViewport({ width: 1280, height: 900 });
  const respond = async (target, part) => {
    const read = () => page.$eval(part, el => {
      const { color, backgroundColor, backgroundSize, textDecorationLine, textDecorationColor, transform } = getComputedStyle(el);
      return { color, backgroundColor, backgroundSize, textDecorationLine, textDecorationColor, transform };
    });
    const settle = () => page.evaluate(() => Promise.all(document.getAnimations()
      .filter(a => a instanceof CSSTransition).map(a => a.finished.catch(() => {}))));
    await page.$eval(target, el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.mouse.move(0, 0);
    await settle();
    const rest = await read();
    await page.hover(target);
    await settle();
    const hover = await read();
    await page.mouse.move(0, 0);
    await page.$eval(target, el => el.focus({ focusVisible: true, preventScroll: true }));
    await settle();
    const focus = await read();
    await page.evaluate(() => document.activeElement.blur());
    assert.notDeepEqual(hover, rest, `${part} answers hover`);
    assert.deepEqual(focus, hover, `${part} answers focus like hover`);
  };
  for (const [path, targets] of [
    ['/', [
      ['.hero__email a'],
      ['.hero__links .qlink'],
      ['.hero__links .qlink', '.hero__links .qlink .i'],
      ['.cover__links a', '.cover__links a .i'],
      ['.work .card', '.work .card__title span'],
      ['.entry__org a'],
      ['.cert', '.cert__name'],
      ['.post__link', '.post__title'],
      ['.ft__email'],
    ]],
    ['/projects/', [['.prow:nth-child(3) .prow__link'], ['.prow:nth-child(3) .prow__link', '.prow:nth-child(5) .prow__title']]],
    ['/projects/fakehaul/', [['.press-quote-card'], ['.next__link', '.next__title']]],
  ]) {
    await page.goto(origin + path);
    await page.evaluate(() => document.fonts.ready);
    for (const [target, part = target] of targets) await respond(target, part);
  }
});
