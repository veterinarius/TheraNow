// Admin: Praxen prüfen, freischalten, ablehnen oder sperren.
import { supabase, requireRole, errorMessage, showAlert, setBusy } from './auth.js';
import { el, shortDate } from './format.js';

await requireRole('admin');

const STATUS = {
  pending:   { tab: 'Wartend',        pill: 'Wartet auf Prüfung' },
  verified:  { tab: 'Freigeschaltet', pill: 'Freigeschaltet' },
  rejected:  { tab: 'Abgelehnt',      pill: 'Abgelehnt' },
  suspended: { tab: 'Gesperrt',       pill: 'Gesperrt' },
};

const tabsEl = document.getElementById('tabs');
const listEl = document.getElementById('list');
const pageAlert = document.getElementById('pageAlert');

const params = new URLSearchParams(location.search);
let current = STATUS[params.get('status')] ? params.get('status') : 'pending';
let practices = [];

function toast(message) {
  const t = document.getElementById('toast');
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

async function load() {
  const { data, error } = await supabase.rpc('admin_practices');
  if (error) {
    showAlert(pageAlert, `Die Praxen konnten nicht geladen werden. ${errorMessage(error)}`);
    listEl.replaceChildren();
    return;
  }
  showAlert(pageAlert, '');
  practices = data || [];
  render();
}

function renderTabs() {
  tabsEl.replaceChildren(...Object.entries(STATUS).map(([key, s]) => {
    const n = practices.filter(p => p.status === key).length;
    return el('button', {
      type: 'button',
      class: `tab${key === 'pending' && n > 0 ? ' has-pending' : ''}`,
      'aria-pressed': String(key === current),
      onclick: () => {
        current = key;
        const url = new URL(location.href);
        if (key === 'pending') url.searchParams.delete('status'); else url.searchParams.set('status', key);
        history.replaceState(null, '', url);
        render();
      },
    }, s.tab, el('span', { class: 'count' }, n));
  }));
}

/** Nur http(s)-Adressen werden verlinkt; alles andere erscheint als Text. */
function websiteNode(value) {
  if (!value) return el('span', { class: 'muted' }, '–');
  const href = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(href);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error();
    return el('a', { href: url.href, target: '_blank', rel: 'noopener noreferrer' }, value);
  } catch {
    return el('span', {}, value);
  }
}

function fact(label, ...value) {
  return el('div', {}, el('dt', {}, label), el('dd', {}, ...value));
}

function card(p) {
  const s = STATUS[p.status];
  const owner = [p.owner_name, p.owner_phone].filter(Boolean).join(' · ');

  const facts = el('dl', { class: 'facts' },
    el('div', { class: 'wide' },
      el('dt', {}, 'Adresse'),
      el('dd', {}, p.address,
        p.has_location ? null : el('span', { class: 'warn-line' },
          'PLZ nicht gefunden: Die Praxis erscheint auch nach der Freischaltung nicht in der Umkreissuche, bis die Adresse korrigiert ist.'))),
    fact('Ansprechperson', p.contact_person || el('span', { class: 'muted' }, '–')),
    fact('Konto', owner || el('span', { class: 'muted' }, 'kein Konto verknüpft')),
    fact('Telefon', p.phone ? el('a', { href: `tel:${p.phone.replace(/[^\d+]/g, '')}` }, p.phone) : el('span', { class: 'muted' }, '–')),
    fact('E-Mail', p.email ? el('a', { href: `mailto:${p.email}` }, p.email) : el('span', { class: 'muted' }, '–')),
    fact('Website', websiteNode(p.website)),
    fact('Termine', `${p.open_slots} frei · ${p.booked_total} Buchungen insgesamt`),
    el('div', { class: 'wide' },
      el('dt', {}, 'Leistungen'),
      el('dd', {}, p.services.length
        ? el('div', { class: 'chips' }, p.services.map(name => el('span', { class: 'chip' }, name)))
        : el('span', { class: 'muted' }, 'Noch keine Leistungen angelegt'))),
  );

  const meta = [`Registriert am ${shortDate(p.created_at)}`];
  if (p.status === 'verified' && p.verified_at) meta.push(`freigeschaltet am ${shortDate(p.verified_at)}`);
  else if (p.status === 'pending' && p.verified_at) meta.push(`Name oder Adresse geändert am ${shortDate(p.status_changed_at)}`);
  else if (p.status !== 'pending' && p.status_changed_at) meta.push(`${s.pill.toLowerCase()} am ${shortDate(p.status_changed_at)}`);

  const node = el('article', { class: 'card', 'aria-labelledby': `name-${p.id}` },
    el('div', { class: 'card-head' },
      el('div', {}, el('h2', { id: `name-${p.id}` }, p.name), el('p', { class: 'meta' }, meta.join(' · '))),
      el('span', { class: `pill ${p.status}` }, p.status === 'pending' && p.verified_at ? 'Erneute Prüfung' : s.pill)),
    facts,
    p.status_reason && p.status !== 'verified'
      ? el('p', { class: 'reason' }, el('strong', {}, p.status === 'pending' ? 'Geändert. ' : 'Begründung: '), p.status_reason)
      : null,
  );

  const alert = el('div', { class: 'form-alert', role: 'alert', hidden: true });
  const actions = el('div', { class: 'actions' });
  node.append(actions, alert);

  const approve = el('button', { type: 'button', class: 'btn' },
    p.status === 'pending' ? 'Freischalten' : 'Wieder freischalten');
  approve.addEventListener('click', () => change(p, 'verified', null, approve, alert));

  if (p.status === 'verified') {
    actions.append(el('button', { type: 'button', class: 'btn btn-danger', onclick: () => askReason(p, 'suspended', node, actions, alert) }, 'Sperren'));
  } else if (p.status === 'pending') {
    actions.append(approve, el('button', { type: 'button', class: 'btn btn-danger', onclick: () => askReason(p, 'rejected', node, actions, alert) }, 'Ablehnen'));
  } else {
    actions.append(approve);
  }
  return node;
}

