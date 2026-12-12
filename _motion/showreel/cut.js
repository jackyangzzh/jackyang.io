// 48 beats at 144 BPM. Every cue is in beats, including the score.
'use strict';
const canvas = document.querySelector('canvas');
const query = new URLSearchParams(location.search);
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
const lessonStart = 30.96;
const lessonOpen = lessonStart + 0.48;
const shopStart = 36.8;
const pressEnd = 0.52 + titleHold;
const galleryStart = 44.04;
const receiptStart = 43.6;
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
      return receipt(t + 48 - receiptStart);
    case 'meeting':
      return image(frame('call', 91 * n), 0, 0, W, H, 1.19, 0.5, 0.56);
    case 'grip':
      return image(frame('grab', 8 + 68 * n), 0, 0, W, H, 1.39, 0.56, 0.4);
    case 'visor':
      return image(frame('vr', 42 * n), 0, 0, W, H, 1.64, 1, 0.33);
    case 'checkout':
      return image(frame('cart', 67 * n), 0, 0, W, H, 1.04, 0.5, 0.66);
    case 'tree':
      return image(frame('studio', 49 * n), 0, 0, W, H, 1.33, 0.46, 0.08);
    case 'room':
      return image(frame('room', 10 + 71 * n), 0, 0, W, H, 1.03);
    case 'holos':
      return image(frame('objects', 58 * n), 0, 0, W, H, 1.1);
    case 'gallery':
      return image(frame('grid', 61 * n), 0, 0, W, H);
  }
}

