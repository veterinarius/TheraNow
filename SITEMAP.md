# TheraNow Sitemap

Die grafische Sitemap liegt in [`sitemap-theranow.svg`](./sitemap-theranow.svg).

**Stand:** 28.12.2026. Anmeldung, Registrierung und Seitenschutz laufen über Supabase Auth (`assets/auth.js`). Die übrigen Seiten zeigen noch Prototyp-Inhalte: Suche, Buchung und Terminlisten lesen und schreiben noch keine Daten (Schritt 4).

## Seiten

| Bereich | Seite | Datei | Später nötig |
|---|---|---|---|
| Öffentlich | Home | `index.html` | – |
| Patient:in | Termin suchen | `patient/termin-suche.html` | – |
| Patient:in | Freie Termine (Suchergebnisse) | `patient/termin-buchen.html` | `practices`, `services`, `availability` |
| Patient:in | Buchung bestätigen | `patient/buchung-bestaetigen.html` | `appointments`, Benachrichtigung |
| Patient:in | Termin gebucht (inkl. .ics-Download) | `patient/buchung-bestaetigt.html` | – (Daten aus URL-Parametern) |
| Patient:in | Anmelden / Registrieren | `patient/patient-login.html` | ✓ Supabase Auth |
| Patient:in | Meine Termine | `patient/meine-termine.html` | `profiles`, `appointments` |
| Patient:in | Termin ansehen | `patient/termin-detail.html?id=…` | `appointments` |
| Praxis | Praxis registrieren | `praxis/register.html` | ✓ Supabase Auth, `register_practice` |
| Praxis | Praxis-Login | `praxis/praxis-login.html` | ✓ Supabase Auth |
| Praxis | Praxis-Dashboard | `praxis/dashboard.html` | aggregierte Praxis- und Termindaten |
| Praxis | Praxis-Termine | `praxis/praxis-termine.html` | `appointments`, `availability` |
| Praxis | Freien Termin einstellen | `praxis/termin-einstellen.html` | `availability` |
| Admin | Admin-Login | `admin/admin-login.html` | ✓ Supabase Auth, nur Rolle `admin` |
| Admin | Admin-Dashboard | `admin/dashboard.html` | alle Tabellen, Admin-Rolle |
| Admin | Praxen, Verifizierung, Patienten, Termine, Buchungen, Stornierungen, Support | `admin/*.html` | Platzhalter, noch nicht gebaut |
| Konto | Neues Passwort (Link aus der E-Mail) | `passwort-neu.html` | ✓ Supabase Auth |
| Rechtlich | Impressum | `rechtliches/impressum.html` | Angaben ausfüllen |
| Rechtlich | Datenschutzerklärung | `rechtliches/datenschutz.html` | Anbieter (Hosting, E-Mail) und Fristen eintragen |
| Rechtlich | AGB für Patient:innen | `rechtliches/agb.html` | rechtlich prüfen |
| Rechtlich | AGB für Praxen | `rechtliches/agb-praxen.html` | Preismodell, rechtlich prüfen |
| Rechtlich | Stornierungsbedingungen | `rechtliches/stornierung.html` | rechtlich prüfen |
| Rechtlich | Erklärung zur Barrierefreiheit | `rechtliches/barrierefreiheit.html` | Ergebnis einer Prüfung eintragen |

## Vorhandene Links

