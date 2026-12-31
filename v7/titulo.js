// Three ways to show the car's name on /carro, to choose one. ?titulo=1, 2 or 3 opens one of them.
//   1  a slim dark strip: everything on one line
//   2  beside the photo, on top of the price: the photo starts right under the menu
//   3  on the light page, above the photo, with the price beside both
// Runs in the head, so the page is drawn in the right one from the start. Once one is chosen this file goes away, along with
// its bar at the bottom of the page and the CSS of the other two.
(() => {
  const root = document.documentElement;
  const NAMES = { 1: 'Faixa', 2: 'Ao lado da foto', 3: 'Por cima da foto' };
  const kept = () => { try { return sessionStorage.getItem('titulo'); } catch { return null; } };
  const asked = new URLSearchParams(location.search).get('titulo') || kept();
  root.dataset.titulo = asked in NAMES ? asked : '1';

  addEventListener('DOMContentLoaded', () => {
    const $ = (s) => document.querySelector(s);
    const head = $('[data-head]'), back = head.querySelector('.back');
    const home = { 1: $('[data-car] .wrap'), 2: $('.layout__side'), 3: $('.layout--car .layout__main') };

    const bar = document.createElement('div');
    bar.className = 'options';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Opções para o título desta página');
    bar.innerHTML = `<span class="options__label" aria-hidden="true">Título</span>${Object.entries(NAMES).map(([n, name]) =>
      `<button type="button" value="${n}"><b>${n}</b><span>${name}</span></button>`).join('')}`;

    const show = (n) => {
      root.dataset.titulo = n;
      home[n].prepend(head);
      if (n === '2') $('.gallery__main').prepend(back); else head.prepend(back);
      bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.value === n)));
    };
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      show(b.value);
      scrollTo({ top: 0, behavior: 'instant' });
      const url = new URL(location.href);
      url.searchParams.set('titulo', b.value);
      history.replaceState(null, '', url);
      try { sessionStorage.setItem('titulo', b.value); } catch { /* private window: it lasts for this page */ }
    });
    show(root.dataset.titulo);
    // A car that can't be found has a title of its own, so there is nothing to choose there.
    const body = $('[data-car-body]');
    new MutationObserver(() => { bar.hidden = body.hidden; }).observe(body, { attributes: true, attributeFilter: ['hidden'] });
    document.body.append(bar);
  });
})();
