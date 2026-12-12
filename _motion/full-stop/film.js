/* FULL STOP — a twenty-second showreel for jackyang.io.
 *
 * One red square carries the film from the live playhead to the Teams
 * conversation, an aperture onto Mesh, the joints of a tracked hand
 * and the full stop on "Real-time AI for real conversations."
 *
 * Everything is a pure function of time: window.__seek(t) draws frame t.
 * The 2D canvas composes; one WebGL pass adds lens distortion, light and a vignette.
 */
(() => {
'use strict';

/* ------------------------------------------------------------ canvas */
const q = new URLSearchParams(location.search);
const W = +(q.get('w') || 1920), H = +(q.get('h') || 1080);
const VW = 1920, VH = 1080, K = W / VW;
const DUR = 20;
if (q.has('render')) document.body.classList.add('render');

const cv = document.createElement('canvas');
cv.width = W; cv.height = H;
const c = cv.getContext('2d');
const out = document.getElementById('out');
out.width = W; out.height = H;
if (!q.has('render')) { out.style.width = '100vw'; out.style.height = 'calc(100vw * 9 / 16)'; }

/* ------------------------------------------------------------ tokens */
/* The site's night tokens. Red is the live signal; FakeHaul keeps its own orange. */
const BG = '#000000', INK = '#EDEAE4', INK2 = '#BAB6AF', SIG = '#E5291F', FH = '#F4622E';
/* One family, two postures: DISPLAY is Archivo at full width in capitals,
 * TEXT is Archivo at normal width for the small spaced labels. */
const DISPLAY = 'display', TEXT = 'text';
const CX = VW / 2, CY = VH / 2;

/* ------------------------------------------------------------- maths */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out3: (p) => 1 - Math.pow(1 - p, 3),
  in3: (p) => p * p * p,
  io3: (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outX: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inX: (p) => (p <= 0 ? 0 : Math.pow(2, 10 * p - 10)),
  ioX: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p < .5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2),
  back: (p, s = 1.7) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2),
  spring: (p, f = 4.5, d = 5) => (p <= 0 ? 0 : 1 - Math.exp(-d * p) * Math.cos(f * Math.PI * p)),
};
const decay = (t, at, k = 10) => (t < at ? 0 : Math.exp(-(t - at) * k));
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* ----------------------------------------------------------- footage */
let CLIPS = {};
const cache = new Map();
const need = new Set();
function frame(name, lt) {
  const m = CLIPS[name];
  if (!m) throw new Error('Missing clip: ' + name);
  const i = clamp(Math.floor(lt * 30), 0, m.n - 1) + 1;
  const key = `${name}/${String(i).padStart(4, '0')}`;
  const im = cache.get(key);
  if (im) return im;
  need.add(key);
  return null;
}
function load(key) {
  return new Promise((res, reject) => {
    const im = new Image();
    im.onload = () => { im.decode().catch(() => {}).then(() => { cache.set(key, im); res(); }); };
    im.onerror = () => reject(new Error('Missing frame: ' + key));
    im.src = `media/frames/${key}.jpg`;
  });
}
function trimCache() {
  if (cache.size < 72) return;
  const keys = [...cache.keys()];
  for (let i = 0; i < keys.length - 32; i++) cache.delete(keys[i]);
}

/* Cover-fit footage into a box, zoomed around a focal point. */
function footage(name, lt, x, y, w, h, o = {}) {
  const im = frame(name, lt);
  if (!im) return;
  const z = o.zoom || 1, fx = o.fx ?? .5, fy = o.fy ?? .5;
  const s = Math.max(w / im.width, h / im.height) * z;
  const dw = im.width * s, dh = im.height * s;
  const dx = x + (w - dw) * fx, dy = y + (h - dh) * fy;
  c.save();
  c.beginPath(); rr(x, y, w, h, o.r || 0); c.clip();
  if (o.filter) c.filter = o.filter;
  c.globalAlpha *= o.alpha ?? 1;
  c.drawImage(im, dx, dy, dw, dh);
  c.restore();
}
/* Where a rectangle of the source frame lands on screen, for a footage() call. */
function mapSrc(name, box, o, src) {
  const m = CLIPS[name];
  const z = o.zoom || 1, fx = o.fx ?? .5, fy = o.fy ?? .5;
  const s = Math.max(box.w / m.w, box.h / m.h) * z;
  const dx = box.x + (box.w - m.w * s) * fx, dy = box.y + (box.h - m.h * s) * fy;
  return { x: dx + src.x * s, y: dy + src.y * s, w: src.w * s, h: src.h * s };
}
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  if (r <= 0) { c.rect(x, y, w, h); return; }
  c.roundRect(x, y, w, h, r);
}

