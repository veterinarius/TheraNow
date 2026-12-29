/* TheraNow: Augen-Button für Passwortfelder.
   Setzt neben jedes <input type="password"> einen Button, der das Passwort in Klarschrift zeigt oder wieder verbirgt.
   Außerdem: Felder mit data-match="<id>" (z. B. „Passwort wiederholen“, „E-Mail wiederholen“) müssen dem Feld mit dieser id gleichen,
   sonst blockiert der Browser das Absenden und unter dem Feld erscheint ein Hinweis (Text über data-match-message anpassbar).
   Einbinden mit <script src="../assets/password-toggle.js" defer></script>; Styles stehen in site.css (.password-wrap). */
(function () {
  const EYE = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.6 3.5"/><path d="M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';

  function setup(input) {
    const wrap = document.createElement('div');
    wrap.className = 'password-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'password-toggle';
    button.setAttribute('aria-controls', input.id);
    wrap.appendChild(button);

    function render(visible) {
      input.type = visible ? 'text' : 'password';
      button.innerHTML = visible ? EYE_OFF : EYE;
      button.setAttribute('aria-pressed', String(visible));
      button.setAttribute('aria-label', visible ? 'Passwort verbergen' : 'Passwort anzeigen');
      button.title = visible ? 'Passwort verbergen' : 'Passwort anzeigen';
    }

    button.addEventListener('click', () => {
      // Cursorposition behalten, damit man direkt weitertippen kann
      const start = input.selectionStart, end = input.selectionEnd;
      render(input.type === 'password');
      input.focus();
      try { input.setSelectionRange(start, end); } catch (e) {}
    });

    // Beim Absenden wieder verbergen, damit Passwortmanager das Feld als Passwort erkennen
    if (input.form) input.form.addEventListener('submit', () => render(false));

    render(false);
  }

  function setupMatch(repeat) {
    const original = document.getElementById(repeat.dataset.match);
    if (!original) return;
    const error = document.getElementById(repeat.id + 'Error');
    const MESSAGE = repeat.dataset.matchMessage || 'Die Passwörter stimmen nicht überein.';
    let touched = false;

    function check() {
      const norm = v => repeat.type === 'email' ? v.trim().toLowerCase() : v;
      const mismatch = repeat.value !== '' && norm(repeat.value) !== norm(original.value);
      repeat.setCustomValidity(mismatch ? MESSAGE : '');
      repeat.setAttribute('aria-invalid', String(mismatch && touched));
      if (error) error.hidden = !(mismatch && touched);
    }

    // Hinweis erst zeigen, wenn das Wiederholungsfeld verlassen wurde; danach live aktualisieren
    repeat.addEventListener('blur', () => { if (repeat.value) touched = true; check(); });
    repeat.addEventListener('input', check);
    original.addEventListener('input', check);
    repeat.addEventListener('invalid', () => { touched = true; check(); });
  }

  document.querySelectorAll('input[type="password"]').forEach(setup);
  document.querySelectorAll('input[data-match]').forEach(setupMatch);
})();
