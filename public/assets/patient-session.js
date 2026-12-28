/* TheraNow – Demo-Anmeldung für Patient:innen.
   Bis Supabase Auth angebunden ist, liegt der Anmeldezustand im sessionStorage
   (gilt nur für diesen Browser-Tab und verschwindet beim Schließen).

   Im HTML:
   - <a data-auth-link>: zeigt "Anmelden" (mit Rücksprung zur aktuellen Seite)
     oder, wenn angemeldet, "Meine Termine".
   - <a data-logout>: meldet beim Klick ab.
*/
(function () {
  const KEY = 'theranow-patient';

  const session = {
    get() {
      try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
    },
    set(user) {
      sessionStorage.setItem(KEY, JSON.stringify(user));
    },
    clear() {
      sessionStorage.removeItem(KEY);
    },

    // Rücksprungziel nach dem Login: nur Seiten im Patient:innen-Bereich, keine fremden Adressen.
    safeReturn(value) {
      if (!value) return null;
      return /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(value) ? value : null;
    },

    // Login-Link, der nach der Anmeldung auf die aktuelle Seite zurückführt.
    loginUrl(extra) {
      const current = new URLSearchParams(location.search);
      current.delete('angemeldet');
      const page = location.pathname.split('/').pop() + (current.size ? `?${current}` : '');
      const p = new URLSearchParams(extra);
      p.set('weiter', page);
      return `patient-login.html?${p}`;
    },

    initials(user) {
      return user.name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
    }
  };

  function render() {
    const user = session.get();
    document.querySelectorAll('[data-auth-link]').forEach(a => {
      if (user) {
        a.textContent = 'Meine Termine';
        a.href = 'meine-termine.html';
      } else {
        a.textContent = 'Anmelden';
        a.href = session.loginUrl();
      }
    });
    if (user) document.querySelectorAll('.avatar').forEach(el => { el.textContent = session.initials(user); });
    document.querySelectorAll('[data-logout]').forEach(a =>
      a.addEventListener('click', () => session.clear())
    );
  }

  window.TheraNowSession = session;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
