// Light or dark. Runs in the head, before the page is drawn, so a dark page never flashes white.
// The choice is made in the footer and kept in this browser. Light is the default; the device setting is not followed.
(() => {
  const root = document.documentElement;
  const scheme = document.querySelector('meta[name="color-scheme"]');
  const isDark = () => { try { return localStorage.getItem('tema') === 'escuro'; } catch { return false; } };

  function show(dark) {
    root.toggleAttribute('data-theme', dark);
    if (dark) root.dataset.theme = 'dark';
    scheme.content = dark ? 'only dark' : 'only light';
    const option = document.querySelector(`[data-theme-switch] [value="${dark ? 'escuro' : 'claro'}"]`);
    if (option) option.checked = true;
  }
  show(isDark());

  addEventListener('DOMContentLoaded', () => {
    const box = document.querySelector('[data-theme-switch]');
    show(isDark());
    box.hidden = false;
    box.addEventListener('change', (e) => {
      const dark = e.target.value === 'escuro';
      try { localStorage.setItem('tema', e.target.value); } catch { /* private window: it lasts for this page */ }
      if (document.startViewTransition) document.startViewTransition(() => show(dark)); else show(dark);
    });
  });
  // Another tab changed it, or the browser brought this page back with the old choice.
  addEventListener('storage', (e) => { if (e.key === 'tema' || e.key === null) show(isDark()); });
  addEventListener('pageshow', (e) => { if (e.persisted) show(isDark()); });
})();
