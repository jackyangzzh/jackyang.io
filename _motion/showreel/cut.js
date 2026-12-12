// 48 beats at 144 BPM. The separate case study runs in seconds.
'use strict';
const canvas = document.querySelector('canvas');
const query = new URLSearchParams(location.search);
const demo = query.get('cut') === 'fakehaul';
const W = 1920,
  H = 1080,
  beat = 60 / 144;
canvas.width = Number(query.get('w')) || W;
canvas.height = Number(query.get('h')) || H;
const c = canvas.getContext('2d', { alpha: false });
const black = '#08080a',
  white = '#edeae4',
  red = '#ff4335';
const clamp = (n) => Math.max(0, Math.min(1, n));
const out = (x) => 1 - (1 - clamp(x)) ** 4;
const sin = Math.sin;
const tau = 2 * Math.PI;

// Hold the type for 76 frames (38 on the web) while the footage plays underneath.
const titleHold = 3.04;
const galleryEnd = 1.04;
const stageStart = 12 + titleHold;
const captionStart = stageStart + 0.24;
const captionEnd = 20;
const spaceStart = captionEnd - 0.24;
const stageEnd = captionEnd + 0.24;
// Cut between the 60 fps shutter samples so the two camera angles never overlap.
const spaceCut = 21.98;
const holosStart = 24.8;
const gripStart = 31.2;
const awardStart = 33.98;
const shopStart = 36.8;
const pressEnd = 0.52 + titleHold;
const galleryStart = 44.04;
const chargeStart = 42.02;
const pullStart = 44.76;

const cache = new Map();
const pending = [];
function frame(clip, number) {
  return load('out/' + clip + '-' + String(1 + Math.floor(number)).padStart(3, '0') + '.jpg');
}
function logo(name) {
  return load('../full-stop/media/src/' + name + '.png');
}
function load(url) {
  if (cache.has(url)) return cache.get(url);
  const image = new Image();
  image.src = url;
  cache.set(url, image);
  pending.push(
    image.decode().catch(() => {
      throw Error('Missing ' + url);
    }),
  );
  return image;
}
function rect(x, y, w, h, fill, r = 0) {
  c.fillStyle = fill;
  if (!r) c.fillRect(x, y, w, h);
  else {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
}
function clip(x, y, w, h, r = 0) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.clip();
}
function image(img, x = 0, y = 0, w = W, h = H, z = 1, fx = 0.5, fy = 0.5) {
  if (!img.naturalWidth || w <= 0 || h <= 0) return;
  const k = Math.max(w / img.width, h / img.height) * z;
  const sw = w / k,
    sh = h / k;
  c.drawImage(img, (img.width - sw) * fx, (img.height - sh) * fy, sw, sh, x, y, w, h);
}
function dim(start, end, opacity) {
  const g = c.createLinearGradient(0, start, 0, end);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,' + opacity + ')');
  rect(0, 0, W, H, g);
}
function move(x, y, angle = 0, k = 1) {
  c.translate(x, y);
  c.rotate(angle);
  c.scale(k, k);
}
function font(size, weight, spacing) {
  c.font = weight + ' ' + size + 'px Archivo';
  c.wordSpacing = '.073em';
  c.letterSpacing = spacing + 'em';
}
const mix = (a, b, t) => a + (b - a) * t;
function smooth(t) {
  const u = clamp(t);
  return u * u * u * (u * (6 * u - 15) + 10);
}

function dot(x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function glow(x, y, r, color) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'transparent');
  rect(x - r, y - r, 2 * r, 2 * r, glow);
}

function mark(text, x, y, w, h, progress = 1) {
  if (progress <= 0) return;
  c.save();
  font(240, 900, -0.044);
  const m = c.measureText(text);
  const width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  clip(x - 6, y - 6, w + 110, h + 12);
  c.translate(x, y + (1 - out(progress)) * (h + 14));
  c.save();
  c.scale(w / width, h / height);
  c.fillStyle = white;
  c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  c.restore();
  const r = h * 0.091;
  dot(w + 1.64 * r, h - r, r, red);
  c.restore();
}