- **Home** → Termin suchen, Patient-Login, Praxis registrieren, Praxis-Login
- **Buchungsfluss:** Termin suchen → Freie Termine → Buchung bestätigen → Termin gebucht
- **Termin ansehen** → Buchung bestätigen („Jetzt verbindlich buchen“)
- **Termin gebucht** → Termin suchen, Patient-Login (`?tab=register&email=…`)
- **Patient-Login** → Meine Termine (Anmelden und Registrieren; nach dem Registrieren erscheint ein Willkommens-Hinweis). Mit `?weiter=…` geht es nach dem Login stattdessen zurück auf die Ausgangsseite.
- **Buchungsfluss-Header** (Termin suchen, Freie Termine, Buchung bestätigen) → „Anmelden“ (Patient-Login mit Rücksprung) bzw. „Meine Termine“, wenn angemeldet
- **Buchung bestätigen** → „Schon ein Konto? Anmelden“ (Patient-Login mit Rücksprung auf denselben Termin). Angemeldet werden Name, Telefon und E-Mail übernommen. Gastbuchung bleibt möglich.
- **Termin gebucht:** Angemeldet zeigt die Konto-Karte „In deinem Konto gespeichert“ → Meine Termine statt „Kostenlos registrieren“
- **Meine Termine** → Termin ansehen, Termin suchen, Abmelden (→ Patient-Login)
- **Praxis registrieren** → Praxis-Login (E-Mail vorbelegt, Hinweis zur Freischaltung)
- **Praxis-Login** → Praxis-Dashboard. Der Tab „Registrieren“ führt zu Praxis registrieren.
- **Praxis-Dashboard** ↔ Praxis-Termine → Freien Termin einstellen
- **Footer (alle Seiten):** Rechtslinks. Startseite und Patient:innen-Seiten: Impressum, Datenschutz, AGB, Stornierung, Barrierefreiheit. Praxisseiten: AGB für Praxen statt AGB und Stornierung. Admin: nur Impressum und Datenschutz. Rechtsseiten untereinander: alle sechs.
- **Buchung bestätigen** → AGB, Stornierungsbedingungen, Datenschutz (neuer Tab). **Praxis registrieren** → AGB für Praxen, Datenschutz (neuer Tab).
- Zurück-Links: Freie Termine → Suche, Buchung bestätigen → Freie Termine, Termin ansehen → Meine Termine, Termin einstellen → Dashboard. Abmelden führt jeweils zum Praxis-Login.

## Datenübergabe zwischen den Seiten

Bis Supabase angebunden ist, werden Termin- und Login-Daten per URL-Parameter weitergegeben:

| Von → Nach | Parameter |
|---|---|
| Termin suchen → Freie Termine | `behandlung`, `wann`, `datum` (nur bei „Datum auswählen“), `wo`, `umkreis`, `zeit` |
| Freie Termine / Termin ansehen → Buchung bestätigen | `praxis`, `behandlung`, `datum` (ISO), `zeit`, `dauer`, `preis`, `entfernung`, `adresse`, `suche` (für den Zurück-Link) |
| Buchung bestätigen → Termin gebucht | wie oben ohne `suche`, zusätzlich `email` |
| Termin gebucht → Patient-Login | `tab=register`, `email` |
| Patient-Login (Registrieren) → Meine Termine | `willkommen=1` |
| Buchungsseiten → Patient-Login | `weiter` (Ausgangsseite inkl. Parameter; nur Seiten im Ordner `patient/` erlaubt) |
| Patient-Login → Ausgangsseite | Parameter der Ausgangsseite + `angemeldet=1` (zeigt einen Hinweis und wird danach aus der URL entfernt) |
| Praxis registrieren → Praxis-Login | `registriert=1`, `email` (Zugangs-E-Mail) |

Ohne Parameter zeigen „Buchung bestätigen“ und „Termin gebucht“ den Demo-Termin (Physiotherapie Müller, 24.08., 14:00 Uhr).

## Auffälligkeiten

1. **Anmeldung:** Geschützte Seiten (`<html data-guard>`) prüfen Konto und Rolle und leiten sonst zum passenden Login um (`?weiter=…` für den Rücksprung, `?rolle=falsch` bei falscher Rolle). Jeder Login lässt nur seine Rolle zu.
   - E-Mail-Bestätigung ist aktiv. Nach dem Klick auf den Link landet man auf dem Login (`?bestaetigt=1`) und wird weitergeleitet.
   - Praxis-Registrierung: Die Praxisdaten reisen in `user_metadata.pending_practice` mit; die Praxis wird beim ersten Login angelegt (Status `pending`).
   - Supabase verschickt E-Mails derzeit über den eingebauten Dienst, der nur an Mitglieder des Supabase-Teams zustellt. Für echte Nutzer:innen braucht es eigenes SMTP.
   - Als Gast gebuchte Termine werden noch nicht automatisch einem später angelegten Konto zugeordnet.
   - „Termin ansehen“ ist im Prototyp halb Termin-, halb Slot-Ansicht („Jetzt verbindlich buchen“). In Schritt 4 klären.
