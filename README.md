# Dilo · Spanisch für die Reise

Im Restaurant fragst du nach einem Tisch für drei. *«Una mesa para tres personas, por favor.»* Am Hafen brauchst du wieder drei Plätze. Diesmal sind draußen nur noch zwei frei. Wie fragst du, ob ihr zusammen drinnen sitzen könnt?

<details>
<summary>Eine mögliche Antwort anzeigen</summary>

*¿Podemos sentarnos los tres dentro?* – Können wir drei drinnen sitzen?

</details>

Dilo ist ein Spanischkurs für Deutschsprachige. Du hörst Beispiele, sprichst nach und probierst bekannte Wendungen in neuen Situationen aus. Der Kurs funktioniert komplett offline. Für freie Gespräche und den Wechsel zwischen PC und Handy kannst du eine eigene Web-App mit einem Windows-Tutor verbinden.

**12 Kapitel** · **48 Lektionen** · **288 Lernkarten** · **25 Rollenspiele in je zwei Fassungen** · **1.297 Hörbeispiele**

[Offlinekurs starten](#offlinekurs-starten) · [So passt sich der Livechat an](#wie-sich-das-üben-verändert) · [Bedienungsanleitung](tools/ANLEITUNG.md) · [Entwicklung](tools/ENTWICKLUNG.md)

![Dilo auf dem PC. Erste Lektion, Schnellübungen und Lernzeit.](tools/Vorschau.png)

## Offlinekurs starten

Du brauchst [Node.js ab 22.13](https://nodejs.org/de/download) zum Erstellen und einen aktuellen Browser zum Üben. Getestet wurde mit Chrome und Edge.

**Unter Windows** den [Kurs als ZIP herunterladen](https://github.com/nfoerster/dilo-spanisch/archive/refs/heads/main.zip), vollständig entpacken und **Dilo starten.cmd** doppelklicken. Auf einem neuen PC erstellt das Skript beim ersten Start die Datei **Dilo.html** und öffnet sie im Standardbrowser.

**Mit Git und Node.js** kannst du den Kurs auch im Terminal erstellen.

```sh
git clone https://github.com/nfoerster/dilo-spanisch.git
cd dilo-spanisch
node tools/pack.cjs
```

Danach **Dilo.html** doppelklicken. Die rund 100 MB große Datei enthält den gesamten Kurs samt Ton und spanischer Worterkennung. Die Erstellung braucht keine npm-Pakete. Zum Lernen genügen die Datei und ein Browser, auch ohne Internet und Konto.

**Erste Übung** · Öffne **Heute → Hallo sagen**, hör dir einen Gruß an und sprich ihn nach. Mit **Leise üben** kannst du ohne Mikrofon starten. Über **Später fortsetzen** und **Weiterlernen** kommst du zur offenen Aufgabe zurück. Deine persönliche Begrüßung stellst du unter **Einstellungen → Anzeigename** ein. Der Name bleibt in deinem Browser.

> **Beim Aktualisieren** zuerst unter **Einstellungen → Sichern** den Lernstand als JSON herunterladen. Dann im aktualisierten Ordner `node tools/pack.cjs` erneut ausführen und die Datei im selben Browserprofil am selben Ort öffnen. Der Windows-Starter verwendet eine vorhandene HTML-Datei weiter.

## Welche Version passt zu mir?

| Funktion | Dilo.html | Eigene Web-App | Web-App mit Windows-Tutor |
| --- | :---: | :---: | :---: |
| Lektionen, Rollenspiele, Zahlen und Wiederholungen | ✓ | ✓ | ✓ |
| Offline üben und im Browser Spanisch erkennen | ✓ | nach Download | nach Download |
| Lernstand sichern und einlesen | ✓ | ✓ | ✓ |
| Zwischen Handy und PC synchronisieren | – | ✓ | ✓ |
| Freie KI-Gespräche, auch per Tastatur | – | – | ✓ |
| Deutsch und Spanisch im Wechsel, Hinweise zu einzelnen Lauten | – | – | mit Sprachmodellen |

Dieses Repository enthält die Quellen und Kursmedien. Die Web-App ist für eine **eigene private Installation** vorgesehen. Das Projekt stellt keinen allgemein zugänglichen Tutor und keine gemeinsamen Zugangsdaten bereit.

## Wie sich das Üben verändert

Der Lernpfad führt vom ersten Gruß über Café, Restaurant, Bahn und Hotel bis zum Umbuchen eines Flugs, einer Reklamation, einer Radtour und dem Erzählen vom Vortag. Zu den Hörbeispielen kommen 577 einzeln abspielbare Wörter und 46 zusätzliche langsame Aufnahmen. Schwierige Karten kehren früher zurück. In den geführten Gesprächen kannst du nach dem ersten Abschluss die zweite Fassung wählen.

Im **KI-Livechat → Meine Minirunde → Auto** schlägt Dilo eine Aufgabe vor. Die 25 Rollenspiele und das freie Gespräch bieten zusammen **78 Einstiege**. Über **Andere Aufgabe** wechselst du das Ziel innerhalb derselben Situation.

| Dein bisheriger Lernstand | Beispiel für die nächste Aufgabe |
| --- | --- |
| **Einfach** · Neue Situation oder zuletzt viel Hilfe | Dein Koffer fehlt. Beschreibe zuerst nur seine Farbe. |
| **A1** · Du hast die Situation schon geübt | Am Gepäckschalter fragt jemand nach einem besonderen Merkmal. |
| **A2** · Du hast mehrfach selbstständig geantwortet und passende Wendungen gefestigt | Du buchst die Bootsfahrt für drei Personen und musst eine Alternative für die fehlenden Plätze finden. |

Mit **Meine Lektion** rufst du zunächst eine Wendung ohne sichtbare Lösung ab. Gelingt zum Beispiel *ocho*, kaufst du mit dieser Zahl Fahrkarten. Je nach Stufe sagst du nur, wie viele du brauchst, nennst das Ziel oder klärst die Rückfahrt. Für jede Lektion gibt es eine eigene zusätzliche A2-Aufgabe.

Die Stufe gilt jeweils für die Situation. Beim ersten Besuch in der Bäckerei kann Dilo wieder einfach anfangen. Eine Frage wie „Was heißt das?“ führt zu einer Erklärung und einer leichteren Folgefrage. Wer ein Beispiel nutzt, bekommt dafür Übung, aber keinen zusätzlichen selbstständigen Treffer. Im Rückblick kannst du einen unsicheren Ausdruck gleich wiederholen. Die Stufen sind Übungsempfehlungen, keine Sprachzertifikate.

<p>
  <img src="tools/Einstieg.png" width="235" alt="Beim verlorenen Koffer beginnt Dilo mit einer kurzen Aufgabe auf Einfach.">
  <img src="tools/Bootsfahrt.png" width="235" alt="Auf A2 sind für drei Fahrgäste nur noch zwei Außenplätze frei.">
  <img src="tools/Baeckerei.png" width="235" alt="Nach dem Wechsel zur Bäckerei sinkt die Schwierigkeit wieder auf Einfach.">
</p>

*Der optionale Livechat in einer simulierten Handyansicht mit einem fiktiven Lernstand.*

## Auf dem Handy und mit KI üben

1. **Web-App einrichten.** Die [Entwicklungsanleitung](tools/ENTWICKLUNG.md) beschreibt den lokalen Testbetrieb und die private Bereitstellung mit ChatGPT-Anmeldung und einer eigenen D1-Datenbank. Die lokale Vorschau simuliert die Anmeldung und gehört ausschließlich auf die Loopback-Adresse.
2. **Handy verbinden.** Die eigene Web-App unter `/lernen/` in Chrome öffnen und auf beiden Geräten mit demselben Konto anmelden. **Offlinekurs laden** lädt rund 68 MB zusätzlich zur App. Anschließend über **Zum Startbildschirm hinzufügen** installieren. Das ist eine installierbare Web-App (PWA). Der Abgleich läuft über die eigene Site, unabhängig von Google Play.
3. **Optional den Windows-Tutor starten.** Nach der [Einrichtung](tools/ENTWICKLUNG.md#der-windows-tutor-auf-einem-neuen-rechner) öffnet **Dilo starten.cmd** Kurs und Tutor zusammen. **Dilo Tutor starten.cmd** öffnet nur den Tutor. Für das Livegespräch müssen PC und Internet erreichbar sein. Für den Geräteabgleich darf der PC ausgeschaltet sein.

**Web-App aktualisieren** · Öffne den Synchronisierungsstatus oben und wähle **Neue Version laden**, sobald die neue Fassung bereitsteht. Die App prüft die Dateien vor dem Wechsel und übernimmt unveränderte Medienpakete. Den laufenden Windows-Tutor nach einem Quellcode-Update einmal über **Tutor beenden** schließen und neu starten.

Für die KI stehen lokal **Qwen3.5 9B** und **Qwen4 35B** über Unsloth Studio zur Wahl. Mit **Codex · ChatGPT** geht der Gesprächskontext als Text über die angemeldete Codex-Verbindung am PC. Das verbraucht Kontingent. Modelle, Stimmen des Live-Tutors und Zugangsdaten müssen separat eingerichtet werden.

## Wo bleiben meine Daten?

- **Einzeldatei** · Der Lernstand bleibt im Browserprofil. Für einen Umzug **Sichern** und **Einlesen** verwenden. Der Import ersetzt nach einer Vorschau den Zielstand.
- **Web-App** · Änderungen werden nach der Rückkehr ins Netz abgeglichen. Wenn beide Geräte dieselbe offene Übung unterschiedlich fortsetzen, kannst du beide Stände sichern und einen auswählen. Pro Situation bleiben bis zu acht kurze Rundeneinträge mit Aufgaben, genutzten Wendungen und Zählern erhalten. Gesprächswortlaut und Aufnahmen gehören nicht zum Lernstand.
- **Mikrofon** · Bei **Nur in diesem Browser** bleibt die Tonverarbeitung auf dem Gerät. Bei **Whisper am PC** gelangen bis zu 15 Sekunden Ton pro Aufnahme verschlüsselt über die eigene Site zum Tutor. Im Livechat erhält der Tutor auch die gesprochenen oder getippten Dialogtexte.

## Entwickeln und prüfen

```sh
npm test
```

Der Logiktest prüft die Kursdaten, alle 288 Lernziele, die Anpassung der Gesprächsstufe, das Zusammenführen von Lernständen und die internen Links der Dokumentation. Für Web-Builds und Browsertests stehen die Befehle in der [Entwicklungsanleitung](tools/ENTWICKLUNG.md). Die [Testergebnisse](tools/PRUEFBERICHT-2026-12-26.md) nennen auch die Grenzen der Tests mit synthetischen Stimmen und simulierten Geräten.

[Bedienungsanleitung](tools/ANLEITUNG.md) · [Beispiele für den Livechat](tools/LIVECHAT.md) · [Vergleich mit fünf Sprachlern-Apps](tools/APP-VERGLEICH.md) · [Web-App](site/README.md)

## Quellen und Lizenzen

Die [Quellen und Lizenzhinweise](licenses/QUELLEN.md) dokumentieren Stimmen, Spracherkennung, Schrift und Symbole. Die [Illustrationen und Prompts](tools/illustrations.md) sind separat beschrieben. Eine übergreifende Projektlizenz ist derzeit nicht angegeben.
