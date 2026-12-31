const $ = (s) => document.querySelector(s);
const { pages, sizes } = await fetch('pages.json').then((r) => r.json());
const BASE = new URL('.', location.href).pathname.replace(/\/$/, '');
const VERSION = { v1: 'Versão 1', v2: 'Versão 2', v3: 'Versão 3', v4: 'Versão 4', v5: 'Versão 5', v6: 'Versão 6', v7: 'Versão 7' };
const has = (v, page) => !page.only || page.only.includes(v);
const SCREEN = { d: 'computador', p: 'telemóvel' };
const SMALL = { d: 0.4, p: 0.5 }; // small picture width / page width
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 47.99rem)');

/* ---------- Canvas ---------- */
const canvas = $('[data-canvas]');
const world = $('[data-world]');
const GAP = 120, GROUP_GAP = 480, COLUMNS = 4;
const groups = new Map();
const frames = [];
const bounds = { x: 0, y: 0, w: 0, h: 0 };

{
  let x = 0, y = 0, rowHeight = 0;
  pages.forEach((page, i) => {
    if (i && i % COLUMNS === 0) { x = 0; y += rowHeight + GROUP_GAP * 2; rowHeight = 0; }
    const group = document.createElement('section');
    group.className = 'group';
    group.innerHTML = '<h2></h2>';
    group.firstChild.textContent = page.name;
    group.setAttribute('aria-label', page.name);
    let left = 0, height = 0;
    for (const s of ['d', 'p']) for (const v in VERSION) if (has(v, page)) {
      const name = `${page.id}-${v}-${s}`;
      const [w, h] = sizes[name];
      const a = document.createElement('a');
      a.className = 'frame';
      a.href = `#/${v}/${page.id}${s === 'p' ? '/telemovel' : ''}`;
      a.draggable = false;
      a.style.cssText = `left:${left}px;top:0;width:${w}px;height:${h}px`;
      a.setAttribute('aria-label', `${page.name}, ${VERSION[v]}, ${SCREEN[s]}`);
      const label = document.createElement('span');
      label.className = 'label';
      label.dataset.v = v;
      label.textContent = VERSION[v];
      const img = new Image();
      img.alt = '';
      img.src = `shots/${name}-s.webp`;
      a.append(label, img);
      group.append(a);
      frames.push({ a, img, label, name, s, x: x + left, y, w, h, full: false });
      left += w + GAP;
      height = Math.max(height, h);
    }
    const width = left - GAP;
    group.style.cssText = `left:${x}px;top:${y}px;width:${width}px`;
    world.append(group);
    groups.set(page.id, { x, y, w: width, h: height, title: group.firstChild });
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = page.name;
    button.onclick = () => fly(fitTop(groups.get(page.id)));
    $('[data-list]').append(button);
    bounds.w = Math.max(bounds.w, x + width);
    x += width + GROUP_GAP;
    rowHeight = Math.max(rowHeight, height);
    bounds.h = Math.max(bounds.h, y + rowHeight);
  });
}

const view = { x: 0, y: 0, z: 0.1 };
const MIN = 0.015, MAX = 2;
let settle;