/* -------------------------------------------------------------- type */
function font(size, fam = DISPLAY, style = '', weight) {
  const disp = fam !== TEXT;
  c.font = `${weight ?? (disp ? 850 : 600)} ${size}px Archivo, Arial, sans-serif`;
  c.fontStretch = disp ? 'expanded' : 'normal'; // after c.font: setting the font resets it
}
const UP = (t) => String(t).toUpperCase();
function mono(text, x, y, o = {}) {
  c.save();
  font(o.size || 18, TEXT, '', o.weight || 600);
  c.letterSpacing = `${o.track ?? .08}em`;
  c.fillStyle = o.color || INK;
  c.globalAlpha *= o.alpha ?? 1;
  c.textAlign = o.align || 'left';
  c.textBaseline = 'alphabetic';
  c.fillText(UP(text), x, y);
  c.restore();
}
/* A line of display type rising out of its own mask. Parts: [{t, it, color}]. */
function rise(parts, x, y, size, p, o = {}) {
  if (p <= 0) return 0;
  const maxW = o.maxW ?? (VW - x - 110);
  const full = measure(parts, size);
  if (full > maxW) size *= maxW / full;
  const e = o.ease ? o.ease(p) : E.outX(p);
  c.save();
  c.beginPath(); c.rect(x - size, y - size * 1.05, VW * 2, size * 1.38); c.clip();
  let cx = x;
  const dy = (1 - e) * size * 1.15 + (o.exit ? -E.inX(o.exit) * size * 1.2 : 0);
  for (const pt of parts) {
    font(size, pt.fam || DISPLAY, '', pt.w);
    c.letterSpacing = pt.track || '-0.035em';
    c.fillStyle = pt.color || o.color || INK;
    c.globalAlpha = o.alpha ?? 1;
    c.fillText(UP(pt.t), cx, y + dy);
    cx += c.measureText(UP(pt.t)).width;
  }
  c.restore();
  return cx - x;
}
function measure(parts, size) {
  let w = 0;
  for (const pt of parts) { font(size, pt.fam || DISPLAY, '', pt.w); c.letterSpacing = pt.track || '-0.035em'; w += c.measureText(UP(pt.t)).width; }
  c.letterSpacing = '0px';
  return w;
}
/* Big word, letters popping in on a stagger with a spring. */
function pop(text, x, y, size, t, o = {}) {
  text = UP(text);
  c.save();
  font(size, o.fam || DISPLAY, '', o.w);
  c.letterSpacing = o.track || '-0.035em';
  const fitW = o.maxW ?? VW - 240;
  if (c.measureText(text).width > fitW) { size *= fitW / c.measureText(text).width; font(size, o.fam || DISPLAY, '', o.w); }
  c.textBaseline = 'alphabetic';
  const total = c.measureText(text).width;
  let cx = o.align === 'center' ? x - total / 2 : x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const w = c.measureText(ch).width;
    const p = seg(t, i * (o.stagger ?? .03), i * (o.stagger ?? .03) + (o.dur ?? .45));
    if (p > 0) {
      const s = E.spring(p, 3.2, 6.5);
      const ex = o.exit ? E.inX(o.exit) : 0;
      c.save();
      c.translate(cx + w / 2, y - (1 - s) * size * .5 - ex * size * .9);
      c.rotate((1 - s) * .25 * (i % 2 ? 1 : -1));
      c.globalAlpha = clamp(p * 4) * (1 - ex);
      c.fillStyle = o.color || INK;
      c.fillText(ch, -w / 2, 0);
      c.restore();
    }
    cx += w;
  }
  c.restore();
}

/* ------------------------------------------------------------ shapes */
function dot(x, y, r, color = SIG, glow = 0) {
  c.save();
  if (glow > 0) {
    const g = c.createRadialGradient(x, y, 0, x, y, r * 7);
    g.addColorStop(0, `rgba(229,41,31,${.42 * glow})`);
    g.addColorStop(1, 'rgba(229,41,31,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 7, 0, Math.PI * 2); c.fill();
  }
  r = Math.max(0, r);
  c.fillStyle = color; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
/* A square drawn round its perimeter from the top centre, clockwise, to p. */
function squareProgress(cx, cy, h, p, color = SIG, w = 4) {
  if (p <= 0) return;
  const pts = [[cx, cy - h], [cx + h, cy - h], [cx + h, cy + h], [cx - h, cy + h], [cx - h, cy - h], [cx, cy - h]];
  const lens = [h, 2 * h, 2 * h, 2 * h, h];
  let left = p * 8 * h;
  c.save(); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'square';
  c.beginPath(); c.moveTo(...pts[0]);
  for (let i = 0; i < 5 && left > 0; i++) {
    const k = Math.min(1, left / lens[i]);
    c.lineTo(lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k));
    left -= lens[i];
  }
  c.stroke(); c.restore();
}
function ring(x, y, r, a, w = 2, color = SIG) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; c.strokeStyle = color; c.lineWidth = w;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.restore();
}
/* Corner brackets: the "this is what I built" mark. */
function brackets(x, y, w, h, p, color = SIG, len = 34, lw = 3) {
  if (p <= 0) return;
  const e = E.outX(p), l = len * e, pad = (1 - e) * 40;
  x -= pad; y -= pad; w += pad * 2; h += pad * 2;
  c.save(); c.strokeStyle = color; c.lineWidth = lw; c.globalAlpha = clamp(p * 3); c.lineCap = 'square';
  c.beginPath();
  c.moveTo(x, y + l); c.lineTo(x, y); c.lineTo(x + l, y);
  c.moveTo(x + w - l, y); c.lineTo(x + w, y); c.lineTo(x + w, y + l);
  c.moveTo(x + w, y + h - l); c.lineTo(x + w, y + h); c.lineTo(x + w - l, y + h);
  c.moveTo(x + l, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h - l);
  c.stroke(); c.restore();
}
function scrim(y0, y1, a0, a1) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(1, `rgba(0,0,0,${a1})`);
  c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), VW, Math.abs(y1 - y0));
}
function fill(color, a = 1) { c.save(); c.globalAlpha = a; c.fillStyle = color; c.fillRect(0, 0, VW, VH); c.restore(); }

