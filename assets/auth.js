/* TheraNah: Anmeldung, Rollen und Seitenschutz über Supabase Auth.

   Einbinden in Seiten mit <script type="module">:
     import { requireRole, renderAuthUi } from '../assets/auth.js';

   Geschützte Seiten tragen <html data-guard>, damit sie unsichtbar bleiben, bis die Anmeldung geprüft ist
   (Regel in site.css). Den eigentlichen Datenschutz macht Row-Level-Security in der Datenbank.

   Im HTML:
   - <a data-auth-link>: „Anmelden“ (mit Rücksprung zur aktuellen Seite) oder, wenn angemeldet, „Meine Termine“.
   - <a data-logout href="…">: meldet ab und geht danach zu href.
   - .avatar: zeigt die Initialen des Kontos; als <a href="profil.html"> führt es zum Profil. */
import { supabase } from './supabase.js';

export { supabase };

/** Version der AGB/Stornierungsbedingungen, der beim Registrieren und Buchen zugestimmt wird.
    Bei jeder inhaltlichen Änderung der Rechtstexte erhöhen. */
export const TERMS_VERSION = '2026-12-entwurf';

/** Stornofrist für Patient:innen in Stunden (muss zu private.patient_cancel_window() in der Datenbank passen). */
export const CANCEL_WINDOW_HOURS = 6;

// Wurzel der Website, egal ob im Dev-Server (/assets/auth.js) oder im Build (dist/assets/auth-xyz.js).
const ROOT = new URL(/* @vite-ignore */ '../', import.meta.url);

/** Absolute URL zu einer Seite, relativ zur Website-Wurzel, z. B. pageUrl('patient/meine-termine.html'). */
export function pageUrl(path) {
  return new URL(path, ROOT).href;
}

const HOME_BY_ROLE = {
  patient: 'patient/meine-termine.html',
  practice: 'praxis/dashboard.html',
  admin: 'admin/dashboard.html',
};

const LOGIN_BY_ROLE = {
  patient: 'patient/patient-login.html',
  practice: 'praxis/praxis-login.html',
  admin: 'admin/admin-login.html',
};

export function homeUrl(role) {
  return pageUrl(HOME_BY_ROLE[role] || 'index.html');
}

// --- Konto ------------------------------------------------------------------

let accountPromise = null;

/** Angemeldetes Konto mit Profil, oder null. Das Ergebnis wird pro Seitenaufruf zwischengespeichert. */
export function getAccount({ fresh = false } = {}) {
  if (!accountPromise || fresh) accountPromise = loadAccount();
  return accountPromise;
}

async function loadAccount() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, role, first_name, last_name, phone, postal_code')
    .eq('id', session.user.id)
    .single();
  if (error || !profile) return null;
  return { user: session.user, profile };
}

export function displayName(account) {
  const p = account?.profile;
  return [p?.first_name, p?.last_name].filter(Boolean).join(' ') || account?.user?.email || '';
}

export function initials(account) {
  const name = displayName(account);
  return name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
}

export async function signOut() {
  accountPromise = null;
  await supabase.auth.signOut();
}

// --- Rücksprung -------------------------------------------------------------

/** Erlaubt nur Seiten im selben Ordner (z. B. "buchung-bestaetigen.html?…"), keine fremden Adressen. */
export function safeReturn(value) {
  if (!value) return null;
  return /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(value) ? value : null;
}

/** Aktuelle Seite als Rücksprungziel (Dateiname + Query, ohne Hilfsparameter). */
export function currentPageForReturn() {
  const query = new URLSearchParams(location.search);
  ['angemeldet', 'rolle'].forEach(k => query.delete(k));
  const page = location.pathname.split('/').pop() || 'index.html';
  return page + (query.size ? `?${query}` : '');
}

/** Login-URL im selben Ordner mit Rücksprung zur aktuellen Seite. */
export function loginUrl(role = 'patient', extra = {}) {
  const page = LOGIN_BY_ROLE[role].split('/').pop();
  const p = new URLSearchParams(extra);
  p.set('weiter', currentPageForReturn());
  return `${page}?${p}`;
}

// --- Seitenschutz -----------------------------------------------------------

/** Lässt die Seite nur für die angegebene Rolle zu. Sonst geht es zum passenden Login.
    Gibt das Konto zurück und macht die Seite sichtbar. */
export async function requireRole(role) {
  const account = await getAccount();
  if (!account) {
    location.replace(loginUrl(role));
    return new Promise(() => {});  // Seite bleibt verborgen, bis die Weiterleitung greift
  }
  if (account.profile.role !== role) {
    location.replace(loginUrl(role, { rolle: 'falsch' }));
    return new Promise(() => {});
  }
  document.documentElement.removeAttribute('data-guard');
  renderAuthUi(account);
  return account;
}

