// Shared behaviour: phone menu and the header line on scroll.

const header = document.querySelector('[data-top]');
const toggle = document.querySelector('[data-menu-toggle]');
const menu = document.querySelector('[data-menu]');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  if (open) {
    menu.hidden = false;
    requestAnimationFrame(() => menu.setAttribute('data-open', ''));
  } else {
    menu.removeAttribute('data-open');
    setTimeout(() => { if (!menu.hasAttribute('data-open')) menu.hidden = true; }, 150);
  }
}
toggle.addEventListener('click', () => setMenu(menu.hidden || !menu.hasAttribute('data-open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); }
});
matchMedia('(min-width: 64.0625rem)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

const onScroll = () => header.toggleAttribute('data-scrolled', scrollY > 4);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