// Keep the highlight steady while the demo moves behind it.
function highlight(t, length, lead, emphasis, tail) {
  if (t <= 0 || t >= length) return;
  const enter = out(t / 0.68);
  const exit = smooth((t - length + 0.57) / 0.57);
  c.save();
  c.globalAlpha = enter * (1 - exit);
  dim(660, 983, 0.98);
  font(91, 590, -0.032);
  const left = c.measureText(lead).width;
  const right = c.measureText(tail).width;
  font(91, 900, -0.032);
  const width = c.measureText(emphasis).width;
  c.translate((W - left - width - right) / 2, 912 + 80 * (1 - enter) - 26 * exit);
  c.fillStyle = '#fff';
  c.fillText(emphasis, left, 0);
  font(91, 590, -0.032);
  c.fillStyle = white;
  c.fillText(lead, 0, 0);
  c.fillText(tail, left + width, 0);
  rect(left + exit * width, 33, width * (out((t - 0.22) / 1.1) - exit), 10, red);
  c.restore();
}

function fallRoom(t) {
  image(frame('autumn', 23 + 9.8 * t), 0, 0, W, H, 1.01 + 0.014 * t, 0.97, 0.16);
  const shade = c.createLinearGradient(0, 185, 0, 1000);
  shade.addColorStop(0, '#07040c0d');
  shade.addColorStop(0.66, '#07040cb0');
  shade.addColorStop(1, '#07040cfe');
  rect(0, 0, W, H, shade);
}

function tile(name, t) {
  const n = clamp((t + 7) / 9.25);
  switch (name) {
    case 'copilot':
      return copilot(t);
    case 'sunset':
      return image(frame('sunset', 36 * n), 0, 0, W, H, 2.5, 0.46, 0.21);
    case 'avatar':
      return image(frame('avatars', 11 + 45 * n), 0, 0, W, H, 2.15, 0.001, 0.27);
    case 'suits':
      return image(frame('outfit', 50 + 56 * n), 0, 0, W, H, 1.34, 0.07, 0.68);
    case 'zero':
      return charge(t + 48);
    case 'parcel': {
      const open = 168 * clamp((t + 2.98) / 1.45);
      const settle = 40 * clamp((t + 1.53) / 2.57);
      return image(frame('unbox', 25 + open + settle));
    }
    case 'meeting':
      return image(frame('call', 91 * n), 0, 0, W, H, 1.19, 0.5, 0.56);
    case 'grip':
      return image(frame('grab', 8 + 68 * n), 0, 0, W, H, 1.39, 0.56, 0.4);
    case 'visor':
      return image(frame('vr', 42 * n), 0, 0, W, H, 1.64, 1, 0.33);
    case 'checkout':
      return image(frame('order', 54 * n), 0, 0, W, H, 1, 0.5, 0.74);
    case 'tree':
      return image(frame('studio', 49 * n), 0, 0, W, H, 1.33, 0.46, 0.08);
    case 'room':
      return image(frame('room', 10 + 71 * n), 0, 0, W, H, 1.03);
    case 'holos':
      return image(frame('workshop', 69 * n), 0, 0, W, H, 1.1);
    case 'gallery':
      return image(frame('grid', 61 * n), 0, 0, W, H);
  }
}

