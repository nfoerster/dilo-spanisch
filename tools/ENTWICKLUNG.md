# Dilo weiterentwickeln

## Welche Fassung brauche ich?

Für den Geräteabgleich brauchst du eine eigene, zugriffsgeschützte Dilo-Installation. Die [Bedienungsanleitung](ANLEITUNG.md) erklärt Offline-Download, Synchronisierung, Windows-Tutor und Import eines vorhandenen Lernstands.

Für den vollständig eigenständigen Kurs genügt die Datei `Dilo.html`. Sie enthält CSS, JavaScript, 1.297 spanische Sätze und Dialogzeilen, 577 einzelne Hörbeispiele und 46 zusätzliche langsame Varianten, alle Grafiken, die Schrift, Lizenzhinweise und die lokale Worterkennung. Zum Lernen sind kein Entwicklungsserver und keine Online-API nötig.

Beim Aktualisieren den Dateinamen und Ablageort beibehalten, damit der Browser denselben lokalen Speicher verwenden kann. Eine zusätzliche JSON-Sicherung empfiehlt sich vor dem Umzug. `app/index.html` ist die Entwicklungsansicht und kann einen eigenen Browserstand haben.

## Eigenen Lernstand lokal prüfen

Wenn du den Projektordner verbunden hast, liegen deine Dateien unter `Lernstand/`. Für die nächste Unterhaltung genügt meist der Bericht `Dilo-Lernbericht.md`. Zwischen zwei Besuchen können weitere Karten fällig werden. `node tools/lernstand.cjs` erstellt die aktuelle Übersicht zur Laufzeit aus dem JSON und verändert keine Daten. Optional akzeptiert das Skript den Pfad zu einer separat exportierten JSON-Datei. Sollte keine Projektdatei vorliegen, lässt sich der Browserstand über die Einstellungen exportieren.

## Dateien

| Stelle | Aufgabe |
| --- | --- |
| `app/course.js`, `basics.js`, `ordering.js`, `travel.js`, `market.js`, `journeys.js` | Kapitel, Lektionen, Lernkarten, kleine Lesetexte und Regeln |
| `app/scenes.js`, `variations.js`, `extras.js` | Rollenspiele, zweite Fassungen, Zahlentrainer und Sätze des Tages |
| `app/missions.js`, `app/skills.js` | Gesprächsziele, Auswahl nach Übungsstand, Stufenwechsel und begrenzte Lernnachweise |
| `app/engine.js` | Fälligkeit nach lokalem Kalendertag, Aufgaben, Vergleich, Fortschritt, Wiederaufnahme und Prüfung von Sicherungen |
| `app/view.js`, `pages.js`, `practice.js`, `preview.js`, `main.js` | Bildschirmansichten, Aufgabensteuerung, Dialoge und interaktiver Verlauf |
| `app/device.js`, `folder.js`, `capture.js`, `microphone.js`, `speech.js` | Lokaler Speicher, optionale Ordnerkopie, Wiedergabe, Aufnahme und lokale Erkennung |
| `app/sounds.js`, `pronunciation.js`, `pronunciation.css` | Spanische Lautzuordnung, Wortvergleich, Anhören, gezieltes Wiederholen und Abbrechen |
| `app/word-index.js`, `app/offline/palabras.bin` | Zielwörter mit Byteposition und MP3-Länge für die Offline-Wiedergabe |
| `app/slow-index.js`, `app/offline/despacio.bin` | Langsame Beispiele und Kennzeichnung der deutlichsten Wortaufnahmen |
| `app/assets/`, `app/voices/`, `app/offline/` | Medien und WebAssembly-Sprachmodell |
| `tools/pack.cjs` | Erstellt die eigenständige HTML-Datei nur aus ausdrücklich aufgeführten Ressourcen. Lernstände und Testprofile werden nicht eingelesen. |
| `mobile/` | Installierbare Web-App, Service Worker, Offlinepakete, Synchronisierung und Livegespräche |
| `tools/mobile.cjs` | Packt die Web-App aus `app/` und `mobile/` in `site/public/` |
| [`site/`](../site/README.md) | Anmeldung, D1-Datenbank, Revisionskontrolle und verschlüsselte Vermittlung der Gespräche |
| `tutor/` | Windows-Fenster, ausgehende Verbindung zur Site, lokales Unsloth Studio, Whisper, Lautmodelle, optionaler Codex-Chat und Piper |
| `mobile/live.js`, `mobile/coach.js`, `mobile/talk.js` | Gesprächsfenster, flüchtige Übungen, Rückblick und Transport einzelner Beiträge |
| `tutor/adaptive.py`, `tutor/challenges.py` | Auswahl geprüfter Einstiege und Zusatzfragen, Abgleich mit den Modellantworten |
| `tutor/coaching.py`, `conversation.py`, `intent.py`, `roleplay.py` | Sprachbefehle, Gesprächsrollen, Zwischenfragen und Wiederholung der letzten Äußerung |
| `tutor/repairs.py`, `hearing.py`, `transcribe.py` | Prüfung der Wortwahl, Lautvergleich bei leicht verwechselbaren Ausdrücken und Whisper auf GPU oder CPU |
| `tutor/whisper_worker.py` | Separater Prozess für das geladene Whisper-Modell auf diesem Windows-PC. Eigener Decoderzustand für jede Aufnahme. |
| `tools/tutor-course.cjs` | Erstellt `tutor/course.json` aus den festen Kursdaten. Das Windows-Fenster braucht dadurch keine Node.js-Installation. |

