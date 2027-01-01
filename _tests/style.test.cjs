const { test } = require('node:test');
const assert = require('node:assert/strict');
const openSite = require('./browser.cjs');

// The style book (_sass/STYLE.md), as numbers. Change both together.
const PAGES = ['/', '/projects/', '/writing/', '/colophon/', '/no-such-page', '/NOTICE/', '/LICENSE/',
  ...['fakehaul', 'holos', 'mesh-avatars', 'project-virtualso', 'robot-control', 'vision-disorder'].map(p => `/projects/${p}/`)];
const WIDTHS = [320, 390, 820, 1100, 1440, 1920];
const SPACE = [2, 4, 6, 8, 11, 13, 17, 22, 28, 35, 45, 57, 72, 92, 117, 148];
const RULES = {
  font: [15, 17, 22, 28, 35, 45, 57, 72, 92, 117],
  leading: [.9, 1.08, 1.47, 1.65],
  weight: ['400', '500', '600', '800'],
  tracking: [-.02, -.012, 0],
  space: SPACE,
  radius: ['2px', '50%', '999px'],
  opacity: [0, .45, .75, 1],
  duration: [0, .16, .25],
  icon: [16, 18, 28],
  color: ['--ink', '--ink-2', '--muted', '--bg', '--signal', '--signal-text', '--on-signal', '--on-media'],
};

// Runs in the page. Returns one line per kind of fault.
function audit(rules) {
  const faults = new Map();
  const name = el => {
    const own = el.closest('[class]');
    const label = own ? '.' + [...own.classList].filter(c => !/^(is-|i$)/.test(c)).join('.') : '';
    return own === el ? label : `${label} ${el.tagName.toLowerCase()}`;
  };
  const fail = (rule, value, el) => {
    const key = `${rule} ${value} on ${name(el)}`;
    faults.set(key, (faults.get(key) || 0) + 1);
  };
  const near = (list, value, by) => list.some(step => Math.abs(step - value) <= by);
  const probe = document.body.appendChild(document.createElement('i'));
  const colors = new Set(rules.color.map(token => (probe.style.color = `var(${token})`, getComputedStyle(probe).color)));
  probe.remove();
  // Set pieces sized to the window, artwork, and labels coloured to match footage.
  const poster = '.hero__title, .lost__title, .ft__word';
  const freeSpace = '.hero, .signal, .signal *, .hd__in, .tl__track, .eye-comparison *, .hd__burger *';
  const oneLine = '.qlink, button:not(.toc__toggle), .track a, kbd, .hd__mark, .eyebrow, .tl__bar, .tl__tick span, .ft__base a, .cover__links a, .year__label';
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') && el.tagName !== 'svg' || el.closest('.sr-only, .skip')) continue;
    if (!el.checkVisibility({ checkVisibilityCSS: true })) continue;
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const px = parseFloat(style.fontSize);
    if ([...el.childNodes].some(node => node.nodeType === 3 && node.data.trim())) {
      const inPoster = el.closest(poster);
      if (!inPoster && !near(rules.font, px, .7)) fail('font', px, el);
      const leading = parseFloat(style.lineHeight) / px;
      if (!inPoster && !near(rules.leading, leading, .006)) fail('leading', leading.toFixed(3), el);
      if (!rules.weight.includes(style.fontWeight)) fail('weight', style.fontWeight, el);
      if (!near(rules.tracking, (parseFloat(style.letterSpacing) || 0) / px, .001)) fail('tracking', style.letterSpacing, el);
      if (!colors.has(style.color) && !el.closest('.eye-comparison')) fail('color', style.color, el);
    }
    if (!near(rules.opacity, Number(style.opacity), .001) && !el.closest('.signal__stage')) fail('opacity', style.opacity, el);
    if (style.borderRadius !== '0px' && !rules.radius.includes(style.borderRadius)) fail('radius', style.borderRadius, el);
    for (const time of style.transitionDuration.split(', ')) {
      if (!near(rules.duration, parseFloat(time), .001) && !el.closest('.lost')) fail('duration', time, el);
    }
    // The menu and search are placed against the window.
    if (!el.closest(freeSpace) && !el.matches('.mnav, .cmdk')) {
      const sides = ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'marginTop', 'marginBottom'];
      if (/flex|grid/.test(style.display) && el.children.length > 1) sides.push('rowGap', 'columnGap');
      const gutter = parseFloat(getComputedStyle(document.querySelector('.ft .wrap')).paddingLeft);
      for (const side of sides) {
        const value = Math.abs(parseFloat(style[side]) || 0);
        if (value && !near(rules.space, value, .6) && Math.abs(value - gutter) > .1) fail(side, style[side], el);
      }
    }
    if (el.matches('svg.i') && !near(rules.icon, parseFloat(style.width), .1)) fail('icon', style.width, el);
    // An icon shares the centre of the first line beside it.
    if (el.matches('.qlink .i, .press-source .i, .pub__kind .i, .post__src .i, .signal__btn .i, .copy svg, .palette .i')) {
      const text = [...el.parentElement.childNodes].flatMap(node => node.nodeType === 3 ? [node] : [...node.childNodes].filter(n => n.nodeType === 3))
        .find(node => node.data.trim() && !node.parentElement.closest('.sr-only'));
      if (text) {
        const range = document.createRange();
        range.selectNodeContents(text);
        const line = range.getClientRects()[0];
        const off = Math.abs((line.top + line.bottom) / 2 - (box.top + box.bottom) / 2);
        if (off > 1) fail('icon centre', off.toFixed(1), el);
      }
    }
    if (el.matches(oneLine)) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 5);
      const top = Math.min(...rects.map(r => r.top + r.height / 2)), bottom = Math.max(...rects.map(r => r.top + r.height / 2));
      if (rects.length && bottom - top > px) fail('wrapped label', JSON.stringify(el.textContent.trim().slice(0, 30)), el);
    }
  }
  if (document.documentElement.scrollWidth > innerWidth) fail('sideways scroll', document.documentElement.scrollWidth - innerWidth, document.body);
  return [...faults].map(([key, count]) => `${key} ×${count}`);
}

