# Website-Status

Diese Datei hält fest, wo das Projekt steht. Der Skill `website-bauen` liest sie bei jedem Aufruf und macht dort weiter.

Status: ✅ erledigt · 🔄 läuft · ⬜ offen

| Phase | Name | Status | Datum |
|---|---|---|---|
| 0 | Einrichten | ✅ | 29.12.2026 |
| 1 | Fundament | ⬜ | |
| 2 | Recherche | ⬜ | |
| 3 | Texte | ⬜ | |
| 4 | Design-Richtung | ⬜ | |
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

Werte aus dem Code, in Phase 1 nachzumessen.

| Rolle | Wert |
|---|---|
| Hauptfarbe | `#0c7f6d` (`--primary` in `assets/tokens.css`) |
| Akzent | `#dff5ef` (`--accent`) |
| helle Fläche | |
| Text | |
| Überschriften | Zodiak 700 (Fontshare, selbst gehostet) |
| Fließtext | General Sans 400–700 (Fontshare, selbst gehostet) |
| Merkmale | Logo-Zeichen: weißes „T“ in grünem, abgerundetem Quadrat; keine Google Fonts |

## Entscheidungen

- 29.12.2026: Prozess deckt die öffentlichen Seiten plus Livegang ab, nicht die ganze App.
- 29.12.2026: Hauptziel der Startseite ist die Terminbuchung durch Patient:innen.
- 29.12.2026: Hosting bei einem EU-Webspace.
- 29.12.2026: Recherche ohne DataForSEO.
- Früher festgelegt: nur Nicht-Google-Schriften, selbst gehostet.

## Offene Fragen an die Person

-

## Update-Ablauf nach dem Livegang

1. Änderung in der Seite und in `texte.md`
2. `npm run build`
3. Upload:
4. Cache leeren:
5. Live prüfen