const rows = [
  ['room', 'suits', 'grip', 'sunset', 'tree', 'checkout', 'avatar'],
  ['tree', 'zero', 'parcel', 'copilot', 'visor', 'meeting', 'room'],
  ['avatar', 'meeting', 'checkout', 'holos', 'gallery', 'suits', 'grip'],
];
// The $0 charge becomes a gallery tile as the camera pulls back and passes beat zero.
function wall(t) {
  const pull = 1 - smooth((t + 48 - pullStart) / 1.25);
  const zoom = smooth((t - 0.12) / (galleryEnd - 0.12));
  const follow = smooth((t + 3.24) / 2.96);
  const scale = mix(0.465 + 0.055 * follow + 0.003 * t, 1, zoom + pull);
  const roll = (-0.103 + 0.018 * t) * (1 - zoom) * (1 - pull);
  const track = (1 - zoom) * (2 * 1958 * (1 - follow) - 218 * t * follow);
  rect(0, 0, W, H, black);
  c.save();
  move(960, 540, roll, scale);
  for (const [row, names] of rows.entries()) {
    const y = (row - 1) * 1118;
    const shift = row === 1 ? 0 : (row === 0 ? -1 : 1) * (368 + 365 * t) * smooth((t + 3.3) / 2.32);
    for (const [i, name] of names.entries()) {
      const x = (i - 3) * 1958 + track + shift;
      if (Math.abs(x) * scale > 1240 + scale * 960 || Math.abs(y) * scale > 890 + scale * 540) continue;
      c.save();
      c.translate(x - 960, y - 540);
      clip(0, 0, W, H, 36 * (1 - zoom - pull));
      tile(name, t);
      if (name !== 'copilot' && name !== 'zero') rect(0, 0, W, H, '#07060e2e');
      c.restore();
    }
  }
  c.restore();
}
// Prepare native-resolution glass textures independently of the output scale.
const plate = document.createElement('canvas');
const surface = plate.getContext('2d', { alpha: false });
function texture(img, x, y, w, h) {
  plate.width = w;
  plate.height = h;
  if (img.width) surface.drawImage(img, x, y, w, h, 0, 0, w, h);
  return plate;
}

function keynote(b) {
  // The next source frame starts a broadcast dissolve. Hold the new shirt through the wipe.
  const t = b - stageStart;
  const stage = frame('stage', Math.min(28, t * 7));
  image(stage, 0, 0, W, H, 1.16 + 0.035 * t, 0.36, 0.08);
}

function meetingSpace(b) {
  // Match the welcome screen across the two shots, skipping the broadcast dissolve.
  const pull = smooth((b - spaceCut + 0.6) / 1.2);
  const wide = b >= spaceCut;
  const t = wide ? (b - spaceCut) / (holosStart - spaceCut) : (b - spaceStart) / (spaceCut - spaceStart);
  const n = wide ? 40 + 89 * t : 32 * t * (0.6 + 0.4 * t * t);
  const room = frame('space', n);
  if (!room.width) return;
  const x = 960 + 502 * (1 - clamp(n / 31)) ** 2;
  const y = wide ? 375 + 200 * pull : 499 + 182 * pull;
  const w = 810 * 4 ** pull * (wide ? 0.47 : 1);
  const h = w * H / W;
  c.drawImage(room, x - w / 2, y - h / 2, w, h, 0, 0, W, H);
  rect(0, 0, W, H, '#09071220');
  dim(665, H, 0.28);
}

function mesh(b, inset = 0) {
  if (b < stageStart + 0.4) {
    fallRoom(b - 11.44);
    const dissolve = smooth((b - stageStart) / 0.4);
    c.globalAlpha = 1 - dissolve;
    mark('Mesh', 108, 642 + inset, 816, 252, (b - 11.44) / 0.56);
    if (b < stageStart) return;
    c.globalAlpha = dissolve;
  }
  if (b < spaceStart) keynote(b);
  else if (b < stageEnd) {
    push(
      (b - spaceStart) / (stageEnd - spaceStart),
      0,
      H,
      () => keynote(b),
      () => meetingSpace(b),
    );
  } else meetingSpace(b);
}