// Scripts start after the first paint; then short fades finish.
async function settle(page) {
  await page.evaluate(async () => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    await Promise.all(document.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished.catch(() => {})));
  });
}

async function load(page, url, width, theme = 'light') {
  await page.setViewport({ width, height: 900 });
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: theme }]);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => setTimeout(done, 60))));
  await settle(page);
}

test('the style check catches planted faults', async t => {
  const { page, origin } = await openSite(t);
  await load(page, origin, 1440);
  await page.addStyleTag({ content: `
    .card__desc { font-size: 16px } .post__excerpt { line-height: 1.5 } .cert__pub { color: #555 }
    .hd__btn { border-radius: 3px } .pub__sum { margin-top: 9px } .cert { transition: color .3s }
    .sh__aux .i { translate: 0 2px } .sh__aux { width: 40px; white-space: normal } .live__dot { opacity: .5 }` });
  const found = (await page.evaluate(audit, RULES)).join('\n');
  for (const fault of ['font 16 on .card__desc', 'leading 1.5', 'color rgb(85, 85, 85)', 'radius 3px', 'marginTop 9px', 'duration 0.3s', 'icon centre', 'wrapped label', 'opacity 0.5']) {
    assert.ok(found.includes(fault), `missed: ${fault}`);
  }
});

for (const width of WIDTHS) {
  test(`every page stays on the scale at ${width}px`, { timeout: 60000 }, async t => {
    const { page, origin } = await openSite(t);
    const faults = {};
    for (const path of PAGES) {
      await load(page, origin + path, width, width === 390 || width === 1440 ? 'dark' : 'light');
      const found = await page.evaluate(audit, RULES);
      if (found.length) faults[path] = found;
    }
    assert.deepEqual(faults, {});
  });
}

