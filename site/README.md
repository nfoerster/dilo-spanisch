# Dilo · Private Spanisch-App

Die Website kombiniert kurze Reiselektionen mit einem persönlichen, optionalen KI-Tutor. Sie ist nur für das eigene ChatGPT-Konto vorgesehen. Die Anmeldung liefert die Identität für den Lernstand. Der Windows-Tutor nutzt Whisper zur Erkennung. Standardmäßig antwortet Unsloth auf dem privaten PC. Optional verarbeitet Codex den Gesprächstext über das ChatGPT-Konto. Die spanische Sprachausgabe kommt vom PC.

## Aufbau

- `app/page.tsx` leitet angemeldete Benutzer zur installierbaren Kursseite unter `/lernen/` weiter.
- `public/lernen/` enthält nach `npm run build` im Projektstamm den Offlinekurs mit Audiodateien in Paketen, Vosk-Worterkennung, einem Lernkalender und einem Gerätejournal. Die Quellen befinden sich unter `../app/` und `../mobile/`.
- `public/sw.js` verwaltet ausschließlich Kursdateien. Anmeldung, Lernstände und KI-Anfragen gehen immer ans Netz. Der Kurs prüft die Mediendateien vor dem Speichern.
- `app/api/dilo/route.ts` hält Lernstände je angemeldeter Person in D1. Schreibvorgänge prüfen die letzte Revision und eine eindeutige Änderungs-ID.
- Die zweite Tabelle ist ein einzelnes, zeitlich begrenztes Postfach für verschlüsselte Sprachaufnahmen, KI-Anfragen und Antworten. Der Browser schickt pro Sprachauftrag höchstens 15 Sekunden Ton. Mit der Browser-Erkennung bleibt der Ton auf dem Gerät. Aufträge sind 135 Sekunden gültig, Antworten 60 Sekunden. Nach dem Abruf wird das Postfach geleert. Bei Verbindungsabbruch werden abgelaufene Daten beim nächsten Kontakt oder Auftrag ersetzt. Es gibt keine Verlaufstabelle.
- Der PC verwendet einen eigenen privaten Sites-Zugang und einen zweiten zufälligen Nachweis. Die Worker-Variable `DILO_BRIDGE_SHA256` enthält nur den Vergleichswert des Nachweises. Browser dürfen keine Tutoraufträge abholen, der PC darf damit keine Lernstände lesen oder schreiben. Der PC-Tutor liegt separat in `../tutor/`. Zugangsdaten und Modelle bleiben im lokalen Windows-Profil.
- Die Lizenzangaben für Stimmen, Schrift und Worterkennung stehen unter Einstellungen.

## Entwicklung

Für die lokale Vorschau `npm run dev -- --hostname 127.0.0.1` verwenden. Die Site-Integration simuliert die Anmeldung nur lokal. Die D1-Migrationen liegen in `drizzle/`. Die Variable `DILO_TEST_DB=isolated` trennt das Profil für lokale Integrationsprüfungen vom regulären Vorschaustand. Die private Veröffentlichung verwendet die reguläre D1-Bindung `DB`.

Für die Produktion nur die eigene private Site verwenden. Keine lokalen Zugangsdaten, Anmeldetoken, Sprachaufnahmen oder exportierten Lernstände mit einchecken. Änderungen an `db/schema.ts` mit `npm run db:generate` in geprüfte Migrationen überführen und die erzeugten Dateien mit abspeichern.