/** Ablehnen und Sperren brauchen eine zweite Bestätigung mit optionaler Begründung, ohne Browser-Dialog. */
function askReason(p, status, node, actions, alert) {
  const verb = status === 'rejected' ? 'Ablehnen' : 'Sperren';
  const id = `reason-${p.id}`;
  const textarea = el('textarea', { id, maxlength: '1000', placeholder: status === 'rejected'
    ? 'z. B. Zulassungsnachweis fehlt, Adresse unvollständig …'
    : 'z. B. wiederholte Beschwerden über nicht wahrgenommene Termine …' });
  const confirmBtn = el('button', { type: 'button', class: 'btn btn-danger solid' }, `${verb} bestätigen`);
  const cancelBtn = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Abbrechen');
  const panel = el('div', { class: 'confirm' },
    el('label', { for: id }, 'Begründung ', el('span', { class: 'hint' }, '(optional, die Praxis sieht sie in ihrem Dashboard)')),
    textarea,
    status === 'suspended'
      ? el('p', { class: 'hint' }, 'Die freien Termine der Praxis verschwinden sofort aus der Suche. Bereits gebuchte Termine bleiben bestehen.')
      : null,
    el('div', { class: 'row' }, confirmBtn, cancelBtn));

  actions.hidden = true;
  alert.before(panel);
  textarea.focus();
  cancelBtn.addEventListener('click', () => { panel.remove(); actions.hidden = false; showAlert(alert, ''); });
  confirmBtn.addEventListener('click', () => change(p, status, textarea.value, confirmBtn, alert));
}

async function change(p, status, reason, button, alert) {
  setBusy(button, true, 'Wird gespeichert …');
  showAlert(alert, '');
  const { error } = await supabase.rpc('set_practice_status', {
    p_practice_id: p.id, p_status: status, p_reason: reason || null,
  });
  if (error) {
    setBusy(button, false);
    showAlert(alert, error.code === '42501'
      ? 'Dafür fehlen Ihnen die Admin-Rechte. Bitte melden Sie sich neu an.'
      : errorMessage(error));
    return;
  }
  const done = { verified: 'ist freigeschaltet', rejected: 'wurde abgelehnt', suspended: 'ist gesperrt' }[status];
  toast(`„${p.name}“ ${done}.`);
  await load();
}

function render() {
  renderTabs();
  const shown = practices.filter(p => p.status === current);
  if (!shown.length) {
    const empty = {
      pending: 'Keine Praxis wartet auf Prüfung.',
      verified: 'Noch keine Praxis freigeschaltet.',
      rejected: 'Keine abgelehnten Praxen.',
      suspended: 'Keine gesperrten Praxen.',
    }[current];
    listEl.replaceChildren(el('p', { class: 'empty' }, empty));
    return;
  }
  listEl.replaceChildren(...shown.map(card));
}

await load();
