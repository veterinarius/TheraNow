# TheraNow

Online-Terminbuchung für Therapiepraxen (Physiotherapie, Ergotherapie, Logopädie …).
Statische HTML-Seiten, gebaut mit [Vite](https://vite.dev), Backend über [Supabase](https://supabase.com) (Region Frankfurt).

Stephan Wegmann

## Einrichten

Voraussetzung: Node.js 22 oder neuer.

```sh
npm install
cp .env.example .env   # Werte aus dem Supabase-Dashboard eintragen
```

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver mit Live-Reload (http://localhost:5173) |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run preview` | Den Build lokal ansehen |
| `npm run supabase -- <befehl>` | Supabase-CLI aus dem Projekt, z. B. `npm run supabase -- db push` |

Die Supabase-CLI läuft bewusst lokal aus `node_modules`, nicht global.

## Lokal testen

`start-server.command` doppelklicken oder im Terminal `open start-server.command`. Das startet den Entwicklungsserver und öffnet die Testübersicht `dev.html` mit Demo-Anmeldung, Testablauf und Links zu allen Seiten.

- Alle Seiten laufen auch über die VS-Code-Erweiterung „Live Server“ und direkt per Doppelklick bzw. `open patient/termin-suche.html`. Dafür sorgt `assets/lokal.js`. Die Datei wird aus `.env` und den Modulen in `assets/` erzeugt und nicht eingecheckt.
- `npm run dev` und `npm run build` halten `assets/lokal.js` aktuell. Läuft keins von beiden, nach Änderungen an `.env` oder an JavaScript in `assets/` einmal `npm run lokal` ausführen (bei Live Server nur nach Änderungen an `.env` oder `assets/supabase.js`).
- Neue Seiten mit Modul-Skript brauchen direkt nach `<meta charset>` die Zeile `<script src="../assets/lokal.js"></script>`. Vite entfernt sie beim Ausliefern und im Build.
- Nur über `start-server.command` gehen die Demo-Anmeldung per Klick und die Rücksprünge aus E-Mails (Registrierung bestätigen, Passwort zurücksetzen), denn Supabase erlaubt dafür nur Port 5173.
- Damit neue Testkonten sofort nutzbar sind, muss im Supabase-Dashboard unter Authentication → Sign In / Providers → Email die Option „Confirm email“ aus sein. Währenddessen kein `supabase config push`, das schaltet sie wieder ein.
- Testdaten landen in der gehosteten Datenbank.
- `dev.html` und die Demo-Zugangsdaten sind nicht Teil des Builds.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html`, `patient/`, `praxis/`, `admin/`, `rechtliches/` | Seiten. Jede HTML-Datei wird automatisch Einstiegspunkt (siehe `vite.config.js`). |
| `assets/` | Gemeinsame Styles (`tokens.css`, `site.css`), Schriften, `supabase.js` (Client). Wird von Vite gebündelt. |
| `assets/password-toggle.js` | Klassisches Skript (Passwort-Button und Feldvergleich), lädt auch ohne Vite. Der Build kopiert es unverändert mit (siehe `vite.config.js`). |
| `assets/auth.js` | Anmeldung, Rollen, Seitenschutz, deutsche Fehlermeldungen. |
| `supabase/` | CLI-Konfiguration (`config.jsonc`, gleicht die Auth-Einstellungen des Projekts ab) und Migrationen (`supabase/migrations/`). |
| `SITEMAP.md` | Seitenübersicht, Datenfluss, offene Punkte. |

## Supabase verwenden

In einer Seite mit Modul-Skript:

```html
<script type="module">
  import { supabase } from '../assets/supabase.js';
</script>
```

## Anmeldung und Demo-Konten

Geschützte Seiten tragen `<html data-guard>` und rufen `requireRole('patient' | 'practice' | 'admin')` aus `assets/auth.js` auf.

Zum Testen gibt es drei bestätigte Demo-Konten (Patient:in, Praxis „Physiotherapie Müller“, Admin). Adressen und Passwörter stehen in der lokalen Datei `.env.demo`, die nicht eingecheckt wird.

Ein eigenes Admin-Konto: normal als Patient:in registrieren, dann in der Datenbank
`update public.profiles set role = 'admin' where id = (select id from auth.users where email = '…');`

## Sicherheit

Das Repository ist öffentlich.

- `.env` wird nicht eingecheckt. Ins Frontend gehört nur der öffentliche Publishable- bzw. `anon`-Schlüssel.
- Der `service_role`-Schlüssel und das Datenbank-Passwort gehören nie in den Code oder ins Repository.
- Alle Tabellen bekommen Row-Level-Security, bevor echte Daten hineinkommen.