const STATES = [
  ['the mobile menu', 390, '/projects/', async page => page.click('[data-menu-toggle]')],
  ['search', 1440, '/', async page => page.click('[data-cmdk-open]')],
  ['search on a phone', 390, '/', async page => page.click('[data-cmdk-open]')],
  ['search results', 1440, '/', async page => { await page.click('[data-cmdk-open]'); await page.type('.cmdk__input', 'holos'); }],
  ['no search results', 390, '/', async page => { await page.click('[data-cmdk-open]'); await page.type('.cmdk__input', 'zzzz'); }],
  ['the contents list', 820, '/projects/fakehaul/', async page => page.$eval('.toc__toggle', el => el.click())],
  ['a timeline tooltip', 1440, '/', async page => page.focus('.tl__bar.is-now')],
  ['the waveform at its end', 1440, '/', async page => { await page.focus('.signal__stage'); await page.keyboard.press('End'); }],
  ['a copied address', 1440, '/', async page => page.$$eval('.copy', all => all.forEach(el => el.classList.add('is-done')))],
  ['a failed video', 390, '/projects/fakehaul/', async page => page.$eval('.animation video', el => el.lastElementChild.dispatchEvent(new Event('error')))],
  ['a filtered list', 820, '/projects/#research', async () => {}],
];
test('open, empty and failed states stay on the scale', { timeout: 60000 }, async t => {
  const { page, origin } = await openSite(t);
  const faults = {};
  for (const [name, width, path, enter] of STATES) {
    await page.goto('about:blank');
    await load(page, origin + path, width, 'dark');
    await enter(page);
    await settle(page);
    const found = await page.evaluate(audit, RULES);
    if (found.length) faults[name] = found;
  }
  assert.deepEqual(faults, {});
});

for (const path of ['/', '/projects/', '/writing/', '/projects/fakehaul/', '/colophon/']) {
  test(`every control on ${path} answers a pointer`, { timeout: 60000 }, async t => {
    const { page, origin } = await openSite(t);
    const silent = [];
    await load(page, origin + path, 1440, 'light');
    const count = await page.evaluate(() => {
      window.look = el => [el, ...el.querySelectorAll('*'), el.closest('.pub, .viewer') || el].map(node =>
        [null, '::before', '::after'].map(pseudo => {
          const { color, backgroundColor, backgroundSize, textDecorationLine, textDecorationColor, transform, boxShadow, borderTopColor, opacity } = getComputedStyle(node, pseudo);
          return [color, backgroundColor, backgroundSize, textDecorationLine, textDecorationColor, transform, boxShadow, borderTopColor, opacity].join();
        }).join()).join();
      const seen = new Set();
      // The current page or filter has already answered. The wordmark's reply is movement, off here.
      document.querySelectorAll('a, button').forEach(el => {
        const kind = (el.parentElement.closest('[class]')?.classList[0] || '') + el.className;
        if (seen.has(kind) || el.matches('.skip, .hd__mark, [aria-current], [aria-pressed="true"]') || !el.checkVisibility({ checkVisibilityCSS: true })) return;
        seen.add(kind);
        el.dataset.probe = seen.size - 1;
      });
      return seen.size;
    });
    assert.ok(count > 5);
    for (let i = 0; i < count; i++) {
      const target = `[data-probe="${i}"]`;
      await page.mouse.move(2, 2);
      await page.$eval(target, el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await settle(page);
      const rest = await page.$eval(target, el => look(el));
      await page.hover(target);
      await settle(page);
      if (await page.$eval(target, el => look(el)) === rest) silent.push(await page.$eval(target, el => el.outerHTML.slice(0, 80)));
    }
    assert.deepEqual(silent, []);
  });
}

test('touch targets outside running text are at least 40px tall', async t => {
  const { page, origin } = await openSite(t);
  const session = await page.createCDPSession();
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  for (const path of PAGES) {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => setTimeout(done, 60))));
    // The timeline's bars are 28px: each also has a full row below it.
    const small = await page.$$eval('a, button', all => all
      .filter(el => el.checkVisibility({ checkVisibilityCSS: true }) && !el.closest('.skip, .mnav, .tl, .prose p, .prose li, .prose td, .about__body, .phead__desc, .signal__text, .sr-only'))
      .filter(el => Math.max(el.getBoundingClientRect().height, ...['::before', '::after'].map(pseudo => {
        const style = getComputedStyle(el, pseudo);
        return style.position === 'absolute' ? parseFloat(style.height) || 0 : 0;
      })) < 39.5)
      .map(el => el.textContent.trim().slice(0, 40)));
    assert.deepEqual(small, [], path);
  }
});

