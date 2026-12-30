// TheraNah – öffentliche Seiten (Startseite, Für Praxen).
// 1. Einblenden beim Scrollen und Ablauf-Linie
// 2. Suche auf der Startseite: Behandlungen laden, Datum ein-/ausblenden,
//    Eingaben prüfen, Ort prüfen, weiter zu den freien Terminen
// 3. Jahreszahl im Footer

document.documentElement.classList.add('js');

// 1. Einblenden ---------------------------------------------------------------
const revealTargets = document.querySelectorAll('.reveal, .path');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  revealTargets.forEach(el => io.observe(el));
} else {
  revealTargets.forEach(el => el.classList.add('is-in'));
}

// 3. Jahreszahl ----------------------------------------------------------------
const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());

// 2. Suche ----------------------------------------------------------------------
const form = document.getElementById('search');
if (form) initSearch(form);

async function initSearch(form) {
  const treatment = form.elements.behandlung;
  const when = form.elements.wann;
  const date = form.elements.datum;
  const where = form.elements.wo;
  const errorBox = document.getElementById('searchError');
  const button = form.querySelector('button[type="submit"]');
  const buttonLabel = button.querySelector('span');

  const messages = {
    behandlung: 'Bitte wählen Sie eine Behandlung.',
    wo: 'Bitte geben Sie eine Postleitzahl oder einen Ort ein.',
    datum: 'Bitte wählen Sie ein Datum ab heute.',
    ort: 'Diesen Ort kennen wir nicht. Bitte prüfen Sie die Schreibweise oder geben Sie die Postleitzahl ein.',
    netz: 'Die Suche ist gerade nicht erreichbar. Bitte versuchen Sie es in einem Moment noch einmal.'
  };

  // Frühestes Datum: heute (Ortszeit Berlin reicht hier als Browser-Datum)
  const today = new Date();
  date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  function toggleDate() {
    const show = when.value === 'Datum';
    date.hidden = !show;
    date.required = show;
  }
  when.addEventListener('change', toggleDate);
  toggleDate();

  function showError(field, text) {
    errorBox.textContent = text;
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }
  function clearError() {
    errorBox.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(f => f.removeAttribute('aria-invalid'));
  }
  form.addEventListener('input', clearError);
  form.addEventListener('change', clearError);

  // Supabase erst laden, wenn es gebraucht wird: Behandlungen aktualisieren, Ort prüfen.
  let supabasePromise = null;
  const getSupabase = () => (supabasePromise ??= import('./supabase.js').then(m => m.supabase));

  // Behandlungen aus dem Katalog übernehmen (die Liste im HTML ist der Rückfall)
  getSupabase()
    .then(sb => sb.from('treatments').select('slug, name').order('sort_order'))
    .then(({ data }) => {
      if (!data?.length) return;
      const current = treatment.value;
      treatment.replaceChildren(new Option('Bitte wählen', ''), ...data.map(t => new Option(t.name, t.slug)));
      treatment.value = current;
    })
    .catch(() => {});

  form.addEventListener('submit', async event => {
    event.preventDefault();
    clearError();
    if (!treatment.value) return showError(treatment, messages.behandlung);
    if (!where.value.trim()) return showError(where, messages.wo);
    if (when.value === 'Datum' && (!date.value || date.value < date.min)) return showError(date, messages.datum);

    button.setAttribute('aria-busy', 'true');
    button.disabled = true;
    const label = buttonLabel.textContent;
    buttonLabel.textContent = 'Suche …';
    try {
      const sb = await getSupabase();
      const { data: place, error } = await sb.rpc('geocode', { p_query: where.value.trim() });
      if (error) throw error;
      if (!place?.length) return showError(where, messages.ort);
      const query = new URLSearchParams({ behandlung: treatment.value, wann: when.value, wo: where.value.trim(), umkreis: '10' });
      if (when.value === 'Datum') query.set('datum', date.value);
      location.href = `patient/termin-buchen.html?${query}`;
    } catch {
      showError(null, messages.netz);
    } finally {
      button.removeAttribute('aria-busy');
      button.disabled = false;
      buttonLabel.textContent = label;
    }
  });
}