const rows = [
  ['room', 'suits', 'grip', 'sunset', 'tree', 'checkout', 'avatar'],
  ['tree', 'zero', 'avatar', 'copilot', 'visor', 'meeting', 'room'],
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
      if (name === 'avatar' && row === 1) {
        const img = frame('avatars', 23 + Math.max(0, t + 4) * 5);
        if (img.width) c.drawImage(img, 52, 214, 667, 749, 960, 0, 960, 1080);
        if (img.width) c.drawImage(img, 946, 167, 859, 440, 0, 0, 947, 531);
        if (img.width) c.drawImage(img, 946, 610, 859, 385, 0, 548, 947, 532);
      } else tile(name, t);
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

function library(progress) {
  // Push into the fully loaded collection. Keep the fourth card centred
  // on the point where the lesson opens, despite the recorded head bob.
  const img = frame('library', 0);
  const width = 876 - 116 * progress;
  const x = 710 - width * 1124 / W;
  const y = 436 - width * 642 / W;
  if (img.width) c.drawImage(img, x, y, width, width * H / W, 0, 0, W, H);
}

function collection(t) {
  // Carry the library push through the right lens until it fills the frame.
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
    image(frame('headset', Math.max(0, (t - 2) * 17)));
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
  library(clamp((t - 3.15) / (lessonOpen - holosStart - 3.15)));
  rect(0, 0, W, H, '#0907122e');
  c.restore();
}

function holos(b, inset = 0) {
  const t = b - holosStart;
  const lesson = b - lessonStart;
  if (t < 2.23) {
    // Frame the two hands over the headset lenses.
    rect(0, 0, W, H, '#060616');
    image(frame('hands', Math.round((t + 0.55) * 25)), 768, 0, 1376, H);
    dim(268, 0, 0.65);
    dim(780, H, 0.75);
  }
  if (t >= 1.89 && b < lessonOpen) collection(t);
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
  if (lesson < 0) return;
  // Follow the same hand from the Collection into the award reveal.
  const a = t - 9.18;
  const reveal = smooth(a / 0.58);
  const open = smooth(lesson / (lessonOpen - lessonStart));
  c.save();
  if (open < 1) {
    const w = mix(220, W, open),
      h = mix(218, H, open);
    clip(960 + 164 * (1 - open) - w / 2, 540 + 102 * (1 - open) - h / 2, w, h, 38 * (1 - open));
    c.globalAlpha = out(open);
  }
  const zoom = mix(1.43 + 0.05 * lesson, 1.04, reveal);
  image(frame('lesson', Math.round(lesson * 25)), 0, 0, W, H, zoom, 0.65, 1);
  rect(0, 0, W, H, '#09071235');
  c.restore();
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

// Preserve the original photography and sticker colours while grading the app.
function shop(img) {
  plate.width = 608;
  plate.height = 1080;
  if (!img.width) return;
  surface.translate(304, 540);
  surface.save();
  surface.filter = 'invert(1) hue-rotate(180deg) contrast(.88)';
  surface.drawImage(img, -304, -540);
  surface.restore();
  surface.beginPath();
  surface.roundRect(-202, -251, 382, 246, [23, 23, 0, 0]);
  for (const [x, y, w, angle] of [
    [-163, -204, 170, -0.14],
    [136, -222, 171, 0.11],
    [83, -30, 305, -0.085],
  ]) {
    surface.save();
    surface.translate(x, y);
    surface.rotate(angle);
    surface.roundRect(-w / 2, -23, w, 46, 8);
    surface.restore();
  }
  surface.clip();
  surface.drawImage(img, -304, -540);
}

function phone(name, n, x, y, w, yaw, roll) {
  const img = frame(name, n);
  if (!img.width) return;
  if (name === 'shop') shop(img);
  else texture(img, 0, 0, 608, 1080);
  surface.resetTransform();
  surface.fillStyle = '#080809';
  surface.beginPath();
  surface.roundRect(233, 17, 142, 37, 19);
  surface.fill();
  glass(c, plate, x, y, w, w * 1.87, yaw, 0.055, roll, true);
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

function receipt(t) {
  // Sample one stamp per master frame during the wipe, then hold its first landing.
  image(frame('receipt', Math.min(15, 3 + Math.round(t * 25) / 2)));
}

function fakehaul(b, inset = 0) {
  const t = b - shopStart;
  rect(0, 0, W, H, '#0b0809');
  glow(1070, 1050, 1360, '#dc4111');
  glow(982, 1234, 904, '#ff9b43');
  const open = smooth((t - pressEnd) / 0.72);
  const pay = smooth((t - 4.96) / 0.62);
  mark('FakeHaul', 118, 97 + inset - 510 * open, 1624, 313, (t + 0.6) / 0.6);
  const fan = out((t + 0.43) / 1.16);
  const y = 1060 - 428 * open + 1320 * (1 - fan);
  const d = 568 * fan + 200 * open + 730 * pay;
  if (pay < 1) {
    phone('search', Math.max(0, t * 8), 960 - d, y + 89, 536, -0.43 + 0.12 * open, -0.21 - 0.09 * open);
    phone(
      'shop',
      10 + 8 * smooth((t - 0.75) / 2.6),
      960 + d,
      y + 68,
      558,
      0.43 - 0.18 * open,
      0.19 + 0.085 * open,
    );
  }
  const arrival = out((t + 0.55) / 1.03);
  const x = 960 + 112 * sin(t * 0.96) * (1 - pay);
  const cy = 1100 + 1030 * (1 - arrival) - 631 * open - 66 * pay;
  const width = 656 + 235 * open + 219 * pay;
  const angle = -0.47 + 0.09 * Math.min(t, 6.84);
  const roll = 0.09 - 0.17 * open + 0.08 * pay;
  // Follow the checkout panel up, then cut past the coupon animation.
  if (t < 5.54) phone('select', 8 + 37 * clamp((t - 4.08) / 1.46), x, cy, width, angle, roll);
  else if (t < 5.7) phone('cart', (t - 5.54) * 12.5, x, cy, width, angle, roll);
  else phone('cart', 29 + 42 * clamp((t - 5.7) / 1.14), x, cy, width, angle, roll);
  if (b > receiptStart) {
    // Open the receipt from the end of the payment slider.
    const elapsed = b - receiptStart;
    c.save();
    c.beginPath();
    c.arc(1248, 766, 1490 * smooth(elapsed / (galleryStart - receiptStart)), 0, tau);
    c.clip();
    receipt(elapsed);
    c.restore();
  }
  press(t);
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

function draw(b) {
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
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
async function render(b) {
  draw(b);
  if (pending.length) {
    await Promise.all(pending.splice(0));
    draw(b);
  }
}

// Half a frame of centred exposure. Fast wipes need more samples to keep letter edges continuous.
const shutter = document.createElement('canvas');
shutter.width = canvas.width;
shutter.height = canvas.height;
const exposure = shutter.getContext('2d', { alpha: false });
const cameraMoves = [
  [0.12, galleryEnd], [4.08, 4.64, 17], [8.24, 8.88, 25], [9.16, 9.8],
  [11.44, 12, 21], [spaceStart, stageEnd, 17], [spaceCut - 0.6, spaceCut + 0.6], [24.25, holosStart, 33],
  [27.65, 28.48, 15], [lessonStart, lessonOpen],
  [33.98, 34.56, 17], [36.2, shopStart, 21], [40.36, 41.08],
  [receiptStart, galleryStart], [pullStart, 47.7],
];

window.__seek = async (seconds) => {
  const b = (seconds / beat + 1e-8) % 48;
  const motion = cameraMoves.find(([start, end]) => b > start && b < end);
  if (motion) {
    const [, , samples = 9] = motion;
    for (let i = 0; i < samples; i++) {
      await render(b + (i / (samples - 1) - 0.5) * 0.02);
      exposure.globalAlpha = 1 / (i + 1);
      exposure.drawImage(canvas, 0, 0);
    }
    c.drawImage(shutter, 0, 0, W, H);
  } else {
    await render(b);
  }
  while (cache.size > 60) cache.delete(cache.keys().next().value);
};
Promise.all([590, 730, 900].map((w) => document.fonts.load(w + ' 220px Archivo'))).then(() => {
  window.__ready = true;
});
