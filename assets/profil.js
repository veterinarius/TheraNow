/* TheraNah: gemeinsame Logik der Profilseiten (patient/profil.html, praxis/profil.html):
   Speichern mit Rückmeldung sowie die Karte „Zugang“ (Anmelde-E-Mail und Passwort). */
import { supabase, errorMessage, showAlert, setBusy, pageUrl } from './auth.js';

// Gleich beim Laden lesen: Supabase leert den Hash, sobald es ihn verarbeitet hat.
const linkResult = new URLSearchParams(location.hash.slice(1));

/** Fehler, dessen Text direkt angezeigt werden darf. */
export class ProfileError extends Error {}

/** Verbindet ein Formular mit save(). save() liefert den Erfolgstext oder wirft einen Fehler. */
export function bindForm(form, save) {
  const alertEl = form.querySelector('.form-alert');
  const button = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    showAlert(alertEl, '');
    setBusy(button, true, 'Wird gespeichert …');
    try {
      showAlert(alertEl, await save(), 'info');
    } catch (error) {
      showAlert(alertEl, error instanceof ProfileError ? error.message : errorMessage(error));
    } finally {
      setBusy(button, false);
      alertEl.scrollIntoView({ block: 'nearest' });
    }
  });
  // Erst jetzt freigeben, sonst würde der Browser das Formular selbst absenden.
  button.disabled = false;
}

/** Wirft den Fehler einer Supabase-Antwort, sonst kommen die Daten zurück. */
export function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

async function checkPassword(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === 'invalid_credentials') throw new ProfileError('Ihr aktuelles Passwort ist falsch.');
  if (error) throw error;
}

/** Karte „Zugang“. page ist die eigene Seite, Ziel der Links aus den Bestätigungsmails. */
export function setupAccess(account, page) {
  const emailForm = document.getElementById('emailForm');
  const passwordForm = document.getElementById('passwordForm');
  const emailField = document.getElementById('loginEmail');
  let currentEmail = account.user.email;
  emailField.value = currentEmail;

  bindForm(emailForm, async () => {
    const email = emailField.value.trim().toLowerCase();
    if (email === currentEmail.toLowerCase()) throw new ProfileError('Das ist bereits Ihre Anmelde-E-Mail.');
    await checkPassword(currentEmail, document.getElementById('emailPassword').value);
    const { user } = unwrap(await supabase.auth.updateUser({ email }, { emailRedirectTo: pageUrl(page) }));
    document.getElementById('emailPassword').value = '';
    if (user.email?.toLowerCase() === email) {
      currentEmail = user.email;
      return 'Ihre Anmelde-E-Mail ist geändert.';
    }
    emailField.value = currentEmail;
    return pendingText(email);
  });

  bindForm(passwordForm, async () => {
    const current = document.getElementById('currentPassword').value;
    await checkPassword(currentEmail, current);
    unwrap(await supabase.auth.updateUser({ password: document.getElementById('newPassword').value, current_password: current }));
    passwordForm.reset();
    return 'Ihr Passwort ist geändert.';
  });

  const alertEl = emailForm.querySelector('.form-alert');
  if (linkResult.has('error_code')) {
    showAlert(alertEl, 'Der Bestätigungslink ist ungültig oder abgelaufen. Bitte ändern Sie die E-Mail-Adresse erneut.');
  } else if (account.user.new_email) {
    showAlert(alertEl, pendingText(account.user.new_email), 'info');
  } else if (linkResult.get('type') === 'email_change') {
    showAlert(alertEl, 'Ihre Anmelde-E-Mail ist geändert.', 'info');
  }
}

const pendingText = email =>
  `Die Änderung auf ${email} ist noch nicht bestätigt. Klicken Sie auf die Links in den E-Mails an Ihre bisherige und Ihre neue Adresse. Bis dahin melden Sie sich mit der bisherigen Adresse an.`;
