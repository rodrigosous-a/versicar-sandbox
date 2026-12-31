// The home page hero: a map of Europe with cars driving the motorways to Portugal, one at a time.
// The plate that ends the headline runs through what happens to a car on the way: first with a foreign plate, then a Portuguese one.
import { COLS, ROWS, LAND, PLACES, ROADS } from './map-data.js';

const box = document.querySelector('[data-map]');
const canvas = box.querySelector('canvas');
const ctx = canvas.getContext('2d');
const plate = document.querySelector('[data-word]');
const band = plate.querySelector('.plate__c');
const word = plate.querySelector('.plate__t');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const SPEED = 9; // map units per second
const RING = 0.8; // seconds a ring lasts when a car arrives
const WORDS = [['D', 'da verificação.'], ['D', 'do transporte.'], ['P', 'da legalização.'], ['P', 'da entrega.'], ['P', 'do resto.']];
const WORD_TIME = 1.9;
const WORD_START = 1.8; // the headline is read once, whole, before it changes
const DRAW_AT = 0.9, DRAW = 1.3; // the intro: the roads draw themselves to Portugal, then the first car sets off

const WHITE = '255,255,255', CYAN = '61,212,232';
const clamp = (n) => Math.min(1, Math.max(0, n));

// Each place has one direction, from where its roads come from to where they go. Every road through it takes that
// direction, so roads join like slip roads and lie exactly on each other afterwards.
const [HX, HY] = PLACES.P;
const heading = new Map();
for (const places of ROADS) places.forEach((p, i) => {
  const h = heading.get(String(p)) || { from: new Map(), p, to: places[i + 1] || p };
  if (i) h.from.set(String(places[i - 1]), places[i - 1]);
  heading.set(String(p), h);
});
const direction = (p) => {
  const { from, to } = heading.get(String(p)), back = from.size ? [...from.values()] : [p];
  const x = to[0] - back.reduce((n, q) => n + q[0], 0) / back.length, y = to[1] - back.reduce((n, q) => n + q[1], 0) / back.length;
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
// The line is measured, so a car keeps one speed all the way.
const roads = ROADS.map((places) => {
  const line = [[...places[0], 0]];
  for (let i = 0; i < places.length - 1; i++) {
    const [a, b] = [places[i], places[i + 1]], far = Math.hypot(b[0] - a[0], b[1] - a[1]), [m, n] = [direction(a), direction(b)];
    for (let s = 1; s <= 24; s++) {
      const u = s / 24, h = u * u * (3 - 2 * u);
      const at = (k) => a[k] * (1 - h) + b[k] * h + far * (m[k] * u * (1 - u) ** 2 - n[k] * u * u * (1 - u));
      const [x, y] = [at(0), at(1)], last = line[line.length - 1];
      line.push([x, y, last[2] + Math.hypot(x - last[0], y - last[1])]);
    }
  }
  const length = line[line.length - 1][2];
  return { line, length, time: length / SPEED };
});

// The land is drawn once per size, behind everything that moves. Its edges fade in CSS.
const rows = ROWS;
const back = document.createElement('canvas');
const shapes = LAND.map(([k, path]) => [k, new Path2D(path)]);
const LOOK = { '': [`rgba(${WHITE},.05)`, `rgba(${WHITE},.2)`], from: [`rgba(${WHITE},.13)`, `rgba(${WHITE},.6)`], P: [`rgba(${CYAN},.42)`, `rgb(${CYAN})`] };
function land() {
  back.width = canvas.width;
  back.height = canvas.height;
  const on = back.getContext('2d'), k = back.width / COLS, px = COLS / box.clientWidth; // one CSS pixel, in map units
  on.scale(k, k);
  on.lineJoin = 'round';
  for (const kind of ['', 'from', 'P']) {
    for (const [letter, shape] of shapes) {
      if ((letter === 'P' ? 'P' : letter ? 'from' : '') !== kind) continue;
      [on.fillStyle, on.strokeStyle] = LOOK[kind];
      on.lineWidth = px * (kind ? 1.25 : 1);
      on.shadowColor = kind === 'P' ? `rgba(${CYAN},.9)` : 'transparent';
      on.shadowBlur = kind === 'P' ? k * 1.6 : 0;
      on.fill(shape);
      on.stroke(shape);
    }
  }
}

// Where a car is after that much road.
function along({ line, length }, dist) {
  const d = Math.min(length, Math.max(0, dist));
  let lo = 0, hi = line.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (line[mid][2] <= d) lo = mid; else hi = mid; }
  const [a, b] = [line[lo], line[hi]], u = (d - a[2]) / (b[2] - a[2] || 1);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}

// One car at a time: the next sets off as the last one arrives, and each comes from another part of the map.
// The order skips through the list, and the clock goes round it.
let clock = 0;
const trips = roads.map((_, n) => {
  const road = roads[(n * 5) % roads.length], start = clock;
  clock += road.time;
  return { road, start };
});
const ROUND = clock;

let unit = 0;
function size() {
  const w = box.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
  unit = w / COLS;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(unit * rows * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  land();
  for (const el of box.querySelectorAll('[data-place]')) {
    const [x, y] = PLACES[el.dataset.place];
    el.style.left = `${(x / COLS) * 100}%`;
    el.style.top = `${(y / rows) * 100}%`;
  }
}

const disc = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(x * unit, y * unit, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); };