function copilot(t) {
  rect(0, 0, W, H, '#080711');
  glow(1220, 720, 1150, '#5446c8ba');
  glow(240, 1210, 980, '#1387ba94');
  const callFrame = Math.max(0, 23 + 8 * t);
  const focus = smooth((t - 1.98) / 0.68);
  const expand = smooth((t - galleryEnd - titleHold) / 0.56);
  const toolbar = smooth((t - 2.3) / 0.28);
  if (toolbar < 1) {
    const wide = 1430 + 870 * focus;
    c.save();
    c.globalAlpha = 1 - toolbar;
    glass(
      c,
      texture(frame('call', callFrame), 145, 87, 1252, 920),
      1050 - 342 * focus,
      1008 + 512 * focus - t * 8,
      wide,
      (wide * 920) / 1252,
      0.22 - 0.44 * focus,
      -0.17 + 0.23 * focus,
      -0.064,
    );
    c.restore();
  }
  if (toolbar > 0 && expand < 1) {
    const a = clamp((t - 2.38) / 1.62);
    const w = 2230 + 345 * a + 68 * Math.exp(-150 * (a - 0.55) ** 2);
    c.save();
    c.globalAlpha = toolbar * (1 - smooth(expand));
    glass(
      c,
      texture(frame('toolbar', 3 + 26 * a), 0, 10, 605, 340),
      700 - 82 * a,
      476 + w * 0.28125 - 550 * expand,
      w,
      w * 0.5625,
      -0.22 + 0.27 * a,
      0.06,
      -0.066 + 0.09 * a,
    );
    c.restore();
  }
  if (expand < 1) {
    const icon = logo('copilot');
    if (icon.width) c.drawImage(icon, 152, 80 - 490 * expand, 289, 289);
    mark('Copilot', 511, 78 - 490 * expand, 1212, 298);
  }
  if (!expand) return;
  const write = clamp((t - 4.26) / 4.2);
  const notes = frame('notes', 1 + 67 * write + 11 * Math.max(0, t - 8.46));
  const w = 1700 + 94 * write + 62 * (1 - expand);
  c.globalAlpha = smooth(expand / 0.46);
  glass(
    c,
    texture(notes, 0, 92, 1590, 894),
    946 + 18 * write,
    554 - 16 * write + 974 * (1 - expand),
    w,
    (w * 894) / 1590,
    0.16 - 0.23 * write,
    0.035,
    0.037 - 0.052 * write,
  );
  const request = t - 8.24;
  if (request < 0) return;
  const open = smooth(request / 0.64);
  const answer = smooth((request - 0.92) / 0.64);
  rect(0, 0, W, H, 'rgba(3,2,11,' + open * 0.8 + ')');
  move(960, 540, -0.017 + 0.005 * (t - 3), 0.965 + 0.013 * (t - 3));
  c.save();
  c.translate(1480 * (1 - open), 88 - 318 * answer);
  rect(-295, -186, 1060, 194, '#484582', 55);
  font(96, 590, -0.035);
  c.fillStyle = white;
  c.fillText('Draft our launch plan', -229, -59);
  c.restore();

  const icon = logo('copilot');
  const typing = smooth((request - 0.34) / 0.4);
  c.globalAlpha = typing;
  if (icon.width) c.drawImage(icon, -760, 182 - 300 * answer, 126, 126);
  if (answer < 1) {
    c.globalAlpha = typing * (1 - answer);
    for (let i = 0; i < 3; i++)
      dot(-545 + 80 * i, 243 - 32 * Math.max(0, sin((request - i * 0.22) * 6)), 21, '#b9b2ff');
  }
  if (!answer) return;
  c.globalAlpha = answer;
  font(75, 730, -0.025);
  c.fillStyle = white;
  c.fillText('Copilot', -596, -28);
  c.translate(0, 188 * (1 - answer));
  rect(-755, 56, 1380, 358, '#726e91', 44);
  clip(-751, 60, 1372, 350, 40);
  image(frame('draft', 26 * clamp((t - 10.03) / 1.52)), -751, 60, 1372, 350);
}