function draw() {
  world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.z})`;
  world.style.setProperty('--z', view.z);
  $('[data-level]').value = `${Math.max(1, Math.round(view.z * 100))}%`;
  clearTimeout(settle);
  settle = setTimeout(refine, 120);
}
// Once the view rests: sharp pictures only for what is on screen, and labels only where they fit.
function refine() {
  for (const f of frames) {
    const width = f.w * view.z;
    f.label.style.maxWidth = `${width}px`;
    f.label.style.visibility = width < 52 ? 'hidden' : '';
    const left = f.x * view.z + view.x, top = f.y * view.z + view.y;
    const seen = left < innerWidth && left + width > 0 && top < innerHeight && top + f.h * view.z > 0;
    const full = seen && view.z * devicePixelRatio > SMALL[f.s] * 1.1;
    if (full === f.full) continue;
    f.full = full;
    f.img.src = `shots/${f.name}${full ? '' : '-s'}.webp`;
  }
  for (const g of groups.values()) g.title.style.maxWidth = `${(g.w + GROUP_GAP * 0.8) * view.z}px`;
}

// The part of the window the panel leaves free.
function room() {
  const p = $('.panel').getBoundingClientRect();
  return narrow.matches ? { x: 12, y: p.bottom + 64, w: innerWidth - 24, h: innerHeight - p.bottom - 140 }
    : { x: p.right + 40, y: 88, w: innerWidth - p.right - 80, h: innerHeight - 160 };
}
function fit(box) {
  const r = room();
  const z = Math.min(r.w / box.w, r.h / box.h);
  return { z, x: r.x + (r.w - box.w * z) / 2 - box.x * z, y: r.y + (r.h - box.h * z) / 2 - box.y * z };
}
// One page: as wide as fits, starting at its top.
function fitTop(box) {
  const r = room();
  const z = Math.min(r.w / box.w, 1);
  return { z, x: r.x - box.x * z, y: r.y - box.y * z };
}
let flight;
function fly(to) {
  cancelAnimationFrame(flight);
  if (still.matches) { Object.assign(view, to); draw(); return; }
  const from = { ...view }, start = performance.now();
  // The point that stays put while zooming from one view to the other, so the path is straight on screen.
  const step = (now) => {
    const t = Math.min(1, (now - start) / 420), e = 1 - (1 - t) ** 4;
    const z = from.z * (to.z / from.z) ** e;
    const k = Math.abs(to.z - from.z) < 1e-6 ? e : (z - from.z) / (to.z - from.z);
    view.z = z; view.x = from.x + (to.x - from.x) * k; view.y = from.y + (to.y - from.y) * k;
    draw();
    if (t < 1) flight = requestAnimationFrame(step);
  };
  flight = requestAnimationFrame(step);
}
function around(px, py, factor) {
  const z = Math.min(MAX, Math.max(MIN, view.z * factor)), k = z / view.z;
  return { z, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
}
const jump = (to) => { cancelAnimationFrame(flight); Object.assign(view, to); draw(); };
const middle = () => { const r = room(); return [r.x + r.w / 2, r.y + r.h / 2]; };

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 16 : 1;
  if (e.ctrlKey || e.metaKey) jump(around(e.clientX, e.clientY, Math.exp(-Math.max(-60, Math.min(60, e.deltaY * unit)) * 0.01)));
  else {
    const [dx, dy] = e.shiftKey && !e.deltaX ? [e.deltaY, 0] : [e.deltaX, e.deltaY];
    jump({ x: view.x - dx * unit, y: view.y - dy * unit });
  }
}, { passive: false });

// Safari on a Mac reports a trackpad pinch as its own events.
let pinchStart;
const fingers = new Map();
addEventListener('gesturestart', (e) => { e.preventDefault(); pinchStart = view.z; });
addEventListener('gesturechange', (e) => { e.preventDefault(); if (!fingers.size && !$('[data-board]').inert) jump(around(e.clientX, e.clientY, (pinchStart * e.scale) / view.z)); });

let travelled = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button > 1) return;
  if (e.button === 1) e.preventDefault();
  cancelAnimationFrame(flight);
  if (!fingers.size) travelled = 0;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
addEventListener('pointermove', (e) => {
  const last = fingers.get(e.pointerId);
  if (!last) return;
  const before = [...fingers.values()].map((p) => ({ ...p }));
  travelled += Math.hypot(e.clientX - last.x, e.clientY - last.y);
  last.x = e.clientX; last.y = e.clientY;
  if (travelled < 4) return;
  canvas.classList.add('is-dragging');
  const now = [...fingers.values()];
  const mid = (p) => ({ x: p.reduce((n, q) => n + q.x, 0) / p.length, y: p.reduce((n, q) => n + q.y, 0) / p.length });
  const a = mid(before), b = mid(now);
  view.x += b.x - a.x; view.y += b.y - a.y;
  if (now.length === 2) {
    const gap = (p) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
    Object.assign(view, around(b.x, b.y, gap(now) / gap(before)));
  }
  draw();
});
const lift = (e) => { fingers.delete(e.pointerId); if (!fingers.size) canvas.classList.remove('is-dragging'); };
addEventListener('pointerup', lift);
addEventListener('pointercancel', lift);
canvas.addEventListener('dragstart', (e) => e.preventDefault());
// A drag that ends on a page must not open it.
canvas.addEventListener('click', (e) => { if (travelled >= 4 && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true);
canvas.addEventListener('focusin', (e) => {
  const f = frames.find((q) => q.a === e.target);
  canvas.scrollTo(0, 0); // the browser may scroll the hidden overflow to reach the link
  if (f && f.a.matches(':focus-visible')) fly(fitTop({ ...f, w: Math.max(f.w, 1440) }));
});
canvas.addEventListener('scroll', () => canvas.scrollTo(0, 0));

for (const b of document.querySelectorAll('[data-zoom]')) b.onclick = () =>
  fly(b.dataset.zoom === 'fit' ? fit(bounds) : around(...middle(), b.dataset.zoom === 'in' ? 1.6 : 1 / 1.6));
addEventListener('keydown', (e) => {
  if (!$('[data-viewer]').hidden) { if (e.key === 'Escape') location.hash = '#/'; return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const move = { ArrowLeft: [120, 0], ArrowRight: [-120, 0], ArrowUp: [0, 120], ArrowDown: [0, -120] }[e.key];
  if (move) { e.preventDefault(); jump({ x: view.x + move[0], y: view.y + move[1] }); }
  else if (e.key === '+' || e.key === '=') fly(around(...middle(), 1.6));
  else if (e.key === '-') fly(around(...middle(), 1 / 1.6));
  else if (e.key === '0') fly(fit(bounds));
});

/* ---------- Open page ---------- */
const viewer = $('[data-viewer]');
const stage = $('[data-stage]');
const pick = $('[data-pick]');
pick.append(...pages.map((p) => new Option(p.name, p.id)));
const now = { v: 'v7', page: 'inicio', screen: 'd', path: null };
const clean = (path) => path.replace(/\.html$|\/$/g, '') || '/';
const pageOf = (path) => pages.find((p) => clean(p.path.split('?')[0]) === clean(path.split('?')[0]))?.id;
const hash = () => `#/${now.v}/${now.page}${now.screen === 'p' ? '/telemovel' : ''}`;

