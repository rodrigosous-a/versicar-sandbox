// Opiniões: long reviews start at five lines and "Ler tudo" opens them. Without JavaScript they are shown whole.
const reviews = [...document.querySelectorAll('[data-more]')].map((button) => ({
  button,
  label: button.querySelector('[data-more-label]'),
  text: document.getElementById(button.getAttribute('aria-controls')),
}));

// A wide card can fit the whole review, and then there is nothing to open.
function check() {
  reviews.forEach(({ button, text }) => {
    if (button.getAttribute('aria-expanded') === 'true') return;
    button.hidden = text.scrollHeight <= text.clientHeight + 1;
  });
}
reviews.forEach(({ button, label, text }) => button.addEventListener('click', () => {
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  label.textContent = open ? 'Ler menos' : 'Ler tudo';
  text.toggleAttribute('data-open', open);
  // Closing a long review from its end would leave the reader further down the page.
  if (!open) button.closest('.quote').scrollIntoView({ block: 'nearest', behavior: 'instant' });
}));
new ResizeObserver(check).observe(document.querySelector('.reviews'));
document.fonts.ready.then(check);
