// Every page: phone menu, the header ground on scroll, and sections that rise into view.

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

// The WhatsApp button waits until the head of the page is gone, so it never sits on the search or the main buttons.
document.documentElement.classList.add('js');
const whatsapp = document.querySelector('.wa');
const onScroll = () => {
  header.toggleAttribute('data-scrolled', scrollY > 4);
  whatsapp.toggleAttribute('data-on', scrollY > innerHeight * 0.8);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Sections below the fold rise once as they come into view.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.setAttribute('data-in', '');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('main .sec').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('rise');
    io.observe(el);
  });
}
