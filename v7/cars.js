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

const load = () => fetch('/versicar-sandbox/v7/data/cars.json').then((r) => r.json());

// The heart that saves a car. Signed out, it goes to Entrar first and the car is saved on the way back.
const heart = (c) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'heart';
  b.dataset.heart = c.id;
  b.innerHTML = '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><use href="#i-heart"/></svg>';
  b.setAttribute('aria-label', `Guardar ${c.name} nos favoritos`);
  const draw = () => b.setAttribute('aria-pressed', String(!!sessao.kind && sessao.favorites().includes(c.id)));
  const put = () => { sessao.setFavorite(c.id, true); draw(); };
  b.addEventListener('click', () => {
    if (!sessao.kind) {
      location.href = '/versicar-sandbox/v7/entrar?' + new URLSearchParams({ guardar: c.id, voltar: location.pathname + location.search });
      return;
    }
    const on = !sessao.favorites().includes(c.id);
    sessao.setFavorite(c.id, on);
    draw();
    b.dispatchEvent(new CustomEvent('favorito', { bubbles: true, detail: { id: c.id, on, put } }));
  });
  draw();
  return b;
};

const card = (c) => {
  const li = document.querySelector('[data-car-card]').content.firstElementChild.cloneNode(true);
  const a = li.querySelector('a');
  a.href = `/versicar-sandbox/v7/carro?id=${c.id}`;
  a.setAttribute('aria-label', `${c.name}, ${specs(c)}, ${euro(c.price_eur)}, ${euro(c.price_without_vat_eur)} sem IVA${c.promoted ? ', promovido' : ''}`);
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
  li.querySelector('[data-novat]').textContent = euro(c.price_without_vat_eur);
  li.append(heart(c));
  return li;
};

// ---------- List ----------
const listing = document.querySelector('[data-listing]');
if (listing) {
  const form = listing.querySelector('[data-filters]');
  const list = listing.querySelector('[data-cars]');
  const count = listing.querySelector('[data-count]');
  const empty = listing.querySelector('[data-empty]');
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

// ---------- A car that isn't there ----------
// All that is left of it is its id, which starts with make and model (volvo-v60-1). The closest car by name comes first, then
// the ones most like that one. With only the make to go by, a van says nothing about the car that is gone (a Golf isn't like
// a Crafter), so it doesn't count. When nothing is close, nothing can be called similar, and the title says so.
const WORK = ['Furgão', 'Flatbed van'];
function similar(cars, id, n = 4) {
  const words = id.toLowerCase().split('-');
  const named = (c) => { const w = c.name.toLowerCase().split(/[ -]/); let i = 0; while (i < w.length && w[i] === words[i]) i++; return i; };
  const van = (c) => WORK.includes(c.body);
  const like = cars.filter((c) => named(c) > 1 || (named(c) && !van(c))).sort((a, b) => named(b) - named(a))[0];
  if (!like) return { known: false, cars: [...cars].sort((a, b) => van(a) - van(b)).slice(0, n) };
  const points = (c) => 3 * (c.body === like.body) + 3 * (van(c) === van(like))
    + 2 * (c.name.split(' ')[0] === like.name.split(' ')[0]) + ((c.fuel === 'Elétrico') === (like.fuel === 'Elétrico'));
  const far = (c) => Math.abs(c.price_eur - like.price_eur);
  const rest = cars.filter((c) => c !== like).sort((a, b) => points(b) - points(a) || far(a) - far(b));
  // The same model twice only when there is nothing else.
  const picked = [like];
  for (const c of rest) if (!picked.some((p) => p.name === c.name)) picked.push(c);
  return { known: true, cars: [...new Set([...picked, ...rest])].slice(0, n) };
}
function showMissing(cars, id) {
  const found = similar(cars, id);
  document.title = 'Carro não encontrado | Versicar';
  document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }));
  document.querySelector('[data-car]').hidden = true;
  document.querySelector('[data-car-body]').hidden = true;
  if (!found.known) document.querySelector('[data-similar-title]').textContent = 'Outros carros disponíveis.';
  document.querySelector('[data-similar]').replaceChildren(...found.cars.map(card));
  document.querySelector('[data-missing]').hidden = false;
}