function show() {
  pick.value = now.page;
  stage.dataset.screen = now.screen;
  for (const b of document.querySelectorAll('[data-v][type]')) b.setAttribute('aria-pressed', b.dataset.v === now.v);
  for (const b of document.querySelectorAll('[data-s]')) b.setAttribute('aria-pressed', b.dataset.s === now.screen);
  $('[data-new]').href = `${BASE}/${now.v}${now.path}`;
  document.title = `${pages.find((p) => p.id === now.page).name}, ${VERSION[now.v].toLowerCase()} | Site da Versicar`;
}
// A new frame each time, so the browser's back button keeps to the sandbox's own steps.
function load() {
  const frame = document.createElement('iframe');
  frame.title = `${pages.find((p) => p.id === now.page).name}, ${VERSION[now.v]}`;
  frame.src = `${BASE}/${now.v}${now.path}`;
  // Follow links clicked inside the page, so the bar always names what is open.
  frame.onload = () => {
    const at = frame.contentWindow.location;
    const [, v, path] = at.pathname.slice(BASE.length).match(/^\/(v[1-7])(\/.*)$/) || [];
    if (!v) return;
    frame.contentWindow.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) location.hash = '#/'; });
    // Other sites refuse to load inside a frame, so links to them open in a new tab.
    frame.contentDocument.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href^="http"]');
      if (a && a.origin !== location.origin) a.target = '_blank';
    }, true);
    Object.assign(now, { v, path: path + at.search, page: pageOf(path) || now.page });
    history.replaceState(null, '', hash());
    show();
  };
  stage.replaceChildren(frame);
}
let opener;
function route() {
  let [, v, page, screen] = location.hash.match(/^#\/(v[1-7])\/([\w-]+)(\/telemovel)?$/) || [];
  const target = pages.find((p) => p.id === page);
  const open = Boolean(v && target);
  if (open && !has(v, target)) v = target.only[0];
  if (open && viewer.hidden) opener = document.activeElement;
  viewer.hidden = !open;
  $('[data-board]').inert = open;
  if (!open) {
    stage.replaceChildren();
    document.title = 'Site da Versicar: sete versões';
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    return;
  }
  Object.assign(now, { v, page, screen: screen ? 'p' : 'd', path: target.path });
  show();
  load();
}
addEventListener('hashchange', route);
pick.onchange = () => { location.hash = `#/${now.v}/${pick.value}${now.screen === 'p' ? '/telemovel' : ''}`; };
// Same address in another version, so an open car stays open.
for (const b of document.querySelectorAll('[data-versions] button')) b.onclick = () => {
  if (b.dataset.v === now.v) return;
  now.v = b.dataset.v;
  if (!has(now.v, pages.find((p) => p.id === now.page))) Object.assign(now, { page: 'inicio', path: '/' });
  history.pushState(null, '', hash());
  show();
  load();
};
// Only the width changes, so the page keeps its place.
for (const b of document.querySelectorAll('[data-screens] button')) b.onclick = () => {
  now.screen = b.dataset.s;
  history.replaceState(null, '', hash());
  show();
};

jump(fitTop(narrow.matches ? groups.get('inicio') : bounds));
refine();
route();
