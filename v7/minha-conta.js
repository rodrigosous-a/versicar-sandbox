// The pages of the signed-in area: /conta, /favoritos, /encomendas and /pedidos. The orders and quotes are examples from
// /data/conta.json. Cars, prices and the car card come from cars.js, which is loaded before this file.

// The stages of an import, in the words of /como-funciona.
const STAGES = [
  ['Inspeção e documentos', 'Verificamos o carro e recolhemos os documentos necessários.'],
  ['Compra e transporte', 'Compramos o carro por si e trazemo-lo para Portugal.'],
  ['Documentação e legalização', 'Tratamos da documentação e preparamos o carro para o registo.'],
  ['Entrega', 'O carro é entregue, pronto a circular.'],
];
const STATUS = {
  enviado: ['Orçamento enviado', 'Enviámos-lhe os detalhes e o preço por email.', true],
  preparar: ['A preparar', 'Estamos a procurar carros. Enviamos-lhe as opções por email.', false],
};
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const ask = (text) => `https://wa.me/351914419292?text=${encodeURIComponent(text)}`;
const photo = (c) => `<img class="order__photo" src="${c.image}" alt="" width="720" height="540">`;

const other = document.querySelector('[data-other-account]');
other.textContent = sessao.kind === 'nova' ? 'Ver uma conta com dados' : 'Ver uma conta acabada de criar';
other.addEventListener('click', () => { sessao.enter(sessao.kind === 'nova' ? 'exemplo' : 'nova'); location.reload(); });

const fill = (box, items) => {
  const list = box.querySelector('[data-list]');
  list.replaceChildren(...items);
  list.hidden = !items.length;
  box.querySelector('[data-empty]').hidden = !!items.length;
};
const item = (html) => { const li = document.createElement('li'); li.className = 'cell order'; li.innerHTML = html; return li; };

const kind = sessao.kind;
if (kind) {
  Promise.all([load(), fetch('/versicar-sandbox/v7/data/conta.json').then((r) => r.json())]).then(([cars, accounts]) => {
    const mine = accounts[kind];
    const car = (id) => cars.find((c) => c.id === id);

    // ---------- /conta ----------
    const running = mine.encomendas.filter((o) => !o.entregue).length;
    const sums = {
      favoritos: many(sessao.favorites().length, 'carro guardado', 'carros guardados'),
      encomendas: running ? many(running, 'carro a caminho', 'carros a caminho') : 'Nenhum carro a caminho',
      pedidos: many(mine.pedidos.length, 'pedido de orçamento', 'pedidos de orçamento'),
    };
    if (!sessao.favorites().length) sums.favoritos = 'Nenhum carro guardado';
    if (!mine.pedidos.length) sums.pedidos = 'Nenhum pedido de orçamento';
    document.querySelectorAll('[data-sum]').forEach((el) => { el.textContent = sums[el.dataset.sum]; });

    // ---------- /favoritos ----------
    const favorites = document.querySelector('[data-favorites]');
    if (favorites) {
      const undo = favorites.querySelector('[data-undo]');
      const draw = () => fill(favorites, sessao.favorites().map(car).filter(Boolean).map(card));
      draw();
      // Taking a car out can be undone, in the place where the list says so.
      favorites.addEventListener('favorito', (e) => {
        const c = car(e.detail.id);
        const before = sessao.favorites();
        if (e.detail.on) return;
        undo.innerHTML = '<span></span> <button class="acct__link" type="button">Anular</button>';
        undo.firstChild.textContent = `${c.name} saiu dos favoritos.`;
        undo.querySelector('button').addEventListener('click', () => {
          e.detail.put();
          undo.textContent = '';
          draw();
          favorites.querySelector(`[data-heart="${c.id}"]`)?.focus();
        });
        fill(favorites, before.map(car).filter(Boolean).map(card));
        undo.querySelector('button').focus();
      });
    }

    // ---------- /encomendas ----------
    const orders = document.querySelector('[data-orders]');
    if (orders) {
      fill(orders, mine.encomendas.map((o) => {
        const c = car(o.carro);
        const head = `<div class="order__head"><div><h2 class="cell__title">${c.name}</h2>
          <p class="order__meta">Encomenda ${o.numero} · ${o.data}</p></div>
          <p class="order__price"><b>${euro(c.price_eur)}</b><span>chave na mão</span></p></div>`;
        if (o.entregue) return item(`${photo(c)}<div class="order__body">${head}<p class="state state--done">Entregue a ${o.entregue}</p></div>`);
        const steps = STAGES.map(([name], i) => {
          const state = i + 1 < o.etapa ? 'done' : i + 1 === o.etapa ? 'now' : 'next';
          return `<li class="track__${state}"${state === 'now' ? ' aria-current="step"' : ''}><span>${name}</span>${state === 'done' ? '<span class="sr"> (concluída)</span>' : ''}</li>`;
        }).join('');
        const text = STAGES[o.etapa - 1][1];
        const li = item(`${photo(c)}<div class="order__body">${head}
          <ol class="track" aria-label="Etapas da encomenda">${steps}</ol>
          <div class="order__now"><p>${text}</p><p>Entrega prevista: <b>até ${o.entrega}</b></p></div>
          <div class="actions"><a class="btn btn--line" href="${ask(`Olá, tenho uma pergunta sobre a encomenda ${o.numero} (${c.name}).`)}">Perguntar no WhatsApp</a></div></div>`);
        li.classList.add('order--running');
        return li;
      }));
    }

    // ---------- /pedidos ----------
    const requests = document.querySelector('[data-requests]');
    if (requests) {
      fill(requests, mine.pedidos.map((r) => {
        const c = r.carro && car(r.carro);
        const name = c ? c.name : r.titulo;
        const [state, text, ready] = STATUS[r.estado];
        return item(`${c ? photo(c) : '<span class="order__photo order__photo--none"><svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><use href="#i-doc"/></svg></span>'}
          <div class="order__body"><div class="order__head"><div><h2 class="cell__title">${name}</h2><p class="order__meta">${r.cliente} · ${r.data}</p></div>
          ${c ? `<p class="order__price"><b>${euro(c.price_eur)}</b><span>chave na mão</span></p>` : ''}</div>
          <p class="order__state"><span class="state${ready ? ' state--ready' : ''}">${state}</span> ${text}</p>
          <div class="actions">${c ? `<a class="btn btn--primary" href="/versicar-sandbox/v7/carro?id=${c.id}">Ver o carro</a>` : ''}<a class="btn btn--line" href="${ask(`Olá, tenho uma pergunta sobre o meu pedido: ${name}.`)}">Perguntar no WhatsApp</a></div></div>`);
      }));
    }
  });
}