/** Füllt Login-Link, Avatar und Abmelden-Links. */
export async function renderAuthUi(account) {
  if (account === undefined) account = await getAccount();
  const isPatient = account?.profile.role === 'patient';

  document.querySelectorAll('[data-auth-link]').forEach(a => {
    if (isPatient) {
      a.textContent = 'Meine Termine';
      a.href = 'meine-termine.html';
    } else {
      a.textContent = 'Anmelden';
      a.href = loginUrl('patient');
    }
  });

  if (account) {
    document.querySelectorAll('.avatar').forEach(el => {
      el.textContent = initials(account);
      el.title = displayName(account);
      if (el.matches('a')) {
        el.title = `Profil: ${displayName(account)}`;
        el.setAttribute('aria-label', `Profil von ${displayName(account)} ansehen und ändern`);
      }
    });
  }

  document.querySelectorAll('[data-logout]').forEach(a => {
    if (a.dataset.logoutBound) return;
    a.dataset.logoutBound = '1';
    a.addEventListener('click', async e => {
      e.preventDefault();
      await signOut();
      location.href = a.href;
    });
  });
}

// --- Postleitzahl ---------------------------------------------------------------

/** Orte zu einer fünfstelligen PLZ aus der PLZ-Tabelle (leer, wenn es die PLZ nicht gibt).
    Wirft bei Netzwerkfehlern, damit eine fehlende Verbindung nicht als „unbekannte PLZ“ gemeldet wird. */
export async function placesForPostalCode(plz) {
  if (!/^\d{5}$/.test(plz)) return [];
  const { data, error } = await supabase.from('postal_codes').select('place_name').eq('postal_code', plz);
  if (error) throw error;
  return [...new Set((data || []).map(r => r.place_name))];
}

/** PLZ-Feld prüfen; ist ein Stadtfeld angegeben und leer, wird es mit dem Ort zur PLZ gefüllt.
    Gibt true zurück, wenn die PLZ gültig ist. Meldung erscheint als Browser-Hinweis am Feld. */
export async function checkPostalCode(plzInput, cityInput = null) {
  const plz = plzInput.value.trim();
  plzInput.setCustomValidity('');
  if (!plz) return false;
  if (!/^\d{5}$/.test(plz)) {
    plzInput.setCustomValidity('Bitte geben Sie eine fünfstellige Postleitzahl ein.');
    return false;
  }
  let places;
  try { places = await placesForPostalCode(plz); } catch { return true; } // offline: Server prüft beim Speichern
  if (!places.length) {
    plzInput.setCustomValidity('Diese Postleitzahl kennen wir nicht. Bitte prüfen Sie die Eingabe.');
    return false;
  }
  // Große Städte führen Stadtteile als eigene Orte ("Hamburg", "Hamburg Rotherbaum"): dann den Stadtnamen nehmen.
  const [shortest] = [...places].sort((x, y) => x.length - y.length);
  const city = places.every(p => p === shortest || p.startsWith(shortest + ' ')) ? shortest : null;
  if (cityInput && !cityInput.value.trim() && city) cityInput.value = city;
  return true;
}

/** Verknüpft PLZ- und Stadtfeld: prüft beim Verlassen des Feldes und füllt die Stadt vor. */
export function wirePostalCode(plzInput, cityInput = null) {
  plzInput.addEventListener('input', () => plzInput.setCustomValidity(''));
  plzInput.addEventListener('change', () => checkPostalCode(plzInput, cityInput));
}

// --- Praxis-Registrierung abschließen ----------------------------------------

/** Legt die Praxis an, deren Daten bei der Registrierung in user_metadata.pending_practice gespeichert wurden.
    Nötig, weil bei aktiver E-Mail-Bestätigung erst nach dem ersten Login eine Sitzung besteht. */
export async function completePracticeRegistration(account) {
  if (account?.profile.role !== 'practice') return { done: false };
  const { count } = await supabase
    .from('practice_members')
    .select('practice_id', { count: 'exact', head: true })
    .eq('user_id', account.user.id);
  if (count > 0) return { done: true };

  const pending = account.user.user_metadata?.pending_practice;
  if (!pending) return { done: false, missing: true };

  // Registrierungen von vor dem 30.12.2026 haben nur eine einzeilige Adresse ("Straße, PLZ Stadt").
  let { street, postal_code: postalCode, city } = pending;
  if (!street && pending.address) {
    const m = pending.address.trim().match(/^(.+?),?\s+(\d{5})\s+(.+)$/);
    if (m) [, street, postalCode, city] = m;
  }

  const { error } = await supabase.rpc('register_practice', {
    p_name: pending.name,
    p_contact_person: pending.contact_person,
    p_street: street || '',
    p_postal_code: postalCode || '',
    p_city: city || '',
    p_phone: pending.phone,
    p_email: pending.email,
    p_website: pending.website || null,
    p_treatments: pending.treatments || [],
    p_other_service: pending.other_service || null,
    p_terms_version: pending.terms_version || TERMS_VERSION,
  });
  if (error) return { done: false, error };
  await supabase.auth.updateUser({ data: { pending_practice: null } });
  return { done: true, created: true };
}

// --- Registrierung -----------------------------------------------------------

/** Bei aktiver E-Mail-Bestätigung meldet Supabase für eine schon registrierte Adresse trotzdem Erfolg,
    legt aber nichts an und verschickt keine Mail. Erkennbar an einem Nutzer ohne Identitäten. */
export function isExistingAccountSignup(data) {
  return !!data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0;
}

