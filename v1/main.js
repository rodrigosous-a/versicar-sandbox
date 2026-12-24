// Landing page behaviour: phone menu, header line on scroll, and the static dotted line art.

const header = document.querySelector('[data-top]');
const toggle = document.querySelector('[data-menu-toggle]');
const menu = document.querySelector('[data-menu]');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  if (open) {
    menu.hidden = false;
    requestAnimationFrame(() => menu.setAttribute('data-open', ''));
  } else {
    menu.removeAttribute('data-open');
    setTimeout(() => { if (!menu.hasAttribute('data-open')) menu.hidden = true; }, 150);
  }
}
toggle.addEventListener('click', () => setMenu(menu.hidden || !menu.hasAttribute('data-open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); }
});
matchMedia('(min-width: 64.0625rem)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

const onScroll = () => header.toggleAttribute('data-scrolled', scrollY > 4);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Dotted line art, drawn once per size. "wave": a curved sheet of dots rising to the right.
// "floor": a perspective grid fading into the corner of a black panel. No animation.
const ACCENT = [17, 176, 198];
function draw(canvas) {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const kind = canvas.dataset.dots;
  const ink = kind === 'floor' ? [242, 242, 243] : [11, 11, 12];

  if (kind === 'wave') {
    const rows = 28, cols = Math.round(w / 5);
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1);
      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1);
        const y = h * (0.92 - 0.75 * Math.pow(u, 0.7)) + t * h * 0.5 * (1 - u * 0.85);
        if (y < 0 || y > h) continue;
        const a = (0.10 + 0.35 * (1 - t)) * (0.35 + 0.65 * u);
        const col = r % 6 === 2 ? ACCENT : ink;
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${col === ACCENT ? a * 1.6 : a * 0.55})`;
        ctx.fillRect(u * w, y, 1.2, 1.2);
      }
    }
  } else {
    const vx = w * 1.05, vy = h * 0.35, lines = 26, steps = 60;
    for (let i = 0; i < lines; i++) {
      const sx = w * 0.15 + (i / (lines - 1)) * w * 1.1;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const x = sx + (vx - sx) * t, y = h + (vy - h) * t;
        const a = 0.28 * (1 - t) * (x / w);
        const col = i % 7 === 3 ? ACCENT : ink;
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${col === ACCENT ? a * 2 : a})`;
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }
  }
}
const canvases = document.querySelectorAll('canvas[data-dots]');
const ro = new ResizeObserver((entries) => entries.forEach((e) => draw(e.target)));
canvases.forEach((c) => ro.observe(c));
// Pages that add canvases later (the car list) register them here.
window.observeDots = (canvas) => ro.observe(canvas);
