// Car list (/carros) and car page (/carro?id=...), both drawn from /data/cars.json.
// The ten cars are real listings from versicar.com/pt/buy; only the Volvo V60 has its full gallery and equipment.

// Thousands with a dot, as on versicar.com: 44.517 €.
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const euro = (n) => num(n) + ' €';
const km = (n) => num(n) + ' km';
const reg = (s) => { const [y, m] = s.split('-'); return `${m}/${y}`; };
const BODY = { 'Station Wagon': 'Carrinha', 'Sedan': 'Sedan', 'SUV': 'SUV', 'Furgão': 'Furgão', 'Flatbed van': 'Caixa aberta' };
const body = (b) => BODY[b] || b;
const specs = (c) => [reg(c.registration), km(c.km), c.fuel, `${c.power_cv} cv`].join(' · ');

const FILTERS = {
  eletrico: (c) => c.fuel === 'Elétrico',
  carrinha: (c) => c.body === 'Station Wagon',
  suv: (c) => c.body === 'SUV',
  comercial: (c) => c.body === 'Furgão' || c.body === 'Flatbed van',
  automatico: (c) => c.transmission === 'Automático',
  km: (c) => c.km < 10000,
};
const SORTS = {
  'preco-asc': (a, b) => a.price_eur - b.price_eur,
  'preco-desc': (a, b) => b.price_eur - a.price_eur,
  'km-asc': (a, b) => a.km - b.km,
  'ano-desc': (a, b) => b.registration.localeCompare(a.registration),
};

// The country code on the plate the car arrives with.
const CODE = { 'Alemanha': 'D', 'Bélgica': 'B', 'Holanda': 'NL' };

const load = () => fetch('/versicar-sandbox/v4/data/cars.json').then((r) => r.json());

// ---------- List ----------
const listing = document.querySelector('[data-listing]');
if (listing) {
  const form = listing.querySelector('[data-filters]');
  const list = listing.querySelector('[data-cars]');
  const count = listing.querySelector('[data-count]');
  const empty = listing.querySelector('[data-empty]');
  const cardTpl = document.querySelector('[data-car-card]');
  const promoTpl = document.querySelector('[data-car-promo]');

  load().then((cars) => {
    const brands = [...new Set(cars.map((c) => c.name.split(' ')[0]))].sort();
    form.querySelector('[data-brands]').append(...brands.map((b) => new Option(b, b)));

    // A link like /carros?f=eletrico opens with that chip on.
    const query = new URLSearchParams(location.search);
    const start = query.get('f');
    const chip = start && form.querySelector(`input[name="f"][value="${CSS.escape(start)}"]`);
    if (chip) chip.checked = true;

    // The search on the home page arrives the same way. A choice the list doesn't offer is added, so it shows and can be undone.
    for (const [from, to] of [['make', 'marca'], ['fuel', 'combustivel'], ['maxPrice', 'preco']]) {
      const value = query.get(from), select = form.elements[to];
      if (!value) continue;
      if (![...select.options].some((o) => o.value === value)) select.append(new Option(to === 'preco' ? euro(value) : value, value));
      select.value = value;
      if (to === 'combustivel') form.querySelector('[data-fuel]').hidden = false;
    }

    const card = (c) => {
      const li = cardTpl.content.firstElementChild.cloneNode(true);
      const a = li.querySelector('a');
      a.href = `/versicar-sandbox/v4/carro?id=${c.id}`;
      a.setAttribute('aria-label', `${c.name}, ${specs(c)}, ${euro(c.price_eur)}${c.promoted ? ', promovido' : ''}`);
      const img = li.querySelector('img');
      img.src = c.image;
      img.alt = `${c.name}, ${body(c.body).toLowerCase()}`;
      li.querySelector('.card__badge').hidden = !c.promoted;
      li.querySelector('.card__count').textContent = `${c.photo_count} fotos`;
      li.querySelector('[data-country]').textContent = c.country;
      li.querySelector('[data-code]').textContent = CODE[c.country];
      li.querySelector('.card__name').textContent = c.name;
      li.querySelector('.card__specs').textContent = specs(c);
      li.querySelector('[data-price]').textContent = euro(c.price_eur);
      return li;
    };

    const render = () => {
      const f = new FormData(form);
      const test = FILTERS[f.get('f')] || (() => true);
      const brand = f.get('marca');
      const fuel = f.get('combustivel');
      const max = Number(f.get('preco')) || Infinity;
      let shown = cars.filter((c) => test(c) && (!brand || c.name.startsWith(brand + ' ') || c.name === brand) && (!fuel || c.fuel === fuel) && c.price_eur <= max);
      if (SORTS[f.get('ordem')]) shown = [...shown].sort(SORTS[f.get('ordem')]);

      const items = shown.map(card);
      if (items.length > 3) items.splice(3, 0, promoTpl.content.firstElementChild.cloneNode(true));
      list.replaceChildren(...items);
      list.hidden = !shown.length;
      empty.hidden = !!shown.length;
      count.textContent = shown.length === cars.length
        ? `A mostrar ${cars.length} de 116.428 carros`
        : `${shown.length} ${shown.length === 1 ? 'carro' : 'carros'} nesta seleção`;
    };

    form.addEventListener('change', render);
    form.addEventListener('submit', (e) => { e.preventDefault(); render(); });
    listing.querySelector('[data-reset]').addEventListener('click', () => { form.reset(); render(); });
    render();
  });
}

