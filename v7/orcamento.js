// Quote request form. No back end yet: on a valid submit it shows the sent state.
const form = document.querySelector('[data-quote]');
if (form) {
  const sent = document.querySelector('[data-sent]');
  const groups = form.querySelectorAll('[data-mode]');
  const params = new URLSearchParams(location.search);

  // Show only the fields for the chosen way of asking; hidden fields don't block the submit.
  const setMode = (mode) => groups.forEach((g) => {
    const on = g.dataset.mode === mode;
    g.hidden = !on;
    g.disabled = !on;
  });
  form.addEventListener('change', (e) => { if (e.target.name === 'modo') setMode(e.target.value); });

  // Coming from a car page: ask about that listing.
  if (params.get('anuncio')) {
    form.querySelector('[value="anuncio"]').checked = true;
    form.elements.link.value = params.get('anuncio');
    const note = form.querySelector('[data-for]');
    note.textContent = `Pedido para: ${params.get('carro') || 'o anúncio indicado'}${params.get('expresso') ? ', com entrega expresso' : ''}`;
    // Particular or Empresa, as chosen on the car page.
    if (['Particular', 'Empresa'].includes(params.get('cliente'))) form.elements.cliente.value = params.get('cliente');
    note.hidden = false;
  }
  setMode(form.querySelector('[name="modo"]:checked').value);

  // Character counter
  const area = form.querySelector('[data-counted]');
  const counter = form.querySelector('[data-counter]');
  area.addEventListener('input', () => { counter.textContent = `${area.value.length} / 500`; });

  // Validation: mark fields after the first submit attempt, then live as they change.
  const fields = () => [...form.querySelectorAll('input, select, textarea')].filter((f) => !f.closest('fieldset:disabled') && f.type !== 'radio');
  const check = (f) => {
    let ok = f.checkValidity();
    if (ok && f.name === 'telemovel') ok = f.value.replace(/\D/g, '').length >= 9;
    if (ok && f.name === 'link') ok = /^https?:\/\/\S+\.\S+/.test(f.value);
    f.setAttribute('aria-invalid', String(!ok));
    const err = f.closest('.input')?.querySelector('.input__error');
    if (err) { err.id ||= `err-${f.name}`; ok ? f.removeAttribute('aria-describedby') : f.setAttribute('aria-describedby', err.id); }
    return ok;
  };
  let tried = false;
  form.addEventListener('input', (e) => { if (tried && e.target.matches('input, select, textarea')) check(e.target); });
  form.addEventListener('change', (e) => { if (tried && e.target.matches('select')) check(e.target); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    tried = true;
    const bad = fields().filter((f) => !check(f));
    if (bad.length) { bad[0].focus(); return; }
    form.hidden = true;
    sent.hidden = false;
    sent.focus();
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  document.querySelector('[data-again]').addEventListener('click', () => {
    form.reset();
    tried = false;
    fields().forEach((f) => f.removeAttribute('aria-invalid'));
    counter.textContent = '0 / 500';
    setMode('descrever');
    form.querySelector('[data-for]').hidden = true;
    sent.hidden = true;
    form.hidden = false;
    form.querySelector('input[name="modo"]').focus();
  });
}
