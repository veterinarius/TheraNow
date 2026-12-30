# Website-Status

Diese Datei hält fest, wo das Projekt steht. Der Skill `website-bauen` liest sie bei jedem Aufruf und macht dort weiter.

Status: ✅ erledigt · 🔄 läuft · ⬜ offen

| Phase | Name | Status | Datum |
|---|---|---|---|
| 0 | Einrichten | ✅ | 29.12.2026 |
| 1 | Fundament | ✅ | 29.12.2026 |
| 2 | Recherche | ✅ | 30.12.2026 |
| 3 | Texte | ✅ | 30.12.2026 |
| 4 | Design-Richtung | ✅ | 30.12.2026 |
| 5 | Bauen | ⬜ | |
| 6 | Prüfen und Feinschliff | ⬜ | |
| 7 | Livegang | ⬜ | |
| 8 | Danach | ⬜ | |

## Ausgangslage

- Bestehende Website oder Marke: Marke TheraNow vorhanden (Name, Logo-Zeichen „T“ im grünen Quadrat, Farben und Schriften im Code). Noch keine Live-Seite. Der Klick-Prototyp ist zur Buchungs-App mit Supabase ausgebaut (Suche, Buchung, Praxis- und Admin-Bereich).
- Umfang des Prozesses: öffentliche Seiten (Startseite, Infoseiten, „Für Praxen“) mit Texten, Recherche und Design; App-Seiten nur optisch angleichen; danach Livegang der ganzen Plattform.
- Hauptziel der Seite: Patient:innen finden und buchen kurzfristige Therapietermine. Praxen bekommen eine eigene Seite „Für Praxen“ mit Registrierung.
- Hosting: Webspace mit Sitz in der EU (z. B. all-inkl, IONOS, Hostinger), Anbieter wird in Phase 7 gewählt. Statischer Vite-Build aus `dist/`; Daten in Supabase (eu-central-1, Frankfurt).
- Werkzeuge: impeccable ✅ · Playwright ✅ (Python-Umgebung `~/.venvs/website-bauen`, nutzt das installierte Chrome: Skripte mit `--chrome` aufrufen) · DataForSEO ➖ (bewusst ohne, Recherche von Hand) · Hosting-MCP ⬜ · Formular-Ziel ⬜

## Marke

Gemessen am 29.12.2026 mit `marke_auslesen.py` auf Startseite und Terminsuche (lokal). Rohdaten: `recherche/marke/`.

| Rolle | Wert |
|---|---|
| Hauptfarbe | `#0C7F6D` (alle Buttons und Linkflächen), dunkler Ton `#08705F` für Text-Links |
| Akzent | `#DFF5EF` (helle Grün-Fläche), Rand `#C3E6DC` |
| helle Fläche | `#F5F8F7` bzw. `#F7FAF8` (Seitenhintergrund), Karten `#FFFFFF` |
| Text | `#17302C` (Überschriften, dunkle Flächen), `#47615B` und `#5C6F6A` (Fließtext, gedämpft) |
| Überschriften | Zodiak 700 (Fontshare, selbst gehostet); Zwischenüberschriften General Sans 600–700 |
| Fließtext | General Sans 400 (Fontshare, selbst gehostet) |
| Merkmale | ruhiges Grün auf fast weißem Grün-Grau, kräftige Serifen-Headline. Logo: Konzept H1 „Schwung endet im Punkt“ (T, dessen Querbalken nach rechts in einen Punkt läuft), Familie in `logo/final/` (Schriftzug „Thera“ General Sans 700 + „Nah“ Telma 500 in Grün; alte TheraNow-Dateien in `logo/archiv/`). Keine Google Fonts |

Auffällig: Im Code kommen auch Gewichte 750–900 von General Sans vor, geladen sind nur 400–700. Der Browser fälscht sie dann fett nach. In Phase 5 bereinigen.

## Entscheidungen