function throughLens(t) {
  // Start the demo inside the right lens and carry it through the reveal.
  const travel = clamp((t - 2.85) / 0.83);
  const dive = smooth(travel);
  const lensX = 1190 + 94 * travel,
    lensY = 578 - 70 * travel;
  const x = mix(lensX + 493 + 54 * smooth(t - 2), 960, dive),
    y = mix(lensY, 540, dive);
  const scale = 1 + 3.5 * dive;
  if (dive < 1) {
    c.save();
    c.globalAlpha = smooth((t - 1.89) / 0.34);
    rect(0, 0, W, H, '#000');
    move(x, y, 0, scale);
    c.translate(-lensX, -lensY);
    image(frame('headset', 4 + (t - 1.89) * 6));
    c.restore();
  }
  if (t < 2.85) return;
  c.save();
  if (dive < 1) {
    c.beginPath();
    const radius = (168 + 94 * travel) * scale;
    c.arc(x, y, radius, 0, tau);
    c.clip();
    c.globalAlpha = smooth(travel / 0.4);
    move(x, y, 0, Math.min(1, radius / 510));
    c.translate(-960, -540);
  }
  // Let the hand reach the green handle as the lens clears the frame.
  const drag = Math.max(0, t - 3.68);
  const frameNumber = Math.round(6 * (t - 2.85) + 23 * drag);
  image(frame('lesson', frameNumber), 0, 0, W, H, 1.55 + 0.04 * drag, 0.65, 1);
  rect(0, 0, W, H, '#0907122e');
  c.restore();
}

function holos(b, inset = 0) {
  const t = b - holosStart;
  if (t < 2.23) {
    rect(0, 0, W, H, '#060616');
    image(frame('workshop', Math.round((t + 0.55) * 25)), 744, 0, 1248, H, 1.04, 0.7);
    dim(268, 0, 0.65);
    dim(780, H, 0.75);
  }
  if (t >= 1.89 && b < gripStart) throughLens(t);
  if (t < titleHold + 0.44) {
    const shade = c.createLinearGradient(0, 0, W, 0);
    shade.addColorStop(0, '#060616ef');
    shade.addColorStop(0.4, '#060616');
    shade.addColorStop(0.49, '#090822da');
    shade.addColorStop(0.605, '#100e2926');
    shade.addColorStop(1, '#0b0a205c');
    c.save();
    c.globalAlpha = 1 - smooth((t - titleHold) / 0.44);
    rect(0, 0, W, H, shade);
    mark('Holos', 111 + inset, 414, 862, 244, (t + 0.55) / 0.55);
    c.restore();
  }
  if (b < gripStart) return;
  // Cut from the enlarged diagram to the same task in the workshop.
  const a = b - awardStart;
  const reveal = smooth(a / 0.58);
  const grip = Math.min(b, awardStart) - gripStart + Math.max(0, a) / 3;
  const zoom = mix(1.17, 1.03, smooth(grip / (awardStart - gripStart)));
  image(frame('hands', Math.round(grip * 25)), 0, 0, W, H, zoom, 0.52, 0.73);
  rect(0, 0, W, H, '#09071227');
  if (a < 0) return;
  rect(0, 0, W, H, 'rgba(4,8,16,' + 0.58 * reveal + ')');
  const award = frame('award', 0);
  const w = 1510 + 32 * a;
  if (award.width)
    glass(
      c,
      award,
      960,
      538 + 930 * (1 - reveal),
      w,
      (w * 1110) / 2150,
      0.19 - 0.11 * a,
      -0.05,
      0.047 - 0.033 * a,
    );
}

function phone(name, n, x, y, width, yaw, roll) {
  const img = frame(name, Math.round(n));
  if (img.width) glass(c, img, x, y, width, width * 1.79, yaw, 0.035, roll, true);
}