/* ======================================================== THE  FILM == */
/* Section boundaries (seconds). 120 BPM: a beat is .5 s, a bar is 2 s. */
const T = {
  wait: .5, act: 1, teams: 1.5, chat: 3.5, reply: 4.75, task: 5.15, squeeze: 6.18,
  mesh: 6.5, cuts: 7.2, ignite: 8,
  holos: 9.85, pinch: 10.65, holHands: 11.35, hol750: 12.3,
  count: 12.45, roll: 13.5, fake: 14, press: 15.2,
  strip: 17, hero: 17.65, land: 18.4,
};
const IMPACTS = [T.act, T.cuts, T.ignite, T.holos, T.pinch, T.hol750, T.fake, T.press, T.land];
const WIPES = [T.press];

let R0 = 12;             // dot radius = the period of "conversations." (measured on load)
let PERIOD = { x: 0, y: 0 };
const HERO = { x: 150, lines: [] };

/* ---------------------------------------------------- 0 · THE DOT */
function sceneOpen(t) {
  fill(BG);
  const beat = Math.floor(t * 2);
  const word = ['Listen.', 'Wait.', 'Act.'][beat];
  const color = beat === 2 ? SIG : INK;
  pop(word, CX, 456, 308, beat ? t - beat / 2 + .05 : t + .25, {
    align: 'center', color, stagger: .015, dur: .32, exit: seg(t, beat / 2 + .38, beat / 2 + .5)
  });

  // The two voices travel past the playhead. The gap before the red answer is real.
  const y = 694;
  const envelope = (x, center, width) => Math.exp(-(((x - center) / width) ** 2));
  for (let i = -70; i <= 70; i++) {
    const x = CX + i * 14;
    const u = t + Math.min(0, i + 2) / 62;
    const talk = envelope(u, -.43, .13) + .7 * envelope(u, -.15, .07)
      + .9 * envelope(u, .085, .095) + envelope(u, .32, .08);
    const answer = envelope(u, 1.04, .06) + 1.4 * envelope(u, 1.23, .11);
    const wave = (.52 + .48 * Math.abs(Math.sin(u * 125))) * (talk + answer);
    const amp = i < -2 ? 3 + 155 * wave : 3;
    c.fillStyle = i >= -2 ? '#494748' : u > T.act - .05 ? SIG : INK;
    c.fillRect(x - 3.5, y - amp, 7, amp * 2);
  }
  if (t > T.wait && t < T.act) squareProgress(CX, y, 38, seg(t, T.wait, T.act), SIG, 5);
  const flood = E.inX(seg(t, 1.26, T.teams));
  const r = lerp(18 + 12 * decay(t, T.act), CX, flood);
  dot(CX, y, r, SIG, .5 * (1 - flood));
}

/* ----------------------------------------------- 1 · TEAMS AI */
function label(text, x, y, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  dot(x + 13, y - 14, 13);
  mono(text, x + 50, y, { size: 40, weight: 700, track: .06 });
  c.restore();
}

function panel(x, y, w, h, top, bottom) {
  const surface = c.createLinearGradient(x, y, x + w * .3, y + h);
  surface.addColorStop(0, top);
  surface.addColorStop(1, bottom);
  c.save();
  c.shadowColor = 'rgba(0,0,0,.45)';
  c.shadowBlur = 62 * K;
  c.shadowOffsetY = 26 * K;
  c.fillStyle = surface;
  c.beginPath(); rr(x, y, w, h, 38); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.2)';
  c.lineWidth = 2;
  c.stroke();
}

// Re-typeset the exchange at 1:02–1:05 of the Teams demo. The agent icon
// and Leila's profile photo are crops of the actual Planner response.
function conversation(t, push, still) {
  const reply = E.io3(seg(t, T.reply - .18, T.reply + .24));
  const task = E.outX(seg(t, T.task - .14, T.task + .32));
  c.save();
  c.translate(lerp(1753, 1170, push), lerp(358, 503, push) - 220 * reply);
  c.scale(.19 + .81 * push, .19 + .81 * push);
  c.globalAlpha = seg(push, .06, .6);
  panel(-630, -131, 1260, 262, '#454673', '#2b2b4a');
  font(80, TEXT, '', 510);
  c.letterSpacing = '-.024em';
  const tag = '@Facilitator';
  c.fillStyle = '#bbbdff';
  c.fillText(tag, -564, -19);
  c.fillStyle = '#fff';
  c.fillText(' Create a task to', -564 + c.measureText(tag).width, -19);
  c.fillText('brief PR and assign it to Leila', -564, 68);
  c.restore();

  const typing = seg(t, T.chat + .55, T.chat + .77);
  if (!typing) return;
  c.save();
  c.translate(132, 705 - 206 * reply + 40 * (1 - typing));
  c.globalAlpha = typing;
  c.save();
  c.beginPath(); rr(0, -16, 88, 88, 24); c.clip();
  c.drawImage(still, 963, 250, 45, 45, 0, -16, 88, 88);
  c.restore();
  font(50, TEXT, '', 650);
  c.fillStyle = '#eeeefa';
  c.fillText('Facilitator', 116, 44);
  if (reply < 1) {
    c.globalAlpha *= 1 - reply;
    for (let i = 0; i < 3; i++) {
      const phase = (t - T.chat) * 13 - i * 1.1;
      c.fillStyle = '#c2c1ff';
      c.beginPath(); c.arc(404 + 34 * i, 29 - 10 * Math.sin(phase), 11, 0, 2 * Math.PI); c.fill();
    }
  }
  if (reply > 0) {
    c.globalAlpha = reply;
    c.translate(116, 84 + 70 * (1 - reply));
    panel(0, 0, 1370, 168 + 162 * task, '#303038', '#1b1b21');
    font(80, TEXT, '', 520);
    c.letterSpacing = '-.025em';
    c.fillStyle = '#fff';
    c.fillText("Ok, I've created a task for Leila.", 60, 105);
    if (task > 0) {
      c.globalAlpha *= task;
      c.translate(60, 141 + 38 * (1 - task));
      // A single travelling reflection picks out the new assignment.
      const light = lerp(-420, 1670, seg(t, T.task, T.task + .83));
      const edge = c.createLinearGradient(light - 400, 0, light + 400, 0);
      edge.addColorStop(0, '#666674'); edge.addColorStop(.5, '#e0dfff'); edge.addColorStop(1, '#666674');
      c.strokeStyle = edge; c.lineWidth = 3;
      c.beginPath(); rr(0, 0, 1250, 133, 22); c.stroke();
      c.save();
      c.beginPath(); c.arc(75, 66, 43, 0, 2 * Math.PI); c.clip();
      c.drawImage(still, 1051, 525, 41, 41, 32, 23, 87, 87);
      c.restore();
      font(60, TEXT, '', 700);
      c.fillText('Brief PR', 153, 87);
      font(46, TEXT, '', 550);
      c.fillStyle = '#c2c3ff'; c.textAlign = 'right';
      c.fillText('View in Planner', 1203, 81);
    }
  }
  c.restore();
}