Für vorhandene Lektionen und Szenen stabile Kennungen und die Reihenfolge der Karten innerhalb einer Lektion beibehalten. Offene Runden verwenden diese Kennungen und gespeicherte Aufgabentypen. Jede Lektion hat sechs Karten und zwei Gesprächsantworten. Beim Anlegen neuer Kapitel die Kapitelgrenzen in der Validierung und in den Ansichten mitprüfen. Bei einem offenen Dialog gilt weiterhin die gespeicherte Fassung. Die Auswahl der nächsten Fassung steuert `sceneVersion` in `app/variations.js`.

Nach Änderungen an den Lektionen `node tools/tutor-course.cjs` ausführen und die aktualisierte Kursreferenz zusammen mit den Quellen einchecken. `npm test` erkennt Abweichungen. Die Referenz enthält die 288 Lernkarten und ihre Übersetzungen, pro Lektion zwei kurze Gesprächsübungen, die Grammatikregeln, die Rollen sowie die Grundpreise der aktuellen Szenen und 78 Gesprächsaufträge. `tutor/transfers.py` ergänzt 48 weiterführende Aufgaben. Erst wenn die erfragte Wendung passt, folgt eine kurze Anwendungsaufgabe. Wer Hilfe brauchte, beginnt mit einer einfacheren Variante. Zahlen werden in Bestellungen eingebaut. Die nächste freie Antwort geht an das gewählte Sprachmodell. Die Varianten und die zugehörigen Rückfragen in `tutor/challenges.py` haben pro Thema dieselbe Reihenfolge. Der Tutor nutzt die gewählte Modellanbindung für den Dialog und feste Einstiege für die Missionen. Für bekannte Wendungen zieht er zum Übersetzen den Kurs heran. In den Szenen mit Eintrittskarten und Gruppenmenü multipliziert der PC die angegebene Anzahl mit dem jeweiligen Einzelpreis. Bei mehrdeutigen Angaben kann eine Rückfrage nötig sein.

### Wie die Stufe entsteht

- Die Automatik verwendet maximal acht Einträge pro Situation. Für **Meine Lektion** wird darin nach Zielkarten der gewählten Lektion gefiltert. Von einer neuen Situation kennt Dilo noch keine Leistung. Sie startet auf **Einfach**, auch wenn passende Wörter schon bekannt sind.
- Ein geführtes Gespräch mit mindestens 80 Prozent oder ausreichend eigene Antworten in der Situation können die nächste Runde auf **A1** heben. Bei mindestens zwei Korrekturen, mehrfacher Hilfe oder einem offenen Korrekturthema bleibt das nächste Gespräch leicht. Kurze Bestätigungen und unmittelbare Wiederholungen liefern allein keinen Aufstieg. Wenn in **Meine Lektion** ein einzelnes Wort ausdrücklich gefragt ist, zählt dieses als vollständige Antwort. „No entiendo“ zählt dort als Lösung, falls genau diese Übersetzung gefragt ist. Sonst kann der Ausdruck eine Erklärung auslösen.
- **A2** erfordert zwei starke Runden unter den letzten vier, mindestens zwei gefestigte Wendungen und eine letzte Runde ohne Korrektur mit mehr eigenen als unterstützten Antworten. Eine starke Runde enthält mindestens drei selbstständige Antworten, einen erkannten Ausdruck und höchstens eine Hilfe. Die selbstständigen Antworten müssen die Zahl der unterstützten Antworten und Korrekturen zusammen übersteigen.
- Innerhalb eines vertrauten Gesprächs kann die Stufe nach drei eigenständigen Antworten in Folge vorübergehend steigen. Eine Hilfe oder Korrektur senkt die Stufe bei **Auto** sofort. Eine manuelle Stufenwahl bleibt bestehen. Eine Zusatzfrage wird nur gestellt, wenn sie noch zur Antwort passt.
- Der Lernstand enthält die Kennungen von Übung, Ziel und erkannten Kurskarten, Zeit, Zähler und Korrekturart. Die Rundennummer mit Revision verhindert, dass eine Wiederholung nach einem Verbindungsfehler oder das Zurücknehmen einer Erkennung die Leistung verdoppelt. Freie Antworten und Ton sind kein Teil dieser Einträge.

