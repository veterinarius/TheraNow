# TheraNow Sitemap

Die grafische Sitemap liegt in [`sitemap-theranow.svg`](./sitemap-theranow.svg).

**Stand:** 28.12.2026. Anmeldung, Registrierung und Seitenschutz laufen über Supabase Auth (`assets/auth.js`). Die übrigen Seiten zeigen noch Prototyp-Inhalte: Suche, Buchung und Terminlisten lesen und schreiben noch keine Daten (Schritt 4).

## Seiten

| Bereich | Seite | Datei | Später nötig |
|---|---|---|---|
| Öffentlich | Home | `index.html` | – |
| Patient:in | Termin suchen | `patient/termin-suche.html` | ✓ `treatments`, `geocode` (prüft „Wo?“) |
| Patient:in | Freie Termine (Suchergebnisse) | `patient/termin-buchen.html` | ✓ `geocode`, `search_slots` |
| Patient:in | Buchung bestätigen | `patient/buchung-bestaetigen.html` | ✓ `slot_details`, `book_slot`; Benachrichtigung fehlt |
| Patient:in | Termin gebucht (inkl. .ics-Download) | `patient/buchung-bestaetigt.html` | ✓ `appointment_by_token` |
| Patient:in | Anmelden / Registrieren | `patient/patient-login.html` | ✓ Supabase Auth |
| Patient:in | Meine Termine | `patient/meine-termine.html` | ✓ `my_appointments`, `cancel_appointment` |
| Patient:in | Termin ansehen (gebuchter Termin) | `patient/termin-detail.html?id=…` | ✓ `my_appointments`, `cancel_appointment` |
| Patient:in | Mein Profil | `patient/profil.html` | ✓ `profiles`, Supabase Auth (E-Mail, Passwort) |
| Praxis | Praxis registrieren | `praxis/register.html` | ✓ Supabase Auth, `register_practice` |
| Praxis | Praxis-Login | `praxis/praxis-login.html` | ✓ Supabase Auth |
| Praxis | Praxis-Dashboard | `praxis/dashboard.html` | ✓ `availability`, `appointments` |
| Praxis | Praxis-Termine | `praxis/praxis-termine.html` | ✓ `availability`, `appointments`, `cancel_appointment` |
| Praxis | Freien Termin einstellen | `praxis/termin-einstellen.html` | ✓ `services`, `availability` |
| Praxis | Praxisprofil | `praxis/profil.html` | ✓ `practices`, `services`, `profiles`, Supabase Auth (E-Mail, Passwort) |
| Admin | Admin-Login | `admin/admin-login.html` | ✓ Supabase Auth, nur Rolle `admin` |
| Admin | Admin-Dashboard | `admin/dashboard.html` | ✓ wartende Praxen über `admin_practices('pending')`; übrige Kacheln und Support noch Beispielzahlen |
| Admin | Verifizierung | `admin/verifizierung.html` | ✓ `admin_practices()`, `set_practice_status(id, status, grund)` |
| Admin | Admin-Profil | `admin/profil.html` | ✓ `profiles`, Supabase Auth (E-Mail, Passwort) |
| Admin | Praxen, Patienten, Termine, Buchungen, Stornierungen, Support | `admin/*.html` | Platzhalter, noch nicht gebaut |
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
- **Termin ansehen** → Meine Termine (Absagen, Kalendereintrag)
- **Termin gebucht** → Termin suchen, Patient-Login (`?tab=register&email=…`)
- **Patient-Login** → Meine Termine (Anmelden und Registrieren; nach dem Registrieren erscheint ein Willkommens-Hinweis). Mit `?weiter=…` geht es nach dem Login stattdessen zurück auf die Ausgangsseite.
- **Buchungsfluss-Header** (Termin suchen, Freie Termine, Buchung bestätigen) → „Anmelden“ (Patient-Login mit Rücksprung) bzw. „Meine Termine“, wenn angemeldet
- **Buchung bestätigen** → „Schon ein Konto? Anmelden“ (Patient-Login mit Rücksprung auf denselben Termin). Angemeldet werden Name, Telefon und E-Mail übernommen. Gastbuchung bleibt möglich.
- **Termin gebucht:** Angemeldet zeigt die Konto-Karte „In deinem Konto gespeichert“ → Meine Termine statt „Kostenlos registrieren“
- **Meine Termine** → Termin ansehen, Termin suchen, Abmelden (→ Patient-Login)
- **Initialen oben rechts** (Meine Termine, Praxis-Dashboard, Praxis-Termine, alle Admin-Seiten) → Mein Profil, Praxisprofil bzw. Admin-Profil
- **Praxis registrieren** → Praxis-Login (E-Mail vorbelegt, Hinweis zur Freischaltung)
- **Praxis-Login** → Praxis-Dashboard. Der Tab „Registrieren“ führt zu Praxis registrieren.
- **Praxis-Dashboard** ↔ Praxis-Termine → Freien Termin einstellen
- **Footer (alle Seiten):** Rechtslinks. Startseite und Patient:innen-Seiten: Impressum, Datenschutz, AGB, Stornierung, Barrierefreiheit. Praxisseiten: AGB für Praxen statt AGB und Stornierung. Admin: nur Impressum und Datenschutz. Rechtsseiten untereinander: alle sechs.
- **Buchung bestätigen** → AGB, Stornierungsbedingungen, Datenschutz (neuer Tab). **Praxis registrieren** → AGB für Praxen, Datenschutz (neuer Tab).
- Zurück-Links: Freie Termine → Suche, Buchung bestätigen → Freie Termine, Termin ansehen → Meine Termine, Termin einstellen → Dashboard. Abmelden führt jeweils zum Praxis-Login.