function sceneTeams(t) {
  const lt = t - T.teams;
  const push = E.io3(seg(t, T.chat - .31, T.chat + .32));
  const close = E.io3(seg(t, T.squeeze, T.mesh));
  const w = lerp(VW, R0 * 2, close), h = lerp(VH, R0 * 2, close);
  fill(BG);
  c.save();
  c.beginPath(); c.rect(CX - w / 2, CY - h / 2, w, h); c.clip();
  // Place the request in the sidebar of the wide shot. Both layers move
  // together until the type lifts off the meeting and comes into focus.
  const call = frame('fac-gallery', lt * .82);
  const still = frame('fac-task', 0);
  if (call && still) {
    const zoom = 1.19 + lt * .009 + push * (.7 + lt * .04);
    c.save();
    c.translate((1 - zoom) * VW * (.5 + .28 * push), (1 - zoom) * VH * (.5 + .08 * push));
    c.scale(zoom, zoom);
    c.filter = push ? `blur(${K * 19 * push}px)` : 'none';
    c.drawImage(call, 0, 0);
    if (push < 1) {
      c.globalAlpha = 1 - push;
      c.fillStyle = '#202020';
      c.fillRect(1406, 215, 362, 766);
      c.drawImage(still, 933, 35, 625, 167, 1416, 337, 345, 92);
      c.drawImage(still, 933, 753, 625, 153, 1416, 443, 345, 84);
    }
    c.restore();
  }
  fill(BG, .045 + .6 * push);
  const fade = 1 - seg(t, T.chat - .27, T.chat + .03);
  if (fade > 0) {
    scrim(335, 960, 0, .98 * fade);
    scrim(960, VH, .98 * fade, fade);
    label('Microsoft Teams AI', 129, 644, fade * seg(lt, .04, .26));
    const opts = { alpha: fade, maxW: 1680 };
    rise([{ t: 'Making AI ' }, { t: 'keep up', color: '#ff493c' }], 120, 790, 138, seg(lt, .02, .43), opts);
    rise([{ t: 'with human conversation.' }], 122, 910, 108, seg(lt, .1, .55), opts);
  }
  if (push && still) conversation(t, push, still);
  fill(SIG, 1 - E.out3(seg(lt, 0, .23)) + close);
  c.restore();
}

/* ------------------------------------------------------ 2 · MESH */
function sceneMesh(t) {
  fill(BG);
  const lt = t - T.mesh;
  if (t < T.ignite) {
    const open = E.outX(seg(lt, 0, .56));
    const r = lerp(R0, CX, open);
    c.save();
    c.beginPath(); c.rect(CX - r, CY - r, 2 * r, 2 * r); c.clip();
    if (t < T.cuts) footage('mesh-space', lt + .93, 0, 0, VW, VH, { zoom: 1.28 - lt * .28 });
    else footage('av-call', lt - .44, 0, 0, VW, VH, { zoom: 1.17 + (t - T.cuts) * .06 });
    fill(SIG, 1 - E.out3(seg(lt, 0, .27)));
    c.restore();
    scrim(365, VH, 0, .98);
    label('Microsoft Mesh', 129, 650, seg(lt, .1, .3));
    const exit = seg(t, T.ignite - .16, T.ignite);
    rise([{ t: 'One avatar,' }], 120, 793, 132, seg(lt, .04, .38), { exit });
    rise([{ t: 'every runtime.' }], 120, 913, 132, seg(lt, .42, .8), { exit });
    return;
  }
  /* Ignite: the outfit picker on stage behind Satya Nadella. */
  const p = seg(t, T.ignite, T.holos);
  const o = { zoom: 1.1 + p * .1, fx: .55, fy: .3 };
  footage('ign-outfit', 1.1 + (t - T.ignite) * .9, 0, 0, VW, VH, o);
  fill('#fff', decay(t, T.ignite, 25) * .3);
  scrim(VH * .42, VH, 0, .97);
  const b = mapSrc('ign-outfit', { x: 0, y: 0, w: VW, h: VH }, o, { x: 894, y: 204, w: 402, h: 459 });
  brackets(b.x, b.y, b.w, b.h, seg(t, T.ignite + .12, T.ignite + .4), INK);
  label('Microsoft Ignite', 129, 670, seg(t, T.ignite + .05, T.ignite + .25));
  rise([{ t: 'My outfit picker,' }], 120, 795, 104, seg(t, T.ignite + .08, T.ignite + .45), { exit: seg(t, T.holos - .3, T.holos - .12) });
  rise([{ t: 'shown by Satya Nadella.' }], 120, 903, 104, seg(t, T.ignite + .14, T.ignite + .5), { exit: seg(t, T.holos - .28, T.holos - .1) });
  /* Close down to the dot again. */
  const cl = E.io3(seg(t, T.holos - .32, T.holos));
  if (cl > 0) { const h = lerp(1100, R0, cl); c.save(); c.globalCompositeOperation = 'destination-in'; c.fillRect(CX - h, CY - h, h * 2, h * 2); c.restore(); c.save(); c.globalCompositeOperation = 'destination-over'; fill(BG); c.restore(); }
}