- 29.12.2026: Prozess deckt die öffentlichen Seiten plus Livegang ab, nicht die ganze App.
- 29.12.2026: Hauptziel der Startseite ist die Terminbuchung durch Patient:innen.
- 29.12.2026: Hosting bei einem EU-Webspace.
- 29.12.2026: Recherche ohne DataForSEO.
- 29.12.2026: Patient:innen kommen vor allem über ihre Praxis oder Ärzt:in, nicht über Google. Startseite führt ohne Umweg zur Suche.
- 29.12.2026: Noch keine Belege (Bewertungen, Zahlen, Stimmen). Die erfundene Bewertung „4,9“ auf der Startseite kommt weg.
- 29.12.2026: Start mit Physiotherapie, offen für ganz Deutschland.
- 29.12.2026: Ansprache „Sie“ statt „du“.
- 29.12.2026: Neues Logo H1 „Schwung endet im Punkt“ gewählt (Runde 1: neun Konzepte, Runde 2: fünf Varianten von H). Am 29.12.2026 vorgezogen eingebaut: Kopf- und Fußzeile (`assets/logo.svg`), Favicon, App-Symbol.
- 30.12.2026: Design-Referenzen Ui (shadcn/ui) und ottonova bestätigt, Notizen in `referenzen/notizen.md`.
- 30.12.2026: **Neuer Name TheraNah** (statt TheraNow, wegen US-Anbieter theranow.com). Bedeutung: Termin in der Nähe und zeitlich nah. theranah.de, .com, .eu am 30.12.2026 frei. Prüfung aller Kandidaten in `recherche/namen.md`. Logo-Schriftzug neu erzeugt. Umbenennung der Seiten (36 HTML-Dateien, `assets/logo.svg`, Favicon-Titel, Datenbank-Texte, E-Mails) folgt mit Phase 3 und 5.
- 30.12.2026: Phase 2 abgenommen.
- 30.12.2026: Phase 3 abgenommen („Texte passen“), offene Fragen in `texte.md` G bleiben offen.
- 30.12.2026: Vorgaben für Phase 4 (angeregt von terminzauber.de): zwei gleichwertige, gefüllte Rollen-Buttons oben rechts, „Patient:innen“ (dunkel, führt zur Anmeldung) und „Praxen“ (grün, führt zu „Für Praxen“). Zweiter Teil des Namens in eigener Schrift: „Nah“ in Telma 500 (Fontshare), grün. Auswahl in `logo/entwuerfe/runde-3/vorschau.html`.
- 30.12.2026: **Design-Richtung gewählt: „The usual“**, der klare Kategorie-Standard (ausgelost und gezeigt waren außerdem „Bewegungszeichen“ und „Terminkarte“). Fast weißer Grund mit Grünstich, weiße Flächen mit Haarlinien, Grün nur für Handlungen, Zodiak-Überschrift mittig, Suchleiste mit drei Feldern, Häkchenzeile, drei Schritt-Karten, Rollen-Buttons oben rechts. Messlatte für die Verarbeitung: ottonova. Richtungsvertrag in `.impeccable/surfaces/index-html.md` (lokal, nicht im Repository), Entwurf des ersten Bildschirms in `.impeccable/mocks/decision/canon.html`.
- 30.12.2026: Phase 4 abgenommen.
- 30.12.2026: TheraNow ist für Patient:innen kostenlos.
- 30.12.2026: Zum Start nur privat Versicherte und Selbstzahler; gesetzlich Versicherte später. Die Startseite darf „gesetzlich & privat“ nicht mehr behaupten.
- 30.12.2026: Heilpraktiker-Erlaubnis (Physiotherapie) laut Person vorhanden. Behandlung ohne Verordnung darf erwähnt werden, aber nur als Angabe der jeweiligen Praxis, nicht als Zusage für alle Termine.
- Früher festgelegt: nur Nicht-Google-Schriften, selbst gehostet.

## Offene Fragen an die Person

- **Name TheraNah:** Markenlage selbst prüfen (DPMA, EUIPO/TMview; Suchbegriffe `theranah`, `thera nah`, `thera*nah*`; Klassen 9, 35, 42, 44). Domains theranah.de (und .com/.eu) selbst sichern, am besten beim späteren EU-Hoster.

- Preismodell für Praxen (AGB für Praxen enthält noch einen Platzhalter).
- WCAG 2.1 AA als Ziel bestätigen.

## Vor dem Livegang (Phase 7) nicht vergessen

- Supabase: „Confirm email“ einschalten (Authentication → Sign In / Providers → Email). Für lokale Tests darf es vorübergehend aus sein.
- Supabase: eigenes SMTP einrichten, der eingebaute Dienst stellt nur an Teammitglieder zu.
- Testkonten, Testpraxen und Demo-Daten entfernen (Befehl für die Demo-Praxen am Ende von `supabase/seed.sql`).

## Update-Ablauf nach dem Livegang

1. Änderung in der Seite und in `texte.md`
2. `npm run build`
3. Upload:
4. Cache leeren:
5. Live prüfen
