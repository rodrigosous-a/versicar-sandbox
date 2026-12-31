// The price panel on the home page: the final price of a real listing, split into its parts.
// The page ships with the first car written in; this adds the choice of cars.
const panel = document.querySelector('[data-price-panel]');
const SHOWN = ['volvo-v60-1', 'audi-a6-4', 'kia-ev6-8', 'hyundai-ioniq-6-3'];
const PARTS = [['Preço do carro', 'base'], ['ISV', 'isv'], ['Transporte', 'transport'], ['Serviço Versicar', 'service'], ['Registo', 'registration']];
const euro = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';

const cars = await fetch('/versicar-sandbox/v3/data/cars.json').then((r) => r.json());
const chips = panel.querySelector('[data-price-cars]');
const rows = [...panel.querySelectorAll('[data-price-bars] > div')];

function show(car) {
  panel.querySelector('[data-price-name]').textContent = car.name;
  panel.querySelector('[data-price-total]').textContent = euro(car.price_eur);
  PARTS.forEach(([, key], i) => {
    const value = car.price_breakdown_eur[key];
    rows[i].querySelector('dd').textContent = euro(value);
    rows[i].querySelector('i').style.setProperty('--part', value / car.price_eur);
  });
  for (const b of chips.children) b.setAttribute('aria-pressed', String(b.dataset.id === car.id));
}
chips.replaceChildren(...SHOWN.map((id) => {
  const car = cars.find((c) => c.id === id);
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'chip', textContent: car.name });
  b.dataset.id = id;
  b.addEventListener('click', () => show(car));
  return b;
}));
show(cars.find((c) => c.id === SHOWN[0]));