/* ----------------------------------------------------- 3 · HOLOS */
const HAND_OPEN = [[0, 0], [-.12, -.08], [-.22, -.18], [-.29, -.27], [-.35, -.34], [-.1, -.36], [-.12, -.52], [-.13, -.62], [-.14, -.71], [0, -.38], [0, -.56], [0, -.67], [0, -.77], [.09, -.35], [.11, -.51], [.12, -.61], [.13, -.69], [.17, -.3], [.21, -.42], [.23, -.5], [.25, -.57]];
const HAND_PINCH = [[0, 0], [-.12, -.08], [-.2, -.2], [-.23, -.32], [-.235, -.44], [-.1, -.36], [-.15, -.5], [-.2, -.52], [-.235, -.455], [0, -.38], [-.02, -.54], [-.05, -.6], [-.07, -.56], [.09, -.35], [.08, -.5], [.05, -.55], [.03, -.5], [.17, -.3], [.18, -.42], [.15, -.46], [.12, -.43]];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
function handPts(t) {
  const pin = E.ioX(seg(t, T.pinch - .32, T.pinch));
  const s = 640, ox = CX + 40, oy = CY + 330;
  const sway = Math.sin((t - T.holos) * 3) * .05;
  return HAND_OPEN.map((o, i) => {
    const pp = HAND_PINCH[i];
    let x = lerp(o[0], pp[0], pin), y = lerp(o[1], pp[1], pin);
    const rx = x * Math.cos(sway) - y * Math.sin(sway), ry = x * Math.sin(sway) + y * Math.cos(sway);
    return [ox + rx * s, oy + ry * s];
  });
}
function sceneHolos(t) {
  fill(BG);
  const pinchAt = handPts(T.pinch)[8];
  const pinchPt = [(pinchAt[0] + handPts(T.pinch)[4][0]) / 2, (pinchAt[1] + handPts(T.pinch)[4][1]) / 2];
  if (t < T.pinch + .45) {
    /* The dot splits into twenty-one joints. */
    const pts = handPts(t);
    const fade = 1 - seg(t, T.pinch + .15, T.pinch + .4);
    c.save(); c.globalAlpha = fade;
    /* Faint tracking grid behind the hand. */
    c.strokeStyle = 'rgba(237,234,228,.06)'; c.lineWidth = 1;
    for (let x = 0; x <= VW; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, VH); c.stroke(); }
    for (let y = 0; y <= VH; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(VW, y); c.stroke(); }
    const P = pts.map((pt, i) => {
      const p = E.back(seg(t, T.holos + i * .012, T.holos + i * .012 + .32), 1.4);
      return [lerp(CX, pt[0], p), lerp(CY, pt[1], p), p];
    });
    c.strokeStyle = INK; c.lineWidth = 2.2;
    for (const [a, b] of BONES) {
      const bp = seg(t, T.holos + .18 + a * .01, T.holos + .4 + a * .01);
      if (bp <= 0) continue;
      c.globalAlpha = fade * bp * .8;
      c.beginPath(); c.moveTo(P[a][0], P[a][1]); c.lineTo(lerp(P[a][0], P[b][0], E.out3(bp)), lerp(P[a][1], P[b][1], E.out3(bp))); c.stroke();
    }
    c.globalAlpha = fade;
    P.forEach(([x, y], i) => dot(x, y, (i % 4 === 0 && i ? 9 : 6.5) * (i === 0 ? 1.4 : 1), i === 4 || i === 8 ? SIG : INK, i === 4 || i === 8 ? .6 : 0));
    c.restore();
  }
  /* The pinch pulls a window open onto the real training platform. */
  if (t >= T.pinch) {
    const p = E.ioX(seg(t, T.pinch, T.pinch + .42));
    const x = lerp(pinchPt[0], 0, p), y = lerp(pinchPt[1], 0, p), w = lerp(0, VW, p), h = lerp(0, VH, p);
    let clip = 'hol-repair', lt = t - T.pinch + .3, z = 1.04 + (t - T.pinch) * .06, fy = .5;
    if (t >= T.holHands) { clip = 'hol-hands'; lt = t - T.holHands + .4; z = 1.05 + (t - T.holHands) * .05; }
    if (t >= T.hol750) { clip = 'hol-750'; lt = t - T.hol750 + .3; z = 1.03 + (t - T.hol750) * .06; }
    const fo = { zoom: z, fy };
    /* The contract slide quiets down to a soft grey ground for the figure. */
    const quiet = clip === 'hol-750' ? seg(t, T.hol750 + .02, T.count + .1) : 0;
    if (quiet > 0) fo.filter = `grayscale(${quiet}) blur(${(quiet * 16).toFixed(1)}px) brightness(${(1 - quiet * .35).toFixed(2)})`;
    footage(clip, lt, x, y, w, h, fo);
    [T.holHands, T.hol750].forEach((k) => fill('#fff', decay(t, k, 28) * .25));
    if (t < T.hol750) {
      scrim(VH * .38, VH, 0, .97 * p);
      label('Holos', 129, 760, seg(t, T.pinch + .3, T.pinch + .5));
      rise([{ t: 'Hands-on XR training.' }], 120, 900, 140, seg(t, T.pinch + .3, T.pinch + .65), { exit: seg(t, T.hol750 - .12, T.hol750) });
    } else {
      /* The contract slide gives way to the odometer. */
      const dk = seg(t, T.hol750 + .02, T.count + .1);
      fill(BG, dk * .35);
      if (dk > 0) odometer(t, dk);
    }
  }
}
/* Rolling digits: up to $750,000.00, then down to $0.00. */
function odoValue(t) {
  if (t <= T.roll) return 750000 * E.out3(seg(t, T.count, T.count + .31));
  return 750000 * (1 - E.io3(seg(t, T.roll, T.fake - .05)));
}
function odometer(t, a) {
  const v = odoValue(t), cents = v * 100;
  const speed = Math.abs(v - odoValue(t - 1 / 60)) * 100 * 60; // cents per second
  const digits = String(Math.max(0, Math.floor(cents))).padStart(8, '0'); // 6 dollars + 2 cents
  const size = 170; font(size, DISPLAY); c.letterSpacing = '0px';
  const dw = c.measureText('0').width;
  const glyphs = ['$', 0, 1, 2, ',', 3, 4, 5, '.', 6, 7];
  let total = 0; glyphs.forEach((g) => total += typeof g === 'number' ? dw : c.measureText(g).width);
  let x = CX - total / 2; const y = CY + 70;
  /* Leading zeros stay dim, like an unused odometer wheel. */
  const lead = digits.search(/[1-9]/);
  c.save(); c.globalAlpha = a;
  for (const g of glyphs) {
    if (typeof g !== 'number') { c.fillStyle = INK; c.fillText(g, x, y); x += c.measureText(g).width; continue; }
    const place = 7 - g;                                   // this wheel counts 10^place cents
    const turns = speed / Math.pow(10, place + 1);         // wheel revolutions per second
    const d = (cents / Math.pow(10, place)) % 10, base = Math.floor(d);
    const dim = (lead < 0 || g < lead) && g < 5;
    c.save(); c.beginPath(); c.rect(x - 4, y - size * .82, dw + 8, size * 1.02); c.clip();
    c.fillStyle = dim ? 'rgba(237,234,228,.22)' : INK;
    if (turns > 3) {
      /* Too fast to read: a blurred smear of digits. */
      for (let k = -2; k <= 2; k++) { c.globalAlpha = a * (k ? .18 : .55); c.fillText(String((base + k + 10) % 10), x, y + k * size * .32); }
    } else {
      /* Slow wheels click over at the end of each step. */
      const f = clamp(((d - base) - .7) / .3), e = E.io3(f);
      c.fillText(String(base), x, y - e * size * .95);
      c.fillText(String((base + 1) % 10), x, y + size * .95 - e * size * .95);
    }
    c.restore();
    x += dw;
  }
  c.restore();
  const lbl = 'Helped secure a U.S. Air Force contract';
  mono(lbl, CX, CY + 174, { size: 46, align: 'center', color: INK, alpha: a * (1 - seg(t, T.roll, T.roll + .13)), });
}