function press(t) {
  const fade = 1 - smooth((t - pressEnd) / 0.48);
  if (!fade) return;
  c.save();
  c.globalAlpha = fade * out((t + 0.09) / 0.44);
  dim(373, 720, 0.94);
  const marks = [
    ['nyt', 230, 674, 987],
    ['BBC', 1308, 674, 388],
    ['fast', 225, 875, 685],
    ['Digital_Trends', 1010, 875, 685],
  ];
  for (const [i, [name, x, y, width]] of marks.entries()) {
    const img = logo(name);
    if (!img.width) continue;
    const rise = out((t + 0.09 - 0.07 * i) / 0.4);
    c.globalAlpha = fade * rise;
    c.drawImage(
      img,
      x,
      y - (width * img.height) / img.width / 2 + 110 * (1 - rise),
      width,
      (width * img.height) / img.width,
    );
  }
  c.restore();
}

// The live till hits zero on the kick. Keep its confetti moving into the gallery.
function charge(b) {
  const count = 40 * clamp((b - chargeStart) / (43 - chargeStart));
  const confetti = 79 * clamp((b - 43) / 3.84);
  image(frame('charge', 36 + Math.round(count + confetti)));
}

function shopBackground() {
  rect(0, 0, W, H, '#0b0809');
  glow(1070, 1050, 1360, '#dc4111');
  glow(982, 1234, 904, '#ff9b43');
}

function checkoutPhone(focus, swipe, x, y) {
  const width = mix(562, 1540 + 165 * swipe, focus);
  phone('order', 4 + 50 * swipe, mix(x, 960, focus), mix(y, 103 - 55 * swipe, focus),
    width, 0.42 - 0.45 * focus, 0.2 - 0.23 * focus);
}

// Expand the app's charge screen from the slider's release point.
function revealCharge(progress, paint) {
  c.save();
  c.beginPath();
  c.arc(1570, 690, 1760 * smooth(progress), 0, tau);
  c.clip();
  paint();
  c.restore();
}

function fakehaul(b, inset = 0) {
  if (b >= chargeStart + 0.49) return charge(b);
  const t = b - shopStart;
  const open = smooth((t - pressEnd) / 0.72);
  const focus = smooth((b - 40.96) / 0.7);
  const fan = out((t + 0.43) / 1.16);
  const y = 1060 - 440 * open + 1320 * (1 - fan);
  const x = 960 + 92 * sin(t * 0.96) - 1360 * focus;
  const gap = 588 * fan + 102 * open;

  shopBackground();
  mark('FakeHaul', 118, 97 + inset - 510 * open, 1624, 313, (t + 0.6) / 0.6);
  if (focus < 1) {
    phone('store', 77 * clamp(t / 4.3), x - gap, y + 89, 558, -0.43, -0.2);
    phone('product', 129 * clamp((t - 0.3) / 4.32), x, y - 139 * open,
      698 + 173 * open, -0.4 + 0.1 * t, 0.09 - 0.19 * open);
  }
  checkoutPhone(focus, clamp((b - 41.48) / 0.6), x + gap, y + 68);
  if (b > chargeStart) revealCharge((b - chargeStart) / 0.49, () => charge(b));
  press(t);
}