## Erstellen und prüfen

Alle Befehle laufen aus dem Projektstamm in PowerShell. Für die eigenständige Datei genügt Node.js ab 22.13. Die Datei entsteht zunächst in `.build`. Der Build prüft das komprimierte spanische Sprachmodell und erzeugt daraus `app/offline/es.js`.

```powershell
node checks/engine.cjs
node tools/pack.cjs
```

Für die Web-App und die Tests werden zusätzlich npm und die Pakete aus den beiden Sperrdateien benötigt. `npm run build` erzeugt beide Kursfassungen. Der nächste Befehl baut den Server und seine Konfiguration.

```powershell
npm ci
npm --prefix site ci
npm test
npm run build
npm --prefix site run build
node site/node_modules/typescript/bin/tsc --project site --noEmit
```

### Lokale Vorschau

Die lokale Anmeldung ist simuliert. Den Server nur an die lokale Adresse binden. Die erste Migration pro leerer Datenbank einmal ausführen. Für spätere Starts genügt der zweite Befehl.

```powershell
npm --prefix site run db:local
npm --prefix site run dev -- --hostname 127.0.0.1
```

### Tests der Web-App

Die Webtests verändern ihren lokalen Datenbestand. Sie brauchen eine eigene Testdatenbank, ein eigenes Browserprofil und den festen Port 49193. Auch hier die Migration nur beim ersten Mal ausführen.

```powershell
npm --prefix site run db:test
$env:DILO_TEST_DB='isolated'
npm --prefix site run dev -- --hostname 127.0.0.1 --port 49193
```

In einer zweiten Konsole `npm run test:site` ausführen. Das prüft zwei getrennte Browserprofile, konkurrierende und verspätete Änderungen, eine verloren gegangene Antwort, Neustart ohne Netz, Nutzung des Sprachmodells und 148 Kombinationen aus Ansicht, Modell und Breite sowie das Übernehmen geprüfter Medien einer älteren Installation. Ein weiterer Test spielt ein Update mit einer veralteten Startseite oder einer veralteten Skriptdatei in einem eigenen lokalen Browserprofil durch. Die Startseite trägt die Versionskennung. Beim Installieren prüft der Browser alle übrigen App-Dateien mit SHA-256. Bei dauerhaft abweichenden Inhalten bleibt die bisherige Fassung aktiv. Testbilder liegen unter `.qa/`. Die Tests für die Einzeldatei, die Wiederherstellung und den Offline-Neustart verwenden temporäre Ordner, die sie danach entfernen. Bei installiertem Chrome prüft zusätzlich `node checks/desktop-start.cjs` den Fenstermodus, die lokale Anmeldung und den Neustart. Den Testserver nach Gebrauch mit Strg+C beenden.

### Der Windows-Tutor auf einem neuen Rechner

Auf dem eingerichteten PC startet `Dilo starten.cmd` Kurs und Tutor zusammen. `Dilo Tutor starten.cmd` öffnet nur den Tutor. Mit `node tools/desktop-icon.cjs` lässt sich das Windows-Symbol aus der vorhandenen Bildmarke erzeugen. `./tools/desktop-link.ps1` legt die Verknüpfung **Dilo Spanisch** auf dem Desktop an und schützt fremde Verknüpfungen mit demselben Namen. Ohne eingerichtete Web-App erstellt `Dilo starten.cmd` bei Bedarf die eigenständige HTML-Datei und öffnet sie im Standardbrowser. Mit `--offline` öffnet es diese Datei auch auf einem eingerichteten PC. Benötigt werden Unsloth Studio für Windows mit seiner Python-Umgebung, der zugehörige CUDA-Build von llama.cpp sowie für eine neue Installation `uv` und `curl.exe`. Die Sprachpakete und die Stimme liegen unter `%LOCALAPPDATA%\Dilo\stimme`. Sie werden separat geladen.

- `.\tutor\setup.ps1 -Schnell` prüft die Stimme und die Prüfsumme des kleinen Modells, ohne etwas zu installieren. Es prüft außerdem, ob Studio beide Dateien des großen Modells kennt.
- `.\tutor\setup.ps1 -Install` richtet die spanische und die deutsche Stimme ein. Auf einem vorhandenen PC ergänzt `.\tutor\setup.ps1 -Deutsch` nur die deutsche Stimme. Mit zusätzlichem `-Schnell` lädt es bei Bedarf den Unsloth-Download Qwen3.5 9B (6,74 GB). Vorhandene abweichende Dateien bleiben unangetastet.
- Für Qwen4 35B müssen `Qwen4-35B-A3B-UD-Q3_K_XL-00001-of-00002.gguf` und der zweite Teil im selben von Studio registrierten Ordner liegen. Optional lässt sich der Ordner mit `DILO_MODELLORDNER` angeben. Die Inferenz lauscht nur auf der Loopback-Adresse. Nach zehn ungenutzten Minuten wird das Modell entladen.