// ---------- Car page ----------
const page = document.querySelector('[data-car]');
if (page) {
  load().then((cars) => {
    const id = new URLSearchParams(location.search).get('id');
    const c = cars.find((x) => x.id === id);
    // No id: nobody asked for a car, so the list. An id that isn't there gets its own page, with cars like it.
    if (!id) { location.replace('/versicar-sandbox/v7/carros'); return; }
    if (!c) { showMissing(cars, id); return; }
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
    $('.gallery__main').append(heart(c));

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

    // The facts people look for first. A gearbox is feminine here ("caixa automática").
    $('[data-key]').innerHTML = Object.entries({
      'Quilómetros': km(c.km), 'Matrícula': reg(c.registration), 'Combustível': c.fuel,
      'Caixa': c.transmission.replace('Automático', 'Automática'), 'Potência': `${c.power_cv} cv`,
    }).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

    // Price: for a person or a company, with or without express delivery. Same figures as versicar.com, which adds
    // the 700 € to both the price with VAT and the price without it.
    const EXPRESS = 700;
    const p = c.price_breakdown_eur;
    const vat = c.price_eur - c.price_without_vat_eur;
    const box = $('[data-price-box]');
    const plate = $('[data-price-plate]');
    const row = ([k, v, strong]) => `<div${strong ? ' class="is-sum"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`;
    // Two of the ten cars are sold without VAT that can be claimed back: only the service's is left, so the dealer refunds nothing.
    const carVat = vat > p.service;
    $('[data-vat-note]').textContent = 'Só as empresas podem pedir a devolução do IVA pago no país de origem.'
      + (carVat ? ' Normalmente o carro é pago com IVA e o stand devolve essa parte assim que o carro fica legalizado.' : '');

    const draw = async (first) => {
      const company = box.querySelector('[name="cliente"]:checked').value === 'Empresa';
      const express = box.querySelector('[name="expresso"]').checked;
      const gross = c.price_eur + (express ? EXPRESS : 0);
      const net = gross - vat;

      const parts = [['Preço do carro', euro(p.base)], ['Serviço Versicar', euro(p.service)], ['ISV', euro(p.isv)], ['Registo', euro(p.registration)], ['Transporte', euro(p.transport)]];
      // Always there, so switching express on doesn't move the switch from under the finger.
      parts.push(['Entrega expresso', express ? euro(EXPRESS) : '<span class="kv__none">Não</span>']);
      if (company) parts.push(['Total com IVA', euro(gross), true], ['IVA', `−${euro(vat)}`], ['Total sem IVA', euro(net), true]);
      else parts.push(['Total', euro(gross), true]);
      $('[data-breakdown]').innerHTML = parts.map(row).join('');
      $('[data-vat-note]').hidden = !company;
      if (d) {
        $('[data-extra]').hidden = false;
        $('[data-extra-list]').innerHTML = row(['IUC anual', d.iuc.value]) + row(['Entrega prevista', express ? 'Menos de 15 dias' : d.delivery.replace(' a ', '\u00a0a\u00a0')]);
      }

      // The choice goes along to the quote form and to WhatsApp.
      const q = new URLSearchParams({ anuncio: c.live, carro: c.name, cliente: company ? 'Empresa' : 'Particular' });
      if (express) q.set('expresso', '1');
      $('[data-interest]').href = `/versicar-sandbox/v7/orcamento?${q}`;
      const wish = [company && 'preço para empresa', express && 'entrega expresso'].filter(Boolean).join(' e ');
      $('[data-whatsapp]').href = `https://wa.me/351914419292?text=${encodeURIComponent(`Olá, tenho interesse neste carro${wish ? `, com ${wish}` : ''}: ${c.name} (${c.live})`)}`;

      const head = () => {
        $('[data-price-label]').textContent = company ? 'Preço chave na mão, sem IVA' : 'Preço final chave na mão';
        $('[data-price]').textContent = euro(company ? net : gross);
        $('[data-vat]').textContent = euro(company ? gross : net);
        $('[data-vat-label]').textContent = company ? 'com IVA' : 'sem IVA';
      };
      if (first) return head();
      const { turn } = await import('/versicar-sandbox/v7/plate.js');
      turn(plate, head);
    };
    box.addEventListener('change', () => draw());
    draw(true);

    // The price stays in view while the details scroll. On a screen shorter than the panel, its end is what stays, so the buttons can be reached.
    const side = $('.layout__side');
    new ResizeObserver(() => side.style.setProperty('--side-h', `${side.offsetHeight}px`)).observe(side);
  });
}