// The storefront passes the camera at t=0. Both sides of the loop share this move.
function storefront(t, slide) {
  const pan = smooth((t + 1.32) / 1.56) + smooth((t + 0.24) / 1.56);
  const open = t + 4.58;
  const close = smooth((open - 1.09) / 0.64);
  const burst = smooth((open - 1.76) / 0.71);
  const wide = smooth((t + 1.83) / 0.95);
  const wheel = smooth((t - 0.58) / 0.87);
  const prize = smooth((t - 2.01) / 0.72);
  const gap = 688 + 1100 * (1 - wide + wheel);
  const x = 960 + gap * (1 - pan);
  const side = (offset) => Math.exp(-((offset / 530) ** 2));

  if (x - gap > -500) {
    const near = side(x - gap - 960);
    const width = mix(1060 + 495 * close - 750 * burst, 533 + 130 * near, wide);
    const y = mix(255 + 164 * close + 195 * burst, 640 - 30 * near, wide);
    const rip = 20 + 86 * clamp(open / 1.26);
    const fly = 84 * clamp((open - 1.26) / 1.03) + 47 * clamp((open - 2.29) / 1.54);
    phone('demo-unbox', rip + fly, x - gap, y, width,
      mix(-0.22 + 0.44 * close - 0.31 * burst, -0.39 * (1 - near), wide),
      mix(-0.06 + 0.13 * close - 0.1 * burst, -0.13 * (1 - near), wide));
  }
  if (x > -500 && x < 2420) {
    const near = side(x - 960);
    phone('demo-store', 90 * clamp((t + 0.4) / 1.07), x, 670 - 38 * near,
      521 + 142 * near, (x - 960) / 1780, (x - 960) / 5420);
  }
  if (x + gap < 2420) {
    const near = side(x + gap - 960);
    const width = 533 + 130 * near + 716 * wheel + 200 * prize;
    const spin = 42 + 217 * clamp((t - 0.9) / 1.41) + 75 * clamp((t - 2.31) / 1.18);
    phone('demo-spin', spin, x + gap - 1900 * slide,
      630 - 90 * wheel - 668 * prize, width, 0.42 * (1 - near) - 0.2 * wheel + 0.26 * prize - 0.6 * slide,
      0.13 * (1 - near) - 0.08 * wheel + 0.1 * prize - 0.16 * slide);
  }
  // Hold the mastheads across the join, then clear the wheel before it spins.
  if (t > -1.46) press((t + 1.4) * 1.8);
}

function shopping(t) {
  shopBackground();
  glow(960 + 670 * sin(0.96 * t), 634, 1050, '#ff580036');
  if (t < 0) {
    c.globalAlpha = smooth(-t / 1.5);
    glow(860 + 236 * sin(t * 2), 430, 1100, '#a442c669');
    c.globalAlpha = 1;
  }
  const enter = smooth((t - 3.18) / 0.86);
  if (enter < 1) storefront(t, enter);
  if (!enter) return;

  const add = smooth((t - 4.15) / 0.91);
  const cart = smooth((t - 5.13) / 0.8);
  const order = smooth((t - 6.32) / 0.83);
  const swipe = clamp((t - 7.16) / 0.8);
  if (cart < 1) {
    const x = 960 + 1740 * (1 - enter) - 1630 * cart;
    phone('demo-product', 131 * clamp((t - 3.64) / 1.95), x, 810 - 805 * add, 1136 + 119 * add,
      0.65 - 0.83 * enter + 0.34 * add - 0.78 * cart, 0.21 - 0.26 * enter + 0.12 * add - 0.23 * cart);
  }
  if (cart > 0 && order < 1) {
    const scroll = smooth((t - 5.92) / 0.64);
    phone('demo-cart', 69 * clamp((t - 5.56) / 1.25), 960 + 1560 * (1 - cart) - 1760 * order,
      809 - 408 * scroll, 974, 0.54 - 0.62 * cart - 0.4 * order, 0.17 - 0.24 * cart - 0.09 * order);
  }
  if (order > 0)
    phone('demo-order', 55 * swipe, 960 + 1810 * (1 - order), 374 - 236 * order - 96 * swipe,
      1230 + 337 * order + 164 * swipe, 0.46 - 0.62 * order + 0.22 * swipe, 0.18 - 0.23 * order + 0.08 * swipe);
}

function checkoutDemo(t) {
  const paid = () => {
    const n = 79 + 168 * clamp((t - 7.98) / 2.79);
    image(frame('demo-order', Math.round(n)), 0, 0, W, H, 1, 0.5, 0.36 + 0.07 * smooth((n - 159) / 36));
  };
  const parcel = () => shopping(t - 15);
  if (t < 8.22) {
    shopping(t);
    if (t > 7.89) revealCharge((t - 7.89) / 0.33, paid);
  } else if (t < 10.32) paid();
  else if (t < 10.78) push((t - 10.32) / 0.46, 0, H, paid, parcel);
  else parcel();
}