// --- Fehlermeldungen ---------------------------------------------------------

const MESSAGES = {
  invalid_credentials: 'E-Mail-Adresse oder Passwort ist falsch.',
  email_not_confirmed: 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Den Link dafür haben wir Ihnen per E-Mail geschickt.',
  user_already_exists: 'Für diese E-Mail-Adresse gibt es bereits ein Konto. Melden Sie sich an oder setzen Sie Ihr Passwort zurück.',
  email_exists: 'Für diese E-Mail-Adresse gibt es bereits ein Konto. Melden Sie sich an oder setzen Sie Ihr Passwort zurück.',
  weak_password: 'Das Passwort ist zu schwach. Bitte nutzen Sie mindestens 8 Zeichen.',
  same_password: 'Das neue Passwort muss sich vom bisherigen unterscheiden.',
  email_address_invalid: 'Diese E-Mail-Adresse wird nicht akzeptiert.',
  over_email_send_rate_limit: 'Es wurden gerade zu viele E-Mails verschickt. Bitte versuchen Sie es in ein paar Minuten erneut.',
  over_request_rate_limit: 'Zu viele Versuche. Bitte warten Sie kurz und versuchen Sie es dann erneut.',
  signup_disabled: 'Die Registrierung ist gerade nicht möglich.',
  otp_expired: 'Der Link ist abgelaufen. Bitte fordere einen neuen an.',
};

/** Verständliche deutsche Meldung zu einem Supabase-Fehler. */
export function errorMessage(error) {
  if (!error) return '';
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.hint === 'unknown_postal_code') return 'Diese Postleitzahl kennen wir nicht. Bitte prüfen Sie die Adresse.';
  if (/invalid login credentials/i.test(error.message)) return MESSAGES.invalid_credentials;
  if (/email not confirmed/i.test(error.message)) return MESSAGES.email_not_confirmed;
  if (/already registered/i.test(error.message)) return MESSAGES.user_already_exists;
  if (/failed to fetch|network/i.test(error.message)) return 'Keine Verbindung zum Server. Bitte prüfen Sie Ihre Internetverbindung.';
  return 'Das hat leider nicht geklappt. Bitte versuchen Sie es erneut.';
}

/** Zeigt eine Meldung in einem .form-alert-Element (oder blendet es aus, wenn message leer ist). */
export function showAlert(el, message, kind = 'error') {
  if (!el) return;
  el.textContent = message || '';
  el.hidden = !message;
  el.classList.toggle('form-alert--info', kind === 'info');
}

/**
 * Hinweis zum Freischaltungsstatus einer Praxis für die Praxis-Seiten.
 * Liefert { message, kind } oder null, wenn die Praxis freigeschaltet ist.
 * context 'einstellen': Formular zum Einstellen freier Termine.
 */
export function practiceStatusNotice(practice, context) {
  if (!practice || practice.status === 'verified') return null;
  const text = practice.status_reason?.trim();
  const reason = text ? ` Begründung: ${text}${/[.!?]$/.test(text) ? '' : '.'}` : '';
  const contact = ' Bei Fragen erreichen Sie uns über die Kontaktdaten im Impressum.';
  switch (practice.status) {
    case 'pending':
      // Schon einmal freigeschaltet: Name oder Adresse wurden geändert (Trigger practices_recheck_on_change).
      if (practice.verified_at) {
        return {
          kind: 'info',
          message: context === 'einstellen'
            ? 'Sie haben Name oder Adresse Ihrer Praxis geändert, deshalb prüfen wir sie erneut. Sie können schon Termine einstellen. Patient:innen sehen sie, sobald wir die Änderung freigegeben haben.'
            : 'Sie haben Name oder Adresse Ihrer Praxis geändert, deshalb prüfen wir sie erneut. Bis zur Freigabe sind Ihre freien Termine für Patient:innen nicht sichtbar. Bereits gebuchte Termine bleiben bestehen.',
        };
      }
      return {
        kind: 'info',
        message: context === 'einstellen'
          ? 'Ihre Praxis wird noch geprüft. Sie können schon Termine einstellen. Patient:innen sehen sie, sobald wir Ihre Praxis freigeschaltet haben.'
          : 'Ihre Praxis wird noch geprüft. Freie Termine sind erst nach der Freischaltung für Patient:innen sichtbar.',
      };
    case 'rejected':
      return { kind: 'error', message: `Ihre Praxis wurde nicht freigeschaltet. Ihre Termine sind für Patient:innen nicht sichtbar.${reason}${contact}` };
    case 'suspended':
      return { kind: 'error', message: `Ihre Praxis ist derzeit gesperrt. Ihre freien Termine sind für Patient:innen nicht sichtbar. Bereits gebuchte Termine bleiben bestehen.${reason}${contact}` };
    default:
      return null;
  }
}

/** Sperrt einen Button während einer Anfrage. */
export function setBusy(button, busy, busyText) {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.textContent;
    if (busyText) button.textContent = busyText;
  } else if (button.dataset.label) {
    button.textContent = button.dataset.label;
  }
  button.disabled = busy;
  button.setAttribute('aria-busy', String(busy));
}
