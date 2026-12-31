// Home page car browser. The rows are in the HTML; this filters them and fills the price panel.
// Without JavaScript (and on narrow screens) a row is a plain link to its car page.
const app = document.querySelector('[data-app]');
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const euro = (n) => num(n) + ' €';
const $ = (s) => app.querySelector(s);
const form = $('[data-app-form]');
const items = [...app.querySelectorAll('[data-app-list] li')];
const wide = matchMedia('(min-width: 64.0625rem)');
const PHONE_ROWS = 5;

fetch('/versicar-sandbox/v2/data/cars.json').then((r) => r.json()).then((cars) => {
  const byId = new Map(cars.map((c) => [c.id, c]));

  const select = (id) => {
    const c = byId.get(id);
    items.forEach((li) => {
      const a = li.firstElementChild;
      a.dataset.id === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    });
    const row = $(`[data-id="${id}"]`);
    $('[data-d-img]').src = c.image;
    $('[data-d-name]').textContent = c.name;
    $('[data-d-specs]').textContent = row.querySelector('span > span').textContent;
    $('[data-d-link]').href = row.href;
    const p = c.price_breakdown_eur;
    const parts = [p.base, p.isv, p.service + p.registration + p.transport];
    app.querySelectorAll('[data-d-price] .bar i').forEach((el, i) => { el.style.width = parts[i] ? `${parts[i] / c.price_eur * 100}%` : '0'; el.hidden = !parts[i]; });
    app.querySelectorAll('[data-d-price] dd').forEach((dd, i) => { dd.textContent = euro([p.base, p.isv, p.transport, p.service, p.registration, c.price_eur][i]); });
  };

  const filter = () => {
    const f = new FormData(form);
    const max = Number(f.get('max'));
    const shown = items.filter((li) => {
      const c = byId.get(li.firstElementChild.dataset.id);
      const on = (!f.get('brand') || c.name.split(' ')[0] === f.get('brand')) && (!f.get('fuel') || c.fuel === f.get('fuel')) && c.price_eur <= max;
      li.hidden = !on;
      return on;
    });
    shown.forEach((li, i) => li.toggleAttribute('data-extra', i >= PHONE_ROWS));
    $('[data-app-max]').textContent = euro(max);
    $('[data-app-count]').textContent = shown.length === items.length ? `${items.length} de 116.428 carros` : `${shown.length} ${shown.length === 1 ? 'carro' : 'carros'}`;
    $('[data-app-list]').hidden = !shown.length;
    $('[data-app-none]').hidden = !!shown.length;
    $('[data-app-detail]').style.visibility = shown.length ? '' : 'hidden';
    // The price panel always shows a car that is in the list.
    const current = $('[aria-current="true"]');
    if (shown.length && current.parentElement.hidden) select(shown[0].firstElementChild.dataset.id);
  };

  form.addEventListener('input', filter);
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('reset', () => setTimeout(filter));
  $('[data-app-list]').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || !wide.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    select(a.dataset.id);
  });
  filter();
});