## Datenübergabe zwischen den Seiten

Die Seiten übergeben nur Suchkriterien und IDs. Termindaten kommen immer frisch aus der Datenbank und lassen sich nicht über die URL verfälschen.

| Von → Nach | Übergabe |
|---|---|
| Termin suchen → Freie Termine | URL: `behandlung` (Slug, z. B. `krankengymnastik`), `wann` (`Heute`, `Morgen`, `Datum`), `datum`, `wo`, `umkreis`, `zeit` (`Vormittag`, `Nachmittag`, `Abend`, mehrfach) |
| Freie Termine → Buchung bestätigen | URL: `slot` (ID), `lat`/`lng` (Suchort, für die Entfernung), `suche` (für den Zurück-Link) |
| Buchung bestätigen → Termin gebucht | `sessionStorage` `theranow-booking`: Verwaltungsschlüssel und E-Mail. Bewusst nicht in der URL, damit der Schlüssel nicht im Browserverlauf landet. Die Seite zeigt den Termin nur in dem Tab, in dem gebucht wurde. |
| Meine Termine → Termin ansehen | URL: `id` (Termin-ID; nur eigene Termine werden gefunden) |
| Termin gebucht → Patient-Login | `tab=register`, `email` |
| Patient-Login (Registrieren) → Meine Termine | `willkommen=1` |
| Buchungsseiten → Patient-Login | `weiter` (Ausgangsseite inkl. Parameter; nur Seiten im selben Ordner erlaubt) |
| Patient-Login → Ausgangsseite | Parameter der Ausgangsseite + `angemeldet=1` (zeigt einen Hinweis und wird danach aus der URL entfernt) |
| Praxis registrieren → Praxis-Login | `registriert=1`, `email` (Zugangs-E-Mail) |
| Praxis-Dashboard → Termin einstellen | `datum` (vorbelegt) |

## Auffälligkeiten

1. **Anmeldung:** Geschützte Seiten (`<html data-guard>`) prüfen Konto und Rolle und leiten sonst zum passenden Login um (`?weiter=…` für den Rücksprung, `?rolle=falsch` bei falscher Rolle). Jeder Login lässt nur seine Rolle zu.
   - E-Mail-Bestätigung ist aktiv. Nach dem Klick auf den Link landet man auf dem Login (`?bestaetigt=1`) und wird weitergeleitet.
   - Praxis-Registrierung: Die Praxisdaten reisen in `user_metadata.pending_practice` mit; die Praxis wird beim ersten Login angelegt (Status `pending`).
   - Supabase verschickt E-Mails derzeit über den eingebauten Dienst, der nur an Mitglieder des Supabase-Teams zustellt. Für echte Nutzer:innen braucht es eigenes SMTP.
   - Als Gast gebuchte Termine werden noch nicht automatisch einem später angelegten Konto zugeordnet. Gäste können ihren Termin noch nicht selbst absagen (braucht den Link aus der Bestätigungsmail).
