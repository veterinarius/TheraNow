# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Patient:innen**, zum Start nur privat Versicherte und Selbstzahler (Entscheidung 30.12.2026; gesetzlich Versicherte später), die schnell einen freien Termin brauchen. Die meisten kommen nicht über Google, sondern weil ihre Praxis oder ihre Ärztin bzw. ihr Arzt TheraNah empfohlen oder verlinkt hat. Sie wissen also schon ungefähr, worum es geht, und wollen ohne Umweg zur Suche und zur Buchung. Oft am Handy, oft zwischendurch.

**Praxen** (Physiotherapie), die kurzfristig frei gewordene oder offene Termine füllen wollen, ohne Telefon-Hin-und-Her. Sie registrieren sich selbst, werden von TheraNah geprüft und stellen dann freie Termine ein.

**Admin** (Betreiber): prüft neue Praxen und schaltet sie frei.

## Product Purpose

TheraNah bringt freie Physiotherapie-Termine und Menschen zusammen, die sie brauchen. Patient:innen suchen nach Behandlung, Ort, Umkreis, Tag und Tageszeit und buchen direkt online, mit oder ohne Konto. Praxen füllen Lücken im Kalender.

Erfolg heißt: Wer über eine Empfehlung kommt, hat in wenigen Minuten einen bestätigten Termin. Praxen sehen ihre Lücken gebucht.

## Positioning

Ein Marktplatz nur für freie, kurzfristige Therapietermine: keine Praxissoftware, kein Bewertungsportal. Es erscheinen nur Praxen, die TheraNah vorher geprüft und freigeschaltet hat.

## Operating Context

- Zugang meist über einen Link oder Hinweis der eigenen Praxis bzw. Ärzt:in.
- Buchung ohne Konto möglich (Gastbuchung), mit Konto gibt es „Meine Termine“.
- Absage durch Patient:innen bis 6 Stunden vor dem Termin, danach direkt bei der Praxis.
- Praxen pflegen Leistungen und freie Termine selbst im Praxis-Bereich.

## Capabilities and Constraints

- Start: Physiotherapie und verwandte Leistungen (Krankengymnastik, Manuelle Therapie, Lymphdrainage, Massage, Elektrotherapie, Wärmetherapie, Kinesiotaping). Offen für Praxen in ganz Deutschland.
- Umkreissuche über eine PLZ-Tabelle (GeoNames, CC BY 4.0, Quelle im Impressum). Stadtteile werden nicht erkannt.
- Statische Seiten (Vite), Daten und Anmeldung über Supabase in Frankfurt. Hosting bei einem Anbieter mit Sitz in der EU.
- Für Patient:innen kostenlos (Entscheidung 30.12.2026).
- Behandlung ohne ärztliche Verordnung ist möglich, wo die Praxis eine Heilpraktiker-Erlaubnis (Physiotherapie) hat (laut Betreiber vorhanden, 30.12.2026). Auf der Seite als Angabe der Praxis formulieren, nicht als pauschale Zusage.
- Offen: Preismodell für Praxen; Bestätigungs- und Erinnerungsmails (brauchen eigenes SMTP).

## Brand Commitments

- Name: TheraNah (seit 30.12.2026, vorher TheraNow). Bedeutung: freier Termin in der Nähe, zeitlich nah.
- Ansprache: **Sie** (Entscheidung 29.12.2026; die bestehenden Texte nutzen noch „du“ und werden umgestellt).
- Nur Schriften, die nicht von Google stammen, selbst gehostet (bisher Zodiak und General Sans von Fontshare).
- Logo: Das bisherige „T“ im grünen Quadrat wird ersetzt (Entscheidung 29.12.2026).

## Evidence on Hand

Noch keine: keine Bewertungen, Nutzerzahlen, Kundenstimmen, Partnerpraxen oder Presse. Nichts davon darf erfunden werden. Die Startseite zeigt derzeit „Patienten bewerten uns ★★★★★ 4,9“; das ist ein Platzhalter und muss entfernt werden.

Vertrauen entsteht aus dem, was wirklich stimmt: Praxen werden vor der Freischaltung geprüft, die Buchung ist transparent (Ort, Zeit, Dauer, Preis bei Selbstzahlerleistungen), die Absagefrist ist klar.

## Product Principles

1. **Der Weg zum Termin ist kurz.** Wer über eine Empfehlung kommt, braucht keine Überzeugungsarbeit, sondern die Suche.
2. **Nur echte Angaben.** Keine erfundenen Zahlen oder Stimmen; lieber eine nüchterne Aussage, die stimmt.
3. **Geprüft vor sichtbar.** Eine Praxis erscheint erst nach Freischaltung.
4. **Ohne Konto möglich.** Ein Konto ist ein Angebot, keine Hürde.

## Accessibility & Inclusion

Patient:innen haben oft Schmerzen oder eingeschränkte Beweglichkeit und nutzen das Handy. Große Tippflächen, gut lesbare Schrift, klare Fehlermeldungen. Eine Erklärung zur Barrierefreiheit ist vorgesehen. Vorschlag, noch nicht bestätigt: WCAG 2.1 AA als Ziel.