/* -------------------------------------------------- 4 · FAKEHAUL */
const CONFETTI = (() => { const r = rng(7); return Array.from({ length: 140 }, () => ({ a: r() * Math.PI * 2, v: 500 + r() * 1300, s: 6 + r() * 12, spin: (r() - .5) * 18, col: ['#FFFFFF', '#FFD23F', '#16A34A', '#151413', '#FFB4A2'][Math.floor(r() * 5)], w: r() })); })();
function sceneFake(t) {
  const lt = t - T.fake;
  if (t < T.press) {
    /* Sunburst in FakeHaul's own visual language and its own orange. */
    fill(FH);
    c.save(); c.translate(CX, CY); c.rotate(lt * .25);
    c.fillStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1400, i / 24 * Math.PI * 2, (i + .5) / 24 * Math.PI * 2); c.closePath(); c.fill(); }
    c.restore();
    /* $0.00 lands huge, then steps aside for the phones. */
    const mv = E.ioX(seg(t, T.fake + .35, T.fake + .75));
    const sz = lerp(400, 230, mv) * lerp(1.18, 1, E.spring(seg(t, T.fake, T.fake + .4)));
    c.save(); font(sz * lerp(.82, .62, mv), DISPLAY, '', 850); c.letterSpacing = '-0.04em';
    const zx = lerp(CX, HERO.x - 8, mv), zy = lerp(CY + 140, 640, mv);
    c.textAlign = 'left'; const zw = c.measureText('$0.00').width;
    c.fillStyle = '#fff'; c.fillText('$0.00', lerp(zx - zw / 2, zx, mv), zy);
    c.restore();
    mono('FakeHaul', lerp(CX - 147, HERO.x, mv), lerp(CY - 167, 430, mv), { size: 52, color: '#151413', });
    rise([{ t: 'Nothing ships.', fam: DISPLAY, track: '-0.03em' }], HERO.x - 2, 760, 84, seg(t, T.fake + .6, T.fake + .9), { color: '#151413', maxW: 640 });
    /* Confetti from the point the digits hit zero. */
    for (const p of CONFETTI) {
      const dt = lt; if (dt < 0 || dt > 1.4) continue;
      const x = CX + Math.cos(p.a) * p.v * dt * .9, y = CY + 40 + Math.sin(p.a) * p.v * dt * .9 + 900 * dt * dt;
      c.save(); c.translate(x, y); c.rotate(p.spin * dt); c.globalAlpha = 1 - seg(dt, 1, 1.4);
      c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s * .3, p.s, p.s * .6 * (0.5 + p.w)); c.restore();
    }
    /* Three phones rise in, each a real screen recording. */
    const phones = [['fh-deals', 1010, .2], ['fh-checkout', 1330, .3], ['fh-zero', 1650, 0]];
    phones.forEach(([clip, x, off], i) => {
      const p = E.outX(seg(t, T.fake + .4 + i * .08, T.fake + .95 + i * .08));
      const pw = 300, ph = 533;
      const y = lerp(VH + 80, 270 + (i % 2) * 70, p) - (t - T.fake) * 30 * (i % 2 ? -1 : 1);
      c.save(); c.translate(x, y + ph / 2); c.rotate((i - 1) * .04 * (1 - p * .5)); c.translate(-x, -(y + ph / 2));
      c.fillStyle = '#151413'; c.beginPath(); rr(x - pw / 2 - 10, y - 10, pw + 20, ph + 20, 40); c.fill();
      footage(clip, off + Math.max(0, t - T.fake - .4) * 1.3, x - pw / 2, y, pw, ph, { r: 32 });
      c.restore();
    });
    return;
  }
  /* The press, slammed in on the beat. */
  fill(BG);
  footage('fh-receipt', .2 + (t - T.press) * .9, 1350, 140, 420, 746, { r: 28, zoom: 1.02 });
  c.save(); c.strokeStyle = 'rgba(237,234,228,.15)'; c.lineWidth = 1; c.beginPath(); rr(1350, 140, 420, 746, 28); c.stroke(); c.restore();
  label('FakeHaul in the press', HERO.x, 250, seg(t, T.press + .02, T.press + .18));
  const slam = (txt, at, y, size) => {
    const p = seg(t, at, at + .18);
    if (p <= 0) return;
    const s = lerp(1.06, 1, E.outX(p));
    c.save(); c.translate(HERO.x, y); c.scale(s, s); c.globalAlpha = clamp(p * 3);
    font(size, DISPLAY); c.letterSpacing = '-0.035em'; c.fillStyle = INK;
    const tw = c.measureText(UP(txt)).width, k = Math.min(1, 1070 / tw);
    c.scale(k, k); c.fillText(UP(txt), 0, 0); c.restore();
  };
  slam('The New York Times', T.press + .04, 400, 112);
  slam('Fast Company', T.press + .24, 530, 112);
  slam('BBC', T.press + .44, 660, 112);
  mono('TODAY    /    Digital Trends', HERO.x, 790, { size: 43, color: INK2, alpha: seg(t, T.press + .52, T.press + .77) });
}