2. `admin/dashboard.html` ist nirgends verlinkt und nur per Direktaufruf erreichbar.
3. Die Rechtsseiten sind Gerüste mit markierten Platzhaltern und stehen auf `noindex`. Vor dem Livegang ausfüllen, rechtlich prüfen lassen und `noindex` entfernen.
4. Buchung bestätigen hat zwei getrennte Pflicht-Checkboxen (AGB/Stornierung und Einwilligung für Gesundheitsdaten) und den Button „Termin zahlungspflichtig buchen“. Beide Zustimmungen werden beim Buchen mit AGB-Version und Zeitpunkt an der Buchung gespeichert (`consents`).
5. **Umkreissuche:** „Wo?“ wird über die PLZ-Tabelle (`postal_codes`, GeoNames, CC BY 4.0, Quelle im Impressum) aufgelöst: PLZ, „PLZ Ort“, Ortsname oder Ortsanfang; Umlaute auch als ae/oe/ue/ss. Mehrdeutige Namen nehmen den ersten Treffer (z. B. „Eppendorf“ = Stadt in Sachsen, der Hamburger Stadtteil heißt „Hamburg Eppendorf“); die Ergebnisseite zeigt den erkannten Ort an. Praxen bekommen ihre Koordinaten automatisch aus der PLZ ihrer Adresse.
6. **Praxis-Dashboard:** Das frühere Schnellformular „Lücke einstellen“ führt jetzt zu „Termin einstellen“ (es fehlten Therapeut:in und Preis).
7. **E-Mails:** Weder Buchung noch Absage verschicken bisher E-Mails. Die Seite „Termin gebucht“ behauptet das auch nicht mehr.

## Noch nicht umgesetzt (aus dem Soll-Konzept)

- **Praxis:** Für Praxen (Infoseite), öffentliches Praxisprofil, Behandler, Verfügbarkeit, Team & Einstellungen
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
| Admin: Verifizierung | `practices`, `practice_members`, `profiles`, `services`, `availability`, `appointments` (nur Zählungen) | `admin_practices(status)`, `set_practice_status(id, status, grund)`; Grund bei Ablehnung/Sperre ist für die Praxis sichtbar |

**Rollen:** `patient`, `practice`, `admin`. Die Rolle kommt beim Registrieren aus `user_metadata.role` (nur `patient` oder `practice`). Admins werden ausschließlich in der Datenbank gesetzt.

**Erneute Prüfung:** Ändert eine freigeschaltete Praxis Name oder Adresse, setzt der Trigger `practices_recheck_on_change` sie auf `pending`. `verified_at` bleibt stehen (daran erkennt man die erneute Prüfung), die bisherigen Angaben stehen in `status_reason`.

**Sicherheit (RLS):** Anonym sichtbar sind nur freigeschaltete Praxen (ohne Ansprechpartner), ihre Leistungen und offene künftige Slots. Termine sehen nur die Patient:in, die eigene Praxis und Admins. Buchen, Stornieren, Praxis anlegen und Freischalten laufen nur über die RPC-Funktionen. Der Verwaltungsschlüssel für Gastbuchungen (`manage_token`) ist für niemanden per API lesbar.

**Offen:**
- Geocoding: Adressen und die Suchangabe „Wo?“ brauchen Koordinaten. Ohne Koordinaten erscheint eine Praxis nicht in der Suche. Dafür einen Geocoder mit Sitz in der EU wählen.
- Missbrauchsschutz für Gastbuchungen (z. B. Captcha oder Rate-Limit), da `book_slot` ohne Anmeldung aufrufbar ist.
- Stornofristen aus den Stornierungsbedingungen: Heute ist Stornieren bis Terminbeginn möglich.
- Gäste können ihren Termin noch nicht über den `manage_token` verwalten.
- Demo-Daten vor dem Livegang entfernen (Befehl steht am Ende von `seed.sql`).
