# TheraNow Sitemap

Die grafische Sitemap liegt in [`sitemap-theranow.svg`](./sitemap-theranow.svg).

**Stand:** 29.11.2026. Alle Seiten sind statische HTML-Prototypen. Patient:innen- und Praxisseiten sind durchgehend verlinkt, Formulare speichern aber noch nichts. Supabase ist noch nicht angebunden.

## Seiten

| Bereich | Seite | Datei | Später nötig |
|---|---|---|---|
| Öffentlich | Home | `index.html` | – |
| Patient:in | Termin suchen | `patient/termin-suche.html` | – |
| Patient:in | Freie Termine (Suchergebnisse) | `patient/termin-buchen.html` | `practices`, `services`, `availability` |
| Patient:in | Buchung bestätigen | `patient/buchung-bestaetigen.html` | `appointments`, Benachrichtigung |
| Patient:in | Termin gebucht (inkl. .ics-Download) | `patient/buchung-bestaetigt.html` | – (Daten aus URL-Parametern) |
| Patient:in | Anmelden / Registrieren | `patient/patient-login.html` | Auth |
| Patient:in | Meine Termine | `patient/meine-termine.html` | `profiles`, `appointments` |
| Patient:in | Termin ansehen | `patient/termin-detail.html?id=…` | `appointments` |
| Praxis | Praxis registrieren | `praxis/register.html` | Auth, `practices`, `services` |
| Praxis | Praxis-Login | `praxis/praxis-login.html` | Auth |
| Praxis | Praxis-Dashboard | `praxis/dashboard.html` | aggregierte Praxis- und Termindaten |
| Praxis | Praxis-Termine | `praxis/praxis-termine.html` | `appointments`, `availability` |
| Praxis | Freien Termin einstellen | `praxis/termin-einstellen.html` | `availability` |
| Admin | Admin-Dashboard | `admin/dashboard.html` | alle Tabellen, Admin-Rolle |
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

1. Die Logins prüfen noch keine Zugangsdaten: Anmelden führt immer zu „Meine Termine“ (oder zurück zur Ausgangsseite) bzw. zum Praxis-Dashboard.
   Der Patient:innen-Anmeldezustand ist bis Supabase ein Demo-Zustand in `assets/patient-session.js` (sessionStorage, Demo-Konto „Anna Meyer“ bzw. die Daten aus der Registrierung). Später durch Supabase Auth ersetzen. Als Gast gebuchte Termine müssen dann über die bestätigte E-Mail-Adresse einem Konto zugeordnet werden.
2. `admin/dashboard.html` ist nirgends verlinkt und nur per Direktaufruf erreichbar.
3. Die Rechtsseiten sind Gerüste mit markierten Platzhaltern und stehen auf `noindex`. Vor dem Livegang ausfüllen, rechtlich prüfen lassen und `noindex` entfernen.
4. Buchung bestätigen hat zwei getrennte Pflicht-Checkboxen (AGB/Stornierung und Einwilligung für Gesundheitsdaten) und den Button „Termin zahlungspflichtig buchen“. Mit Supabase beide Zustimmungen samt AGB-Version und Zeitpunkt speichern.

## Noch nicht umgesetzt (aus dem Soll-Konzept)

- **Patient:in:** Profil & Einstellungen
- **Praxis:** Für Praxen (Infoseite), Praxisprofil, Leistungen & Behandler, Verfügbarkeit, Team & Einstellungen
- **Öffentlich:** Über uns, Hilfe, Kontakt, FAQ

## Supabase (geplant)

| Seitenbereich | Supabase-Funktion |
|---|---|
| Login / Registrierung | Auth |
| Patientenkonto | `profiles`, `appointments` |
| Terminsuche / Ergebnisse | `practices`, `services`, `availability` |
| Buchung | `appointments`, optional Edge Function für Benachrichtigungen |
| Praxis-Dashboard | aggregierte Praxis- und Termindaten |
| Praxis-Termine / Termin einstellen | `appointments`, `availability` |
| Admin | Verifizierung (`practices`), Support, Stornierungen; eigene Admin-Rolle |

Alle geschützten Bereiche (Patient:innen-Konto, Praxis, Admin) müssen über Supabase Auth und passende Row-Level-Security-Regeln abgesichert werden.