// ---------- Car page ----------
const page = document.querySelector('[data-car]');
if (page) {
  load().then((cars) => {
    const id = new URLSearchParams(location.search).get('id');
    const c = cars.find((x) => x.id === id);
    // An unknown or missing id goes back to the list rather than showing another car.
    if (!c) { location.replace('/versicar-sandbox/v4/carros'); return; }
    const d = c.detail;
    const $ = (s) => document.querySelector(s);

    document.title = `${c.name} | Versicar`;
    $('[data-country]').textContent = c.country;
    $('[data-code]').textContent = CODE[c.country];
    $('[data-name]').textContent = c.name;
    $('[data-trim]').textContent = [c.trim, body(c.body)].filter(Boolean).join(' · ');

    // Gallery: the full set for the V60, the listing photo for the others.
    const photos = d ? d.gallery : [c.image];
    const main = $('[data-gallery-main]');
    const counter = $('[data-gallery-count]');
    const thumbs = $('[data-gallery-thumbs]');
    const show = (i) => {
      main.src = photos[i];
      main.alt = `${c.name}, fotografia ${i + 1} de ${photos.length}`;
      counter.textContent = `${i + 1} / ${photos.length}`;
      thumbs.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    };
    if (photos.length > 1) {
      thumbs.replaceChildren(...photos.map((src, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'gallery__thumb';
        b.setAttribute('aria-label', `Fotografia ${i + 1}`);
        b.innerHTML = `<img src="${src}" alt="" width="160" height="120" loading="lazy">`;
        b.addEventListener('click', () => show(i));
        return b;
      }));
    } else {
      thumbs.remove();
      counter.textContent = `1 de ${c.photo_count} fotos`;
    }
    show(0);

    // Details
    const group = (title, rows) => `<div class="specs__group"><h3 class="specs__h">${title}</h3><dl class="kv">${
      Object.entries(rows).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
    if (d) {
      const motor = { ...d.specs.Motor };
      if (motor['Cilindrada']) motor['Cilindrada'] += ' cm³';
      if (motor['Emissões de CO2']) motor['Emissões de CO₂'] = motor['Emissões de CO2'] + ' g/km', delete motor['Emissões de CO2'];
      const veic = { ...d.specs['Veículo'] };
      if (veic['Tipo de Veiculo']) veic['Tipo de veículo'] = veic['Tipo de Veiculo'], delete veic['Tipo de Veiculo'];
      if (veic['Carroçaria']) veic['Carroçaria'] = body(veic['Carroçaria']);
      $('[data-specs]').innerHTML = group('Veículo', veic) + group('Motor', motor);
    } else {
      $('[data-specs]').innerHTML = group('Veículo', { 'Primeira matrícula': reg(c.registration), 'Quilómetros': km(c.km), 'Carroçaria': body(c.body), 'País': c.country })
        + group('Motor', { 'Combustível': c.fuel, 'Caixa de velocidades': c.transmission, 'Potência': `${c.power_cv} cv` });
      $('[data-note]').innerHTML = `* Informação sujeita a confirmação. Veja todas as fotografias e o equipamento no <a href="${c.live}">anúncio original</a>.`;
    }

    if (d) {
      $('[data-features-wrap]').hidden = false;
      $('[data-features]').innerHTML = Object.entries(d.features).map(([g, items]) =>
        `<details><summary><span>${g}<span class="features__n">${items.length}</span></span></summary><ul class="features__list">${items.map((i) => `<li>${i}</li>`).join('')}</ul></details>`).join('');
    }

    // Price
    const p = c.price_breakdown_eur;
    $('[data-price]').textContent = euro(c.price_eur);
    if (d?.without_vat) { const v = $('[data-vat]'); v.textContent = d.without_vat.replace(' Sem IVA', ' sem IVA'); v.hidden = false; }
    const rows = [['Preço do carro', p.base], ['Serviço Versicar', p.service], ['ISV', p.isv], ['Registo', p.registration], ['Transporte', p.transport], ['Total', c.price_eur]];
    $('[data-breakdown]').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${euro(v)}</dd></div>`).join('');
    if (d) {
      $('[data-extra]').hidden = false;
      $('[data-extra-list]').innerHTML = `<div><dt>IUC anual</dt><dd>${d.iuc.value}</dd></div><div><dt>Entrega prevista</dt><dd>${d.delivery.replace(' a ', ' a ')}</dd></div>`;
    }

    const q = new URLSearchParams({ anuncio: c.live, carro: c.name });
    $('[data-interest]').href = `/versicar-sandbox/v4/orcamento?${q}`;
    $('[data-whatsapp]').href = `https://wa.me/351914419292?text=${encodeURIComponent(`Olá, tenho interesse neste carro: ${c.name} (${c.live})`)}`;
  });
}