- Für Whisper Small die bereits vorhandenen Laufzeitdateien von whisper.cpp, das mehrsprachige Modell `ggml-small-q5_1.bin` und beide Lizenzdateien in einem Ordner bereitstellen. `.\tutor\install-whisper.ps1 -Quelle 'Pfad zum Whisper-Ordner'` prüft die Dateinamen und SHA-256-Werte und kopiert nur die benötigten Dateien nach `%LOCALAPPDATA%\Dilo\whisper`. Der Browser verarbeitet weiter offline Spanisch, wenn Whisper fehlt.
- Für einen Windows-PC mit kompatibler NVIDIA-Karte ist `.\tutor\install-whisper-gpu.ps1 -Install` optional. Der Download umfasst rund 736 MB. Der Aufruf ohne Parameter prüft die installierten Dateien. Whisper verwendet weiter dasselbe mehrsprachige Modell. Meldet die GPU-Laufzeit einen Fehler, wechselt Dilo für das laufende Tutorfenster auf die CPU.

Für die installierte x64-CUDA-Version b5907 lädt Dilo das Modell beim ersten Sprachversuch in einem separaten, unsichtbaren Python-Prozess. Der Helfer kommuniziert über die Standardein- und -ausgabe des gestarteten Prozesses. Er öffnet keinen Netzwerkport. Jede Aufnahme erhält einen neuen Decoderzustand. Beim Modellwechsel, beim Beenden und nach zwei Minuten ohne Aufnahme wird der Helfer geschlossen. Für ein abweichendes DLL-Format oder bei Ausfall bleibt der bisherige CLI-Aufruf verfügbar. `$env:DILO_WHISPER_CLI='1'` wählt ihn für die aktuelle PowerShell-Sitzung ausdrücklich. Der Vergleichstest `& $py -B -X utf8 checks/whisper-session.py` benötigt die GPU-Installation und die voreingestellte automatische Auswahl.

