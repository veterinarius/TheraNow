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

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html`, `patient/`, `praxis/`, `admin/`, `rechtliches/` | Seiten. Jede HTML-Datei wird automatisch Einstiegspunkt (siehe `vite.config.js`). |
| `assets/` | Gemeinsame Styles (`tokens.css`, `site.css`), Schriften, `supabase.js` (Client). Wird von Vite gebündelt. |
| `public/assets/` | Klassische Skripte, die unverändert ausgeliefert werden (Passwort-Button und Feldvergleich). |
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