/* --------------------------------------------- 6 · FULL STOP */
// The chapters fold together like a contact sheet, leaving one square.
const STRIP = [['fac-gallery', 1], ['av-call', .8], ['ign-outfit', 1.3], ['hol-hands', .5], ['fh-receipt', .65]];
function sceneEnd(t) {
  fill(BG);
  if (t < T.hero) {
    const p = seg(t, T.strip, T.hero);
    const close = E.in3(p);
    const size = lerp(425, 2 * R0, close);
    STRIP.forEach(([name, time], i) => {
      const lift = E.outX(seg(p + .055, i * .045, i * .045 + .6));
      const x = CX + (i - 2) * (size + 16 * (1 - close));
      const y = CY + 850 * (1 - lift);
      footage(name, time, x - size / 2, y - size / 2, size, size);
    });
    c.save(); c.globalAlpha = seg(p, .79, 1);
    dot(CX, CY, size / 2, SIG); c.restore();
    return;
  }
  const fly = E.ioX(seg(t, T.hero + .25, T.land));
  /* The square arcs across into the headline's final full stop. */
  const dx = lerp(CX, PERIOD.x, fly), dy = lerp(CY, PERIOD.y, fly) - Math.sin(fly * Math.PI) * 220;
  const squash = decay(t, T.land, 14);

  /* The cover, set as it is on jackyang.io. */
  HERO.lines.forEach((ln, i) => {
    rise(ln.parts, HERO.x, ln.base, ln.size, seg(t, T.hero + i * .1, T.hero + .55 + i * .1), { maxW: 1e9 });
  });
  label('Jack Yang    /    Microsoft Teams AI', HERO.x, 188, seg(t, T.hero + .32, T.land));
  if (t >= T.land) ring(PERIOD.x, PERIOD.y, R0 + E.outX(seg(t, T.land, T.land + .7)) * 320, (1 - seg(t, T.land, T.land + .7)) * .7, 2);
  const r = R0 * (1 + squash * .8);
  c.save(); c.translate(dx, dy);
  c.scale(1 + squash * .5, 1 - squash * .35);
  dot(0, 0, r, SIG, (.55 + squash * 1.2) * (1 - seg(t, T.land, T.land + .8)));
  c.restore();
}