test('long titles, a hundred rows and empty lists hold the layout', { timeout: 60000 }, async t => {
  const { page, origin } = await openSite(t);
  for (const width of [320, 820, 1100, 1440]) {
    for (const path of ['/', '/projects/', '/writing/', '/projects/holos/']) {
      await load(page, origin + path, width);
      await page.evaluate(() => {
        const long = 'Interoperability-First Conversational Orchestration for Extraordinarily Long Titles Supercalifragilisticexpialidocious';
        document.querySelectorAll('.card__title span, .prow__title, .post__title, .entry__org a, .cert__name, .pub__title a, .pub__venue, .cs__title, .next__title, .entry__role, .post__meta time').forEach(el => { el.textContent = long; });
        for (const list of document.querySelectorAll('.posts, .plist, .entries, .certs')) {
          for (let i = list.children.length; i < 100; i++) list.append(list.firstElementChild.cloneNode(true));
        }
      });
      const full = await page.evaluate(audit, RULES);
      assert.deepEqual(full.filter(fault => /sideways|wrapped/.test(fault)), [], `${path} at ${width}px, full`);
      await page.evaluate(() => document.querySelectorAll('.posts, .plist, .entries, .certs, .pubs').forEach(list => list.replaceChildren()));
      assert.deepEqual((await page.evaluate(audit, RULES)).filter(fault => /sideways|wrapped/.test(fault)), [], `${path} at ${width}px, empty`);
    }
  }
});

test('dates, ranges and quotes share one format', async t => {
  const { page, origin } = await openSite(t);
  for (const path of PAGES.filter(p => p !== '/LICENSE/')) {
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    const odd = await page.evaluate(() => {
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), found = [];
      while (walk.nextNode()) {
        const { data, parentElement } = walk.currentNode;
        if (parentElement.closest('script, style, code')) continue;
        if (/\w'\w|"\w|\.\.\.| - |\d ?- ?\d{4}|– Present|\d[AP]M/.test(data)) found.push(data.trim().slice(0, 60));
      }
      return found;
    });
    assert.deepEqual(odd, [], path);
  }
});

test('large text, forced colours and print keep icons, state and content', async t => {
  const { page, origin } = await openSite(t);
  await load(page, origin + '/projects/', 1440);
  const icon = () => page.$eval('.hd__tools .i', el => el.getBoundingClientRect().width);
  const before = await icon();
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  assert.ok(Math.abs(await icon() / before - 2) < .05, 'icons grow with the text');

  const client = await page.createCDPSession();
  await client.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
  const unmarked = await page.$$eval('.hd [aria-current], [aria-pressed="true"]', all => all
    .filter(el => el.checkVisibility() && !getComputedStyle(el).textDecorationLine.includes('underline')).map(el => el.textContent.trim()));
  assert.deepEqual(unmarked, []);
  const recoloured = await page.evaluate(async () => {
    await Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {})));
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = 'LinkText';
    const color = getComputedStyle(probe).color;
    probe.remove();
    return [...document.querySelectorAll('.hd__nav a, .prow__title')].filter(el => el.checkVisibility() && getComputedStyle(el).color !== color).map(el => el.textContent.trim());
  });
  assert.deepEqual(recoloured, [], 'links keep the reader\'s link colour');
  await page.goto(origin + '/', { waitUntil: 'load' });
  await page.keyboard.press('Tab');
  assert.equal(await page.$eval('.tl__bar', el => { el.focus(); return getComputedStyle(el).outlineWidth; }), '2px', 'the focus ring wins');

  await client.send('Emulation.setEmulatedMedia', { media: 'print', features: [] });
  await page.goto(origin + '/projects/fakehaul/', { waitUntil: 'load' });
  assert.equal(await page.$$eval('.video__poster, .loop__btn', all => all.filter(el => el.checkVisibility()).length), 0);
});

test('headings of one level keep one gap above, whatever comes before', async t => {
  const { page, origin } = await openSite(t);
  const gaps = {};
  for (const path of PAGES.filter(p => /projects\/./.test(p))) {
    await load(page, origin + path, 1440);
    for (const [tag, gap] of await page.$$eval('.prose > :is(h2, h3):not(:first-child, h2 + h3)', all => all.map(el => [el.tagName, getComputedStyle(el).marginTop]))) (gaps[tag] ??= new Set()).add(gap);
  }
  for (const [tag, seen] of Object.entries(gaps)) assert.equal(seen.size, 1, `${tag}: ${[...seen]}`);
});