2. `admin/dashboard.html` ist nirgends verlinkt und nur per Direktaufruf erreichbar.
3. Die Rechtsseiten sind Gerüste mit markierten Platzhaltern und stehen auf `noindex`. Vor dem Livegang ausfüllen, rechtlich prüfen lassen und `noindex` entfernen.
4. Buchung bestätigen hat zwei getrennte Pflicht-Checkboxen (AGB/Stornierung und Einwilligung für Gesundheitsdaten) und den Button „Termin zahlungspflichtig buchen“. Mit Supabase beide Zustimmungen samt AGB-Version und Zeitpunkt speichern.

## Noch nicht umgesetzt (aus dem Soll-Konzept)

- **Patient:in:** Profil & Einstellungen
- **Praxis:** Für Praxen (Infoseite), Praxisprofil, Leistungen & Behandler, Verfügbarkeit, Team & Einstellungen
- **Öffentlich:** Über uns, Hilfe, Kontakt, FAQ

## Supabase

Schema: `supabase/migrations/20261228132521_grundschema.sql`, Demo-Daten: `supabase/seed.sql` (5 fiktive Hamburger Praxen, davon 4 freigeschaltet, rund 240 freie Slots für 14 Tage).

| Seitenbereich | Tabellen | Funktion (RPC) |
|---|---|---|
| Login / Registrierung | Auth, `profiles` (per Trigger), `consents` | – |
| Terminsuche / Freie Termine | `practices`, `services`, `availability`, `treatments` | `search_slots(lat, lng, radius, behandlung, von, bis, tageszeiten)` |
| Buchung (mit und ohne Konto) | `appointments`, `consents` | `book_slot(...)` |
| Meine Termine / Termin ansehen | `appointments` | `cancel_appointment(id, grund)` |
| Praxis registrieren | `practices`, `practice_members`, `services` | `register_practice(...)` |
| Praxis-Termine / Termin einstellen | `availability`, `appointments` | direkt per Insert/Update (RLS) |
| Admin: Verifizierung | `practices` | `set_practice_status(id, status)` |

**Rollen:** `patient`, `practice`, `admin`. Die Rolle kommt beim Registrieren aus `user_metadata.role` (nur `patient` oder `practice`). Admins werden ausschließlich in der Datenbank gesetzt.

**Sicherheit (RLS):** Anonym sichtbar sind nur freigeschaltete Praxen (ohne Ansprechpartner), ihre Leistungen und offene künftige Slots. Termine sehen nur die Patient:in, die eigene Praxis und Admins. Buchen, Stornieren, Praxis anlegen und Freischalten laufen nur über die RPC-Funktionen. Der Verwaltungsschlüssel für Gastbuchungen (`manage_token`) ist für niemanden per API lesbar.

**Offen:**
- Geocoding: Adressen und die Suchangabe „Wo?“ brauchen Koordinaten. Ohne Koordinaten erscheint eine Praxis nicht in der Suche. Dafür einen Geocoder mit Sitz in der EU wählen.
- Missbrauchsschutz für Gastbuchungen (z. B. Captcha oder Rate-Limit), da `book_slot` ohne Anmeldung aufrufbar ist.
- Stornofristen aus den Stornierungsbedingungen: Heute ist Stornieren bis Terminbeginn möglich.
- Gäste können ihren Termin noch nicht über den `manage_token` verwalten.
- Demo-Daten vor dem Livegang entfernen (Befehl steht am Ende von `seed.sql`).
