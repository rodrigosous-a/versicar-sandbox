// Who is signed in. There are no accounts behind the site yet, so this keeps one of two example people in this browser:
//   exemplo  someone from the Versicar team, with cars saved, an order and quotes (Entrar)
//   nova     a client who has just created the account, with nothing in it yet (Criar conta)
// ?conta=exemplo or ?conta=nova on any address signs that one in. What is typed in the forms is not kept.
// Runs in the head, so the header is right before the page is drawn. Pages with data-private need someone signed in,
// and data-team someone from the team.
window.sessao = (() => {
  const root = document.documentElement;
  const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window: it lasts for this page */ } };
  const KINDS = ['exemplo', 'nova'];

  const url = new URL(location.href);
  if (url.searchParams.has('conta')) {
    if (KINDS.includes(url.searchParams.get('conta'))) write('conta', url.searchParams.get('conta'));
    url.searchParams.delete('conta');
    history.replaceState(null, '', url);
  }

  // The example account starts with three cars saved.
  const saved = (kind) => {
    try { const list = JSON.parse(read(`favoritos-${kind}`)); if (Array.isArray(list)) return list; } catch { /* start again */ }
    return kind === 'exemplo' ? ['volvo-v60-1', 'kia-ev6-8', 'audi-a6-4'] : [];
  };

  const session = {
    kind: null,
    enter(kind) { write('conta', kind); show(); },
    leave() { write('conta', null); show(); },
    favorites: () => saved(session.kind),
    setFavorite(id, on) {
      const rest = session.favorites().filter((x) => x !== id);
      write(`favoritos-${session.kind}`, JSON.stringify(on ? [id, ...rest] : rest));
      count();
    },
  };

  const count = () => document.querySelectorAll('[data-count-favorites]').forEach((el) => {
    const n = session.kind ? session.favorites().length : 0;
    el.textContent = n || '';
  });
  function show() {
    const kind = read('conta');
    session.kind = KINDS.includes(kind) ? kind : null;
    if (session.kind) root.dataset.session = session.kind; else delete root.dataset.session;
    if (!session.kind && root.hasAttribute('data-private')) location.replace('/versicar-sandbox/v7/entrar?voltar=' + encodeURIComponent(location.pathname));
    if (session.kind === 'nova' && root.hasAttribute('data-team')) location.replace('/versicar-sandbox/v7/conta');
    count();
  }
  show();
  addEventListener('DOMContentLoaded', count);
  // Signed out in another tab, or the browser brought this page back from before.
  addEventListener('storage', (e) => { if (e.key === 'conta' || e.key === null) show(); });
  addEventListener('pageshow', (e) => { if (e.persisted) show(); });
  return session;
})();
