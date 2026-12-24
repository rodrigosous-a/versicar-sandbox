// Every page: phone menu, the WhatsApp button and the plan.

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
matchMedia('(min-width: 68.0625rem)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

// The WhatsApp button waits until the head of the page is gone, so it never sits on the search or the main buttons.
document.documentElement.classList.add('js');
const whatsapp = document.querySelector('.wa');
const onScroll = () => {
  whatsapp.toggleAttribute('data-on', scrollY > innerHeight * 0.8);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// The bars of the plan grow once, from left to right, when it comes into view.
const plan = document.querySelector('[data-plan]');
if (plan && !matchMedia('(prefers-reduced-motion: reduce)').matches && plan.getBoundingClientRect().top > innerHeight) {
  plan.setAttribute('data-wait', '');
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    plan.setAttribute('data-in', '');
    plan.removeAttribute('data-wait');
    io.disconnect();
  }, { rootMargin: '0px 0px -25% 0px' }).observe(plan);
}