/* ------------------------------------------------------- compose */
function render(t) {
  c.setTransform(K, 0, 0, K, 0, 0);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none';
  if (t < T.teams) sceneOpen(t);
  else if (t < T.mesh) sceneTeams(t);
  else if (t < T.holos) sceneMesh(t);
  else if (t < T.fake) {
    if (t < T.roll) sceneHolos(t);
    else { fill(BG); footage('hol-750', t - T.hol750 + .3, 0, 0, VW, VH, { zoom: 1.03 + (t - T.hol750) * .06, alpha: 1 - seg(t, T.roll + .15, T.roll + .45), filter: 'grayscale(1) blur(16px) brightness(.65)' }); fill(BG, .35 + .65 * seg(t, T.roll + .15, T.roll + .45)); odometer(t, 1); }
  }
  else if (t < T.strip) sceneFake(t);
  else sceneEnd(t);

  wipes(t);
}

/* The wipe: in over the outgoing shot, out over the incoming one. */
function wipes(t) {
  for (const at of WIPES) {
    const a = seg(t, at - .24, at), b = seg(t, at, at + .26);
    if (a <= 0 || b >= 1) continue;
    const x0 = a < 1 ? -60 : E.io3(b) * (VW + 260), x1 = a < 1 ? E.io3(a) * (VW + 260) : VW + 260;
    c.save();
    c.fillStyle = BG; c.fillRect(x0, 0, x1 - x0 - 200, VH);
    /* The trail: the slab's leading edge burns red and fades behind it. */
    const g = c.createLinearGradient(x1 - 260, 0, x1, 0);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.62, 'rgba(229,41,31,.85)'); g.addColorStop(1, 'rgba(229,41,31,0)');
    c.fillStyle = g; c.fillRect(x1 - 260, 0, 260, VH);
    c.fillStyle = SIG; c.fillRect(x1 - 104, 0, 8, VH);
    c.restore();
  }
}

/* ------------------------------------------------------ post (GL) */
const gl = out.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}';
const FS = `precision highp float;
varying vec2 v;
uniform sampler2D u;
uniform float warp, flash;
void main(){
  vec2 c = v - .5;
  float d = dot(c,c);
  vec2 uv = .5 + c * (1. - warp * d * .9);
  vec3 col = texture2D(u,uv).rgb * (1. - .55 * d);
  gl_FragColor = vec4(mix(col, vec3(1.,.97,.94), flash), 1.);
}`;
let prog, tex, U = {};
function initGL() {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  for (const n of ['warp', 'flash']) U[n] = gl.getUniformLocation(prog, n);
  gl.viewport(0, 0, W, H);
}
function post(t) {
  let warp = 0;
  for (const i of IMPACTS) warp += decay(t, i, 16) * .18;
  const flash = decay(t, T.fake, 22) * .18 + decay(t, T.land, 22) * .1;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.uniform1f(U.warp, warp);
  gl.uniform1f(U.flash, flash);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

/* -------------------------------------------------------- driver */
async function seek(t) {
  t = clamp(t, 0, DUR - 1e-6);
  for (let k = 0; k < 4; k++) {
    need.clear();
    render(t);
    if (!need.size) break;
    await Promise.all([...need].map(load));
  }
  trimCache();
  post(t);
}
function measurePeriod() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  /* Each line stretched to the same 1500px column, as the site's cover does. */
  const COL = 1500, x0 = (VW - COL) / 2;
  const LINES = [[{ t: 'Real-time AI' }], [{ t: 'for ' }, { t: 'real', color: SIG }], [{ t: 'conversations' }]];
  let y = 245;
  HERO.lines = LINES.map((parts, i) => {
    const tail = i === 2 ? '.' : '';
    const w = measure(i === 2 ? [...parts, { t: tail }] : parts, 100);
    const size = 100 * COL / w;
    y += size * .82;
    return { parts, size, base: y };
  });
  HERO.x = x0;
  /* The final period: where it sits, and its half-width is the square's size. */
  const last = HERO.lines[2];
  const wWord = measure(last.parts, last.size);
  font(last.size, DISPLAY); c.letterSpacing = '-0.035em';
  const m = c.measureText('.');
  R0 = (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2;
  PERIOD = { x: x0 + wWord + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y: last.base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 };
  c.letterSpacing = '0px';
}
async function boot() {
  CLIPS = await (await fetch('media/clips.json')).json();
  await Promise.all([
    document.fonts.load('850 100px Archivo'), document.fonts.load('600 100px Archivo'),
  ]);
  await document.fonts.ready;
  measurePeriod();
  initGL();
  window.__seek = seek;
  window.__info = () => ({ R0, PERIOD });
  await seek(+(q.get('t') || 0));
  window.__ready = true;

  /* Preview: scrub or play in real time (drops frames while loading). */
  const scrub = document.getElementById('scrub'), tc = document.getElementById('tc');
  let playing = false, t0 = 0, s0 = 0, busy = false;
  scrub.oninput = () => { playing = false; seek(+scrub.value); tc.textContent = (+scrub.value).toFixed(2); };
  document.getElementById('play').onclick = () => { playing = !playing; t0 = performance.now(); s0 = +scrub.value; };
  const tick = async () => {
    if (playing && !busy) {
      busy = true;
      const t = (s0 + (performance.now() - t0) / 1000) % DUR;
      await seek(t); scrub.value = t; tc.textContent = t.toFixed(2);
      busy = false;
    }
    requestAnimationFrame(tick);
  };
  tick();
}
boot().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f55">${e.stack}</pre>`); });
})();
