// The simulator's one field. A link pasted without https:// still counts; anything else gets a message.
const form = document.querySelector('[data-sim]');
const { anuncio } = form.elements, error = document.getElementById('sim-error');
form.noValidate = true;

const clean = () => { const v = anuncio.value.trim(); return !v || /^https?:\/\//i.test(v) ? v : `https://${v}`; };
function check() {
  const ok = /^https?:\/\/[^\s/]+\.[^\s/.]{2,}(\/\S*)?$/i.test(clean());
  error.hidden = ok;
  anuncio.setAttribute('aria-invalid', String(!ok));
  anuncio.setAttribute('aria-describedby', ok ? 'sim-hint' : 'sim-error sim-hint');
  return ok;
}
form.addEventListener('submit', (e) => {
  if (check()) { anuncio.value = clean(); return; }
  e.preventDefault();
  anuncio.focus();
});
anuncio.addEventListener('input', () => { if (!error.hidden) check(); });
