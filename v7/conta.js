// Sign in, create an account and recover a password. There are no accounts behind these pages yet: the fields are
// checked, and nothing typed is sent or kept. Entrar opens the example account and Criar conta an empty one (session.js).
const form = document.querySelector('[data-account]');
const note = document.querySelector('[data-note]');
form.noValidate = true;

const fields = [...form.querySelectorAll('input')];
const check = (f) => {
  const ok = f.type === 'password' || f.name === 'password' ? f.value !== '' : f.value.trim() !== '' && f.checkValidity();
  const error = f.closest('.input').querySelector('.input__error');
  error.id ||= `erro-${f.name}`;
  f.setAttribute('aria-invalid', String(!ok));
  if (ok) f.removeAttribute('aria-describedby'); else f.setAttribute('aria-describedby', error.id);
  return ok;
};
const query = new URLSearchParams(location.search);
const kind = form.dataset.account;
const enter = () => {
  sessao.enter(kind);
  if (query.get('guardar')) sessao.setFavorite(query.get('guardar'), true);
  // Back to where the person was, only when that is a page of this site.
  let to = null;
  try { to = new URL(query.get('voltar') || '', location.origin); } catch { /* not an address */ }
  location.href = query.get('voltar') && to?.origin === location.origin ? to.href : '/versicar-sandbox/v7/conta';
};
if (query.get('guardar')) document.querySelector('.acct__lead').textContent = 'Entre na sua conta para guardar este carro nos favoritos.';
// Entrar and Criar conta link to each other, and keep the way back.
if (location.search) document.querySelectorAll('.acct__foot a').forEach((a) => { a.href += location.search; });
const demo = () => { note.innerHTML = 'Esta página ainda é uma demonstração. A sua conta continua em <a class="acct__link" href="https://versicar.com/pt/signup?redirect=%2Fpt">versicar.com</a>.'; };

let tried = false;
form.addEventListener('input', (e) => { if (tried) check(e.target); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  tried = true;
  const bad = fields.filter((f) => !check(f));
  if (bad.length) { note.textContent = ''; bad[0].focus(); return; }
  if (kind) enter(); else demo();
});
document.querySelector('[data-google]')?.addEventListener('click', enter);

const show = document.querySelector('[data-show]');
if (show) {
  show.hidden = false;
  show.addEventListener('click', () => {
    const on = form.elements.password.type === 'password';
    form.elements.password.type = on ? 'text' : 'password';
    show.querySelector('[data-show-label]').textContent = on ? 'Ocultar' : 'Mostrar';
  });
}
