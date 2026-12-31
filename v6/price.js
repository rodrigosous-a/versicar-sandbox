// The bill on the home page: the final price of a real listing, split into its parts, with the total on a plate.
// The page ships with the first car written in; this adds the choice of cars.
import { turn } from '/versicar-sandbox/v6/plate.js';

const panel = document.querySelector('[data-price-panel]');
const SHOWN = ['volvo-v60-1', 'audi-a6-4', 'kia-ev6-8', 'hyundai-ioniq-6-3'];
const PARTS = [['Preço do carro', 'base'], ['ISV', 'isv'], ['Transporte', 'transport'], ['Serviço Versicar', 'service'], ['Registo', 'registration']];
const euro = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';

const cars = await fetch('/versicar-sandbox/v6/data/cars.json').then((r) => r.json());
const chips = panel.querySelector('[data-price-cars]');
const rows = [...panel.querySelectorAll('[data-price-rows] > div')];

const total = panel.querySelector('[data-price-total]');

function show(car) {
  panel.querySelector('[data-price-name]').textContent = car.name;
  const sum = euro(car.price_eur);
  if (total.textContent !== sum) turn(panel.querySelector('[data-price-plate]'), () => { total.textContent = sum; });
  PARTS.forEach(([, key], i) => {
    rows[i].querySelector('dd').textContent = euro(car.price_breakdown_eur[key]);
  });
  for (const b of chips.children) b.setAttribute('aria-pressed', String(b.dataset.id === car.id));
}
chips.replaceChildren(...SHOWN.map((id) => {
  const car = cars.find((c) => c.id === id);
  const b = Object.assign(document.createElement('button'), { type: 'button' });
  b.append(Object.assign(new Image(720, 540), { src: car.image, alt: '' }), Object.assign(document.createElement('span'), { textContent: car.name }));
  b.dataset.id = id;
  b.addEventListener('click', () => show(car));
  return b;
}));
show(cars.find((c) => c.id === SHOWN[0]));