// All roads in one stroke, so the parts they share are not drawn twice. `upTo` is how much of each road is there.
function pave(style, width, upTo) {
  ctx.beginPath();
  for (const road of roads) {
    const end = road.length * upTo;
    ctx.moveTo(road.line[0][0] * unit, road.line[0][1] * unit);
    for (const [x, y, at] of road.line) { if (at > end) break; ctx.lineTo(x * unit, y * unit); }
    const [x, y] = along(road, end);
    ctx.lineTo(x * unit, y * unit);
  }
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.stroke();
}

// A car from above: a cyan trail behind it, white body, dark windscreen and rear window.
const TRAIL = 5, PIECES = 8;
function car(road, dist) {
  const [x, y] = along(road, dist), [ax, ay] = along(road, dist + 0.6), [bx, by] = along(road, dist - 0.6);
  const show = Math.min(clamp(dist / 2), clamp((road.length - dist) / 1.5));
  const l = Math.max(15, unit * 1.9), w = l * 0.5;
  ctx.lineCap = 'butt';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < PIECES; i++) {
    const [fx, fy] = along(road, dist - TRAIL + (i * TRAIL) / PIECES), [tx, ty] = along(road, dist - TRAIL + ((i + 1) * TRAIL) / PIECES);
    ctx.beginPath();
    ctx.moveTo(fx * unit, fy * unit);
    ctx.lineTo(tx * unit, ty * unit);
    ctx.strokeStyle = `rgba(${CYAN},${((show * (i + 1)) / PIECES).toFixed(3)})`;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x * unit, y * unit);
  ctx.rotate(Math.atan2(ay - by, ax - bx));
  ctx.globalAlpha = show;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(-l / 2, -w / 2, l, w, w * 0.42);
  ctx.fill();
  ctx.fillStyle = '#0c2b35';
  ctx.fillRect(l * 0.08, -w * 0.32, l * 0.14, w * 0.64);
  ctx.fillRect(-l * 0.32, -w * 0.3, l * 0.1, w * 0.6);
  ctx.restore();
}

function draw(t) {
  const now = Math.max(0, t) % ROUND, trip = trips.findLast((n) => n.start <= now), gone = now - trip.start;
  const drawn = 1 - (1 - clamp((t + DRAW) / DRAW)) ** 3;
  const ring = t > trips[0].road.time && gone < RING ? gone / RING : null; // the car before this one has just arrived

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(back, 0, 0, box.clientWidth, unit * rows);
  if (drawn) pave(`rgba(${CYAN},.16)`, 7, drawn); // the glow of the road, then the road
  if (drawn) pave(`rgba(${CYAN},.95)`, 1.75, drawn);
  for (const { line: [[x, y]] } of roads) disc(x, y, 3, '#fff');
  if (ring !== null) {
    ctx.beginPath();
    ctx.arc(HX * unit, HY * unit, 6 + (Math.min(26, HX * unit - 1) - 6) * (1 - (1 - ring) ** 3), 0, 7);
    ctx.strokeStyle = `rgba(${CYAN},${(0.6 * (1 - ring)).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (t >= 0) car(trip.road, gone * SPEED);
  if (drawn > 0.97) disc(HX, HY, 6.5, `rgb(${CYAN})`);
}

// The old words leave upwards as the new ones come up from below, both clipped by the plate. The band changes country with them.
function say([code, text]) {
  if (word.dataset.now === text) return;
  word.dataset.now = text;
  band.textContent = code;
  band.classList.toggle('plate__c--eu', code !== 'P');
  const from = word.offsetWidth, next = document.createElement('span');
  next.textContent = text;
  const ease = 'cubic-bezier(.23, 1, .32, 1)';
  for (const old of word.children) {
    old.style.position = 'absolute'; // it keeps its place while the plate takes the width of the new words
    old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { duration: 240, easing: ease, fill: 'forwards' })
      .finished.then(() => old.remove(), () => {});
  }
  word.append(next);
  word.animate([{ width: `${from}px` }, { width: `${word.offsetWidth}px` }], { duration: 360, easing: ease });
  next.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: ease });
}

// The clock starts before zero, with the intro. At zero the first car sets off.
const BEGIN = -(DRAW_AT + DRAW), STILL = trips[0].road.time * 0.4;
let t = BEGIN, last = 0, frame = 0, visible = true;

function tick(now) {
  t += Math.min(0.05, (now - last) / 1000);
  last = now;
  const w = Math.floor((t - WORD_START) / WORD_TIME);
  if (w >= 0) say(WORDS[w % WORDS.length]);
  draw(t);
  frame = requestAnimationFrame(tick);
}
function run() {
  cancelAnimationFrame(frame);
  if (still.matches) {
    // No motion: the car stands where it is, and the headline reads as written.
    word.replaceChildren(Object.assign(document.createElement('span'), { textContent: 'do resto.' }));
    delete word.dataset.now;
    band.textContent = 'P';
    band.classList.remove('plate__c--eu');
    t = STILL;
    draw(t);
    return;
  }
  if (!visible || document.hidden) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

new ResizeObserver(() => { size(); draw(t); }).observe(box);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(box);
document.addEventListener('visibilitychange', run);
still.addEventListener('change', run);