// The footage travels less than the wipe. Keep the title inside the leading edge.
function push(progress, dx, dy, outgoing, incoming) {
  const p = smooth(progress);
  c.save();
  c.translate(-0.32 * dx * p, -0.32 * dy * p);
  outgoing();
  c.restore();
  c.save();
  clip(dx * (1 - p), dy * (1 - p), W, H);
  const drift = 0.36;
  c.translate(drift * dx * (1 - p), drift * dy * (1 - p));
  incoming((1 - drift) * (dx + dy) * (1 - p));
  c.restore();
}

function showreel(b) {
  c.save();
  if (b < galleryEnd || b >= galleryStart) wall(b >= galleryStart ? b - 48 : b);
  else if (b < 11.44) copilot(b);
  else if (b < 12) {
    push(
      (b - 11.44) / 0.56,
      0,
      H,
      () => copilot(b),
      (inset) => mesh(b, inset),
    );
  } else if (b < holosStart - 0.55) mesh(b);
  else if (b < holosStart) {
    push(
      (b - holosStart + 0.55) / 0.55,
      W,
      0,
      () => mesh(b),
      (inset) => holos(b, inset),
    );
  } else if (b < shopStart - 0.6) holos(b);
  else if (b < shopStart) {
    push(
      (b - shopStart + 0.6) / 0.6,
      0,
      H,
      () => holos(b),
      (inset) => fakehaul(b, inset),
    );
  } else fakehaul(b);
  c.restore();

  if (b >= captionStart && b < captionEnd) {
    highlight(b - captionStart, captionEnd - captionStart, 'Shown by ', 'Satya Nadella', ' at Ignite');
  }
}
function draw(time) {
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  if (demo) {
    c.save();
    checkoutDemo(time);
    c.restore();
  } else showreel(time);
}

async function render(time) {
  draw(time);
  if (pending.length) {
    await Promise.all(pending.splice(0));
    draw(time);
  }
}

// Half a frame of centred exposure. Fast wipes need more samples to keep letter edges continuous.
const shutter = document.createElement('canvas');
shutter.width = canvas.width;
shutter.height = canvas.height;
const exposure = shutter.getContext('2d', { alpha: false });
const cameraMoves = demo ? [
  [-0.1, 1.45, 3], [2.01, 2.73, 3], [3.18, 4.04, 5], [4.15, 5.06, 3], [5.13, 5.93, 5],
  [6.32, 7.15, 5], [7.89, 8.22], [10.32, 10.78], [11.51, 12.89, 3], [13.17, 15.1, 3],
] : [
  [0.12, galleryEnd], [4.08, 4.64, 17], [8.24, 8.88, 25], [9.16, 9.8],
  [11.44, 12, 21], [spaceStart, stageEnd, 17], [spaceCut - 0.6, spaceCut + 0.6], [24.25, holosStart, 33],
  [27.65, 28.48, 15],
  [awardStart, 34.56, 17], [36.2, shopStart, 21], [40.36, 41.66, 13],
  [chargeStart, chargeStart + 0.49], [pullStart, 47.7],
];

window.__seek = async (seconds) => {
  const time = demo ? seconds % 15 : (seconds / beat + 1e-8) % 48;
  const motion = cameraMoves.find(([start, end]) => time > start && time < end);
  if (motion) {
    const [, , samples = 9] = motion;
    const exposureTime = demo ? 1 / 120 : 0.02;
    for (let i = 0; i < samples; i++) {
      await render(time + (i / (samples - 1) - 0.5) * exposureTime);
      exposure.globalAlpha = 1 / (i + 1);
      exposure.drawImage(canvas, 0, 0);
    }
    c.drawImage(shutter, 0, 0, W, H);
  } else {
    await render(time);
  }
  while (cache.size > 60) cache.delete(cache.keys().next().value);
};
Promise.all([590, 730, 900].map((w) => document.fonts.load(w + ' 220px Archivo'))).then(() => {
  window.__ready = true;
});