Der Bibliotheksaufruf ist an den SHA-256-Wert der installierten `whisper.dll` gebunden. Bei einem Versionswechsel die Feldreihenfolge und die Größen der beiden Strukturen erneut prüfen. Maßgeblich sind [die öffentliche C-Schnittstelle von whisper.cpp b5907](https://github.com/ggml-org/whisper.cpp/blob/b5907/include/whisper.h), [die Einstellungen des Kommandozeilenprogramms](https://github.com/ggml-org/whisper.cpp/blob/b5907/examples/cli/cli.cpp) und [die Schnittstelle zum Laden der ggml-Rechenmodule](https://github.com/ggml-org/whisper.cpp/blob/b5907/ggml/include/ggml-backend.h).

Für den optionalen Codex-Chat Codex für Windows installieren und über das ChatGPT-Konto anmelden. `tutor/codex_chat.py` startet den App Server per Standardeingabe und -ausgabe mit erzwungener ChatGPT-Anmeldung. Jede Anfrage verwendet einen temporären Thread ohne Tools. Bei fehlender Funktion bricht der Modus ab. Es gibt keinen Wechsel zu einem API-Schlüssel. Die PC-Vorgabe bleibt ein lokales Modell.

### Ablauf einer Sprachübung

`app/microphone.js` nimmt mit der vom Gerät gewählten Abtastrate auf und prüft in 20-ms-Fenstern, ob der Nutzer spricht. Ein AudioWorklet oder als Ersatz ein ScriptProcessor liefert die Samples. Die Aufnahme endet nach einer Sprechpause, spätestens nach 15 Sekunden. Die Audiodaten für die Erkennung sind mono, 16 kHz, vorzeichenbehaftet mit 16 Bit. Bei einem Abbruch werden die Tonspur und der Audiokontext geschlossen. Bevor die Aufnahme beginnt, muss die Wiedergabe beendet sein.

Der PC meldet zusätzlich zum öffentlichen Sitzungsschlüssel die verfügbaren Funktionen. Das optionale Suffix in der bestehenden Spalte `pub` wird vor der Auslieferung wieder abgetrennt. So bleiben alte Clients und die bisherige Datenbank gültig. Ein verschlüsselter Sprachauftrag enthält das Kennzeichen `DILO1` für die Erkennung oder `DILO2` für eine gesprochene Antwort mit Gesprächskontext, die Länge der JSON-Metadaten als 32-Bit-Zahl in Little-Endian, die Metadaten und maximal 480.000 PCM-Bytes. Der Desktop prüft vor der Übergabe an Whisper die Datenlänge und das Signal. Er verwendet nur Standardeingabe und -ausgabe. Bei `DILO1` kommt die Erkennung zur Prüfung zurück. Bei `DILO2` und gemeldeter Funktion `coach` erfolgen Erkennung und Antwort im selben Auftrag. Der Client kann den erkannten Satz nachträglich ersetzen. Einzelwortversuche aktualisieren die Szene nicht. Codex erhält reine Textdaten.

Die Gesprächshistorie, ausstehende Bestätigung, Lautvergleiche und Audio-URLs existieren nur im geöffneten Fenster. Felder in `recent` enthalten neben den Zählern eine zufällige Rundenkennung `roundId`, die optionale Themenkennung `focus` und die Markierungen `mini` und `repaired`. Die Kennung ordnet spätere Änderungen derselben Runde zu, wenn ein zweites Gerät ebenfalls übt. Ältere Sicherungen bleiben lesbar.

### Optionale Lautprüfung

Nach der Einrichtung von Piper und Whisper mit dem 64-Bit-Interpreter aus Unsloth Studio (CPython 3.13) in PowerShell ausführen.

```powershell
.\tutor\install-pronunciation.ps1 -Install
.\tutor\install-pronunciation.ps1
```

Der erste Aufruf lädt rund 400 MB in `%LOCALAPPDATA%\Dilo\aussprache`. Der zweite verifiziert die sechs Dateien und den Import von sherpa-onnx. Die Binärpakete sind mit Prüfsummen festgelegt und liegen in einem eigenen Ordner. Das Skript nutzt die bereits vorhandene ONNX-Laufzeit der Piper-Installation. Mit `-ModelSource` können vorab geladene Dateien aus einem Verzeichnis übernommen werden. Bei abweichenden Prüfsummen bleiben die vorhandenen Dateien erhalten. Zum Aktivieren den Tutor neu starten.

Die zusätzliche Fähigkeit `phones` wird zusammen mit `whisper` gemeldet. Die Lauterkennung in `tutor/phones.py` arbeitet auf 16-kHz-Mono-PCM und bekommt keine Musterlösung. Der spanische Zipformer und ein mehrsprachiges Wav2Vec2-Modell liefern unabhängig voneinander Laute. Bei kurzen Signalen wertet der Tutor mehrere Startpositionen aus. Die zeitlichen Anker für die Wiedergabe im Satz sind Schätzungen des zweiten Modells.

- Bei `phones: true` liefert die verschlüsselte Antwort auf einen spanischen Sprachauftrag neben dem Whisper-Text die beiden Lautfolgen. Für `unit: true` sendet der Browser ausschließlich die Einzelwortaufnahme mit den Steuerfeldern und bekommt nur die Lautfolgen zurück. Weder Whisper noch das Chatmodell ergänzen dann Wörter.
- `app/sounds.js` ordnet die Folgen dem gewählten Kurssatz oder im freien Gespräch dem erkannten Text zu. Beide Pfade müssen dieselbe Stelle stützen. Die Auswertung berücksichtigt Schreibvarianten und verschiedene regionale Lautungen. Sie kann Fehler übersehen. Eine abweichende Wortwahl, unsichere Wortgrenzen und kurze Wörter werden zurückhaltend behandelt. Die Modellwerte sind keine Bewertung der lernenden Person.
- `mode: "pronounce"` dient ausschließlich der Wiedergabe einzelner spanischer Wörter im Livechat, wenn das Hörbeispiel im Kurs fehlt. Die Ausgabe kommt vom lokalen Piper. Die Übungen für einzelne Wörter verändern den Gesprächsverlauf nicht. Beim Schließen werden die lokalen Aufnahme-URLs freigegeben.
- Bei fehlender Verbindung oder der Auswahl **Nur in diesem Browser** zeigt die App einen Wortvergleich. Die 577 isolierten Vorbilder und die 46 zusätzlichen langsamen Varianten liegen im App-Cache. `tools/audio-packs.json` hält die Reihenfolge der veröffentlichten Sprachpakete fest. Die 27 Medienpakete der vorherigen Version lassen sich nach Prüfung der Länge und des SHA-256-Werts lokal übernehmen. Der vollständige Kurs verwendet 35 Medienpakete.

### Zugang und Tests

Die Produktionsanmeldung ist an das Windows-Profil und die private Website gebunden. Bei einem neuen Profil einen eigenen auf diese Site beschränkten Zugang über Sites einrichten. Für `$py` den Interpreter aus Studio verwenden. Nur bei der Ersteinrichtung `& $py -B tutor/access.py` ausführen und zuerst die HTTPS-Adresse der eigenen Site ohne `/lernen/` eingeben. Danach den Zugang verdeckt im Terminal eingeben. Das Ziel bleibt mit dem Zugang per Windows-Datenschutz-API im Benutzerprofil gespeichert. Eine vorhandene Einrichtung bleibt gültig. Der ausgegebene Vergleichswert hinter `RELAY_DIGEST=` gehört als `DILO_BRIDGE_SHA256` in die geschützte Site-Konfiguration. Der Vergleichswert eines neuen Tutors ersetzt den vorigen. Nie Zugangsdaten, Modellgewichte oder die Windows-Datei `zugang.dat` in Git übernehmen.

```powershell
$py = "$env:USERPROFILE\.unsloth\studio\unsloth_studio\Scripts\python.exe"
& $py -B checks/tutor-course.py
& $py -B -X utf8 checks/adaptive.py
& $py -B -X utf8 checks/launcher.py
```

Diese Prüfungen laufen ohne Modell und Netzwerk. Sie decken unter anderem Mengenangaben von 1 bis 100 als Ziffern und Wörter, geänderte Buchungen, Einzel- und Gesamtpreise sowie die Zuordnung der Kursrollen ab.

Der optionale Aufruf `& $py -B -X utf8 checks/live-site.py --production --assets-only --verify-course` lädt die statischen Dateien der privaten Veröffentlichung und vergleicht sie byteweise mit `site/public/`. Der Test erkennt die zusätzliche Cloudflare-Markierung im HTML und verändert keine laufende Tutorverbindung. `& $py -B -X utf8 checks/whisper.py --course` prüft alle synthetischen Karten mit der PC-Erkennung. Bei `checks/hands-free.py` liefert `--timing` zusätzlich Ladezeiten, einzelne Modellzeiten und Fehlerklassen ohne Anfrageinhalte.

Für den isolierten Test `& $py -B tutor/access.py --probe` mit einem frei erfundenen Testwert von mindestens 17 Zeichen verwenden. Nur den ausgegebenen Vergleichswert für diesen Test in `site/.dev.vars` als `DILO_BRIDGE_SHA256=…` speichern und den lokalen Testserver neu starten. `& $py -B checks/tutor-window.py` testet die gesamte Strecke mit synthetischer Sprache, beiden echten Modellen, dem Wechsel vom Handy und dem Schließen des Tutors. `checks/live-site.py --production` ist ein separater Verbindungstest für die tatsächliche private Website bei geschlossenem Tutor. Er sendet keine Gesprächsdaten.

Mit installiertem Whisper und PyAV prüft `& $py -B -X utf8 checks/whisper.py` die PC-Erkennung mit kurzen spanischen Kursbeispielen, stillen Signalen und unterschiedlichen Nachrichtengrößen. Für den kompletten Test mit aktiver lokaler Vorschau `& $py -B -X utf8 checks/hands-free.py` starten. Das Skript nutzt die getrennte lokale Testdatenbank und simulierte Mikrofonaufnahmen. Nur mit `--codex` sendet der Test die erfundene Hotelunterhaltung als Text an Codex und nutzt das angemeldete Kontingent. Die Installation und alle Windows-Tests benötigen das Windows-Profil, unter dem die Modelle eingerichtet wurden.

### Den [Sprachcoach](LIVECHAT.md) prüfen

```powershell
& $py -B -X utf8 checks/coach.py
& $py -B -X utf8 checks/whisper-dialogue.py
& $py -B -X utf8 checks/hearing.py --full

# Mit isoliertem Vorschau-Server und Testzugang, nacheinander
& $py -B -X utf8 checks/hands-free.py --coach
& $py -B -X utf8 checks/hands-free.py --oral
& $py -B -X utf8 checks/hands-free.py --oral --gross
& $py -B -X utf8 checks/hands-free.py --mini
& $py -B -X utf8 checks/hands-free.py --profile
& $py -B -X utf8 checks/hands-free.py --profile --gross
& $py -B -X utf8 checks/hands-free.py --phonetic-loop
```

Der erste Test nutzt ein Testmodell. Die zwei folgenden prüfen lokale Erkennung und akustische Kontraste mit synthetischen Stimmen. Der Browserdurchlauf mit `--oral` speist nach dem Start sechs Äußerungen in Folge ein. Er prüft die Wiedergabe in beiden Sprachen, einen Korrekturversuch, den ganzen Satz, die Rückfrage zum Lernstand und eine gesprochene Pause. `--mini` deckt die Wiederaufnahme eines Themas, die Synchronisierung der Übungsdaten, Zahlen, Gesprächswechsel und das Prüfen vor dem Senden ab. `--profile` verwendet eine fiktive Lernhistorie und prüft das neue Gesprächsthema am Gepäckschalter, den A2-Zusatz am Hafen, die Vereinfachung nach Hilfe, den Wechsel in die Bäckerei und den Abgleich mit einem zweiten Browserprofil. `--phonetic-loop` prüft ein abweichend gesprochenes Wort, zwei Versuche und die Rückkehr zur Bestellung. Ein echtes Android-Gerät und spontane Lernersprache sind durch diese Tests nicht abgedeckt.

### Aussprache testen

```powershell
node checks/sounds.cjs
& $py -B -X utf8 checks/phonetics.py
& $py -B -X utf8 checks/phonetics.py --corpus
& $py -B -X utf8 checks/hands-free.py --words
```

Der erste Test deckt Wortgrenzen, Markierung, Varianten und widersprüchliche Ergebnisse ab. Die nächsten beiden verwenden die installierten Modelle und PyAV. `--corpus` verarbeitet 953 Satzbeispiele der Lernrolle, 577 Wortaufnahmen und 46 langsame Varianten. `--slow-only` prüft gezielt die langsamen Varianten. Zehn synthetische Testdateien unter `checks/fixtures` prüfen gezielte Abweichungen wie „lese“ für „leche“, „reselva“ für „reserva“ und einen hörbaren Anlaut beim stummen h in „hotel“. Dabei müssen Wort, Buchstaben und gehörter Laut zur jeweiligen Aufnahme passen. Die Testdaten eignen sich für Regressionstests. Sie liefern keine Trefferquote für echte Lernende.

Der letzte Test benötigt den isolierten Vorschau-Server und den separaten Testzugang. Er simuliert die Aufnahme über Web Audio, prüft die Verschlüsselung, die markierte Stelle, die Wiedergabe, erneute Versuche, den Rücksprung zum Satz, das Abbrechen und den Livechat einschließlich des Entwurfs vor dem Absenden. Diese Aufnahmen stammen ausschließlich aus den Testdateien und dem Kurs. Keine Mikrofonfreigabe für echte Eingaben ist nötig.

### Eigene private Web-App bereitstellen

Das öffentliche Repository enthält die Quellen, Kursmedien und Tests. Der Lernstand bleibt bei der jeweiligen Installation. Ein Push auf GitHub ändert die private Veröffentlichung nicht. Die lokale Vorschau verwendet ein simuliertes Konto. Sie dient ausschließlich zum Entwickeln am eigenen Rechner.

1. Für den Geräteabgleich eine eigene private ChatGPT Site mit Anmeldung, Worker und D1-Datenbank verwenden. Den Zugriff auf das eigene Konto beschränken. Die Tutorverbindung ist für eine Person vorgesehen. Ein weiterer zugelassener Nutzer könnte sonst ebenfalls Anfragen an den verbundenen PC stellen.
2. Den Quellstand aus `site/` in das verwaltete Sites-Projekt übernehmen. Die von Sites vergebene Projekt-ID behalten und D1 unter `DB` binden. Bei einer neuen Datenbank die Migration aus `site/drizzle/` über den Bereitstellungsprozess anwenden. Für Updates die vorhandene Datenbank erhalten.
3. Der reguläre Befehl `npm run build` erzeugt die Kursdateien in `site/public/`. Diesen Ordner mit der Web-App ausliefern. Wenn der verwaltete Sites-Arbeitsordner im Projektstamm `dilo-mobil/` heißt, schreibt `node tools/mobile.cjs --hosting` direkt in dessen `public/`. Dieser zweite Arbeitsordner ist von GitHub ausgeschlossen.
4. Im Sites-Projekt den Server bauen, die Anwendung privat bereitstellen und die Anmeldung unter `/lernen/` prüfen. Ohne Freigabe müssen Kursdateien und Lernstand für anonyme Nutzer gesperrt bleiben. Erst danach den optionalen [PC-Zugang](#zugang-und-tests) einrichten.
5. Unter demselben Konto eine Übung im ersten Browser beginnen. Auf **Synchronisiert** warten und im zweiten Browser mit **Weiterlernen** fortsetzen. Für die Offline-Nutzung in jedem Browser den Kurs einmal laden.

### Tests der eigenständigen Datei

Die Browsertests verwenden Playwright mit installiertem Microsoft Edge. Die aktuelle Version wurde mit Node.js 24 und Playwright 1.62.1 geprüft. Die Tests verwenden eigene Browserprofile. Screenshots werden unter `.build/` und `.qa/` gespeichert.

```powershell
node checks/standalone.cjs
node checks/persistence.cjs
node checks/display-name.cjs
node checks/full.cjs
node checks/walk.cjs
node checks/responsive.cjs
node checks/mic.cjs
node checks/speech-web.cjs --course
node checks/echo.cjs
node checks/folder.cjs
```

- Der Logiktest umfasst 335 Durchgänge und 2.883 Schritte. Er prüft unter anderem die Wiederaufnahme nach einzelnen Aufgaben, Schaltjahre, wechselnde Zeitzonenoffsets, Fälligkeit, Mehrfachklicks und die Zuordnung aller Audiodateien.
- Der vollständige Oberflächentest durchläuft alle Lektionen und jedes Gespräch dreimal, jeweils laut und leise. Nach zwei guten Durchgängen wird die alternative Fassung geprüft. Der Layouttest prüft 14 Ansichten bei 16 Breiten von 320 bis 1.920 Pixeln.
- Der Test für den Lernstand beendet den Browser vollständig und öffnet ihn im gleichen Testprofil erneut. Er prüft außerdem absichtlich unlesbare Teststände.
- Der Ordnertest nutzt echte browserinterne Dateihandles auf einer im Test abgefangenen sicheren Adresse. Die Auswahl des Ordners ist simuliert. Der Windows-Berechtigungsdialog für einen realen OneDrive-Ordner wurde nicht bedient.
- Die Audiotests verwenden synthetische Eingaben. Sie prüfen auch einen leisen Eingang, stationäres Brummen, Unterbrechungen, verzögerte Mikrofonfreigabe, hörbare Korrekturen und das Umschalten zwischen Wiedergabe und Aufnahme. Die Standardauswahl mit 41 Phrasen lässt sich mit `--course` auf alle 288 Kurskarten erweitern. Die Leistung bei echter Sprache, Akzenten und Hintergrundgeräuschen kann abweichen.

## Nur bei neuen Medien nötig

- `& $py -B -X utf8 tools/coach_prompts.py` erzeugt die fünf deutschen Ansagen für Wortwiederholungen mit der installierten Piper-Stimme. Die fertigen MP3-Dateien in `mobile/prompts/` gehören zum Web-Build.

- `node tools/voices.cjs` exportiert die Sprechaufträge nach `.build/voice-jobs.json` und schreibt `app/voices.js`. Die Namen der MP3-Dateien hängen vom Text und der Rolle ab.
- Für neue Hörbeispiele benötigt `tools/voices.py` Python, NumPy, Piper TTS 1.9.2 sowie imageio-ffmpeg oder lameenc. Die in den [Quellen](../licenses/QUELLEN.md) genannten spanischen Medium-Modelle und ihre Konfigurationen werden als `.build/davefx.onnx`, `.build/davefx.onnx.json`, `.build/sharvard.onnx` und `.build/sharvard.onnx.json` erwartet. Das Skript ergänzt fehlende Clips. Nach Änderungen nicht mehr zugeordnete eigene Clips prüfen und aus dem Auslieferungsordner nehmen. Danach `node tools/grammar.cjs` und die regulären Tests ausführen.
- Zum Erzeugen neuer Einzelwörter `& $py -B -X utf8 tools/words.py` und danach `node tools/pack-words.cjs --pack` ausführen. Voraussetzung sind die lokale PC-Stimme, lameenc und für die zweite Stimme die beiden davefx-Dateien in `.build`. `tools/word-takes.json` enthält die ausgewählten Varianten. Bereits erzeugte Aufnahmen in `.build/words` werden weiterverwendet. Erneute Synthese kann anders klingen. Neue Wörter vor dem Einchecken einzeln durchhören und nach dem Packen den Korpustest starten. Für reguläre Builds sind die fertigen Wortaufnahmen bereits eingecheckt.
- Die zweite Stimme steckt in `app/offline/despacio.bin` und dem Index `app/slow-index.js`. Die optionalen Alternativen werden nur mit `node tools/pack-words.cjs --slow` aus bereits geprüften Einzeldateien in `.build/ejemplos` neu erstellt. Ein dritter Wert im Index markiert Wörter, bei denen dieselbe deutliche Aufnahme in beiden Geschwindigkeiten verwendet wird. Keine Originalaufnahmen, fortsetzbaren Sprachdaten oder Stimmkennungen ins Repository übernehmen.
- Die fertige Erkennung liegt in `app/offline/`. Für einen Neuaufbau erwartet `tools/browser-model.cjs` die entpackte npm-Ausgabe von vosk-browser 0.0.8 unter `.build/vosk-browser/package/` sowie das enthaltene Archiv `app/offline/model-es.tar.gz` mit einem einzigen Modellordner auf oberster Ebene. Es passt den Worker für ein eingebettetes Blob und flüchtigen Modellspeicher an. Die Worterkennung verwendet eine gemeinsame Wortliste für alle Kursaufgaben.
- `node tools/icons.cjs` aktualisiert bei installiertem Lucide die eingebetteten Symbole. Die [Illustrationsübersicht](illustrations.md) enthält die verwendeten Prompts und Dateien.
