# Dilo · Dein Spanisch für die Reise

**[Öffne deine private Dilo-App](https://dilo-spanisch-7mf4g.brawnydog4099.chatgpt.site/lernen/)** auf dem PC und in Chrome auf Android. Melde dich auf beiden Geräten mit demselben ChatGPT-Konto an. Am PC führt ein Doppelklick auf **Dilo online.url** ebenfalls zur Web-App.

## Einmal auf dem Handy einrichten

![QR-Code für den privaten Kurs auf Android](tools/Handy.png)

1. Öffne den Link in Chrome. Du kannst auch den QR-Code im Windows-Tutor mit der Handykamera scannen. Der Code enthält nur die Adresse deiner App.
2. Tippe auf **Offlinekurs laden** und starte den Download über WLAN. Die 876 Hörbeispiele und die spanische Worterkennung brauchen rund 60 MB zusätzlich zur App. Warte, bis **Offline bereit** erscheint.
3. Wähle im Chrome-Menü **⋮** den Eintrag **Zum Startbildschirm hinzufügen** und anschließend je nach Gerät **Installieren** oder **Hinzufügen**. Wenn Dilo **Als App installieren** anbietet, geht es auch direkt darüber.
4. Probiere die erste Lektion aus. Dilo speichert nach den Aufgaben im Browser. Ohne Netz kannst du mit allen vorbereiteten Lektionen, Gesprächen und Wiederholungen weitermachen. Öffne die App nach der Rückkehr ins Netz kurz und warte oben auf **Synchronisiert**. So kannst du am PC an derselben Stelle weitermachen.

Die **Web-App** gleicht deinen Lernstand auch bei ausgeschaltetem PC ab. Tippe auf den Status, um den Abgleich anzustoßen. Wenn beide Geräte verschiedene Übungen bearbeiten, führt Dilo sie zusammen. Bei zwei konkurrierenden Ständen derselben offenen Aufgabe bietet **Stand prüfen** die Wahl. Du kannst beide vorher herunterladen. Verwende ein eigenes Browserprofil und kein privates Fenster. Gelöschte Browserdaten entfernen den Offlinekurs und können noch ausstehende Änderungen löschen.

## Der KI-Tutor am PC

1. Starte [Dilo Tutor starten.cmd](Dilo%20Tutor%20starten.cmd) im Spanisch-Ordner auf deinem Windows-PC per Doppelklick. Warte, bis das kleine Fenster **Bereit** meldet. Lass es geöffnet. Du brauchst kein Browserfenster am PC.
2. Öffne auf dem Handy oder PC **KI-Livechat**. Wähle **Meine Lektion**, **Freies Gespräch** oder eine der 17 Reisesituationen. **Ganz einfach** ist für den Einstieg gedacht. Du kannst nach einer Lektion direkt auf **Lektion mit KI vertiefen** tippen.
3. Hör dir die erste Frage an. **Deutsch** zeigt eine Übersetzung, **Beispiel** hilft dir beim Antworten. Mit dem Schildkrötensymbol wird der Satz langsamer vorgelesen.
4. Tippe auf **Spanisch sprechen**, erlaube bei Bedarf das Mikrofon, antworte und drücke **Stopp**. Prüfe den erkannten Satz und sende ihn ab. Bei Erkennungsfehlern kannst du erneut sprechen oder den Text korrigieren. Über **Tippen** kannst du auch eine kurze Frage auf Deutsch stellen.
5. Unter **Fortschritt** zeigt **KI-Livechat** die Zahl deiner Antworten. Gesprochene Beiträge zählen zusätzlich unter **Gesprochen**. Freie Antworten bekommen keine automatischen Fehlerpunkte. Die KI kann sich beim Hören, bei der Grammatik oder beim Übersetzen irren.

Im Tutorfenster wählst du **Schnell · Qwen3.5 9B** oder **Groß · Qwen4 35B**. Dilo merkt sich die letzte erfolgreiche Auswahl am PC. Auf dem Handy kannst du unter **KI-Modell** für dein Gespräch ein anderes Modell auswählen. Mit **Wie am PC** verwendest du wieder die PC-Voreinstellung. Das Laden beim Wechsel kann einen Moment dauern.

Nach zehn Minuten ohne Anfrage gibt Dilo den Modellspeicher frei. Bei der nächsten Nachricht lädt Dilo das Modell wieder. **Tutor beenden** meldet den PC ab.

Der Livechat braucht Internet und einen eingeschalteten PC. Das Handy kann unterwegs mobile Daten verwenden. Das Häkchen **PC während des Tutor-Betriebs wach halten** verhindert bei geöffnetem Fenster den automatischen Energiesparmodus. Du kannst es ausschalten. Beim manuellen Schlafenlegen und Herunterfahren ist der Tutor nicht erreichbar.

## Was läuft wo?

Die Lektionen und die geführten Dialoge sind redaktionell vorbereitet. Der Livechat erzeugt seine Antworten auf deinem PC mit einem der beiden Unsloth-Modelle und der CUDA-Laufzeit von Unsloth Studio. Die ChatGPT-Anmeldung schützt den Zugang zur privaten App. Dilo benötigt weder einen kostenpflichtigen OpenAI-API-Schlüssel noch Ollama. Ein neues ChatGPT-Gespräch ist vom Dilo-Dialog getrennt.

Die Worterkennung im Browser nutzt Vosk. Im Livechat wird nur der von dir freigegebene Text zusammen mit dem Gesprächskontext und ausgewählten Lernwörtern verschlüsselt an den PC geschickt. Die Stimme für die Antwort erzeugt der PC mit Piper. Die private Website vermittelt die verschlüsselten Nachrichten. Nachrichten sind kurzzeitig abrufbar und werden nach Abholung gelöscht. Nach Verbindungsabbruch kann ein abgelaufener verschlüsselter Auftrag bis zum nächsten Kontakt im Postfach bleiben. Es gibt keinen gespeicherten Gesprächsverlauf. Der Lernstand in der privaten Datenbank enthält Übungsdaten, offene Aufgaben und Statistik.

## Wenn du schon mit Dilo.html geübt hast

Die eigenständige Datei `Dilo.html` funktioniert weiterhin per Doppelklick in Edge, ohne Konto und vollständig im Flugmodus. Sie liegt im Spanisch-Ordner. In einer frischen Git-Kopie erzeugt `node tools/pack.cjs` die Datei.

Die Datei hat einen eigenen Speicher. Für die einmalige Übernahme öffne dort **Einstellungen** und wähle **Sichern**. Wähle in der Web-App **Einstellungen**, **Einlesen** und die JSON-Datei. Prüfe die Vorschau. Die Übernahme ersetzt den aktuellen Web-Lernstand. Sichere ihn vorher, falls du dort bereits geübt hast. Nutze anschließend auf beiden Geräten dieselbe Web-App.

![Dilo beim ersten Start](tools/Vorschau.png)

## Deine ersten fünf Minuten

1. Starte unter **Heute** die Lektion **Hallo sagen**. Hör dir die Grüße an. Mit der Schildkröte hörst du ein Beispiel langsamer.
2. Sprich es laut nach. Mit **Aufnehmen** kannst du dich selbst anhören. Beim ersten Mal fragt der Browser nach der Mikrofonfreigabe. Stoppe die Aufnahme, sobald du fertig bist. Sie endet spätestens nach 15 Sekunden.
3. In einer Sprechaufgabe kannst du auch **Ohne Mikrofon** wählen. Sprich zuerst, decke dann das Beispiel auf und markiere bei Bedarf **Laut gesagt**. Mit **Noch üben**, **Unsicher** oder **Gewusst** entscheidest du, wann du die Karte wiedersehen solltest.
4. Über **Später fortsetzen** kommst du zurück zur Übersicht. Beim nächsten Start bringt dich **Weiterlernen** zur offenen Aufgabe. Die App startet ohne angerechnete Übungen aus früheren Chats.

## Wenn du nur kurz Zeit hast

| Du möchtest … | Öffne |
| --- | --- |
| für ein paar Minuten weiterlernen | **Heute → Lektion starten** oder **Weiterlernen** |
| ohne Ton üben | **Heute → Leise üben**. Dann liest und wählst du Antworten. Ton gibt es nur, wenn du ihn ausdrücklich abspielst. |
| einen Dialog zuerst hören | **Gespräche → Auf der Plaza → Beide Rollen anhören** |
| in den Pausen selbst antworten | **Gespräche → Im Straßencafé → Mitsprechen**. Nach deiner Antwort hörst du ein Beispiel. Bestätige am Ende, wenn du alle Antworten laut gesagt hast. |
| ein Gespräch mit Hilfen durchspielen | **Gespräche → Los geht’s**. Du kannst Übersetzung, Satzanfang und nach der Antwort weitere Formulierungen aufrufen. |
| bestimmte Wörter üben | **Vokabeln**. Filtere nach Kapitel, Merkliste oder unsicheren Karten, dann wähle **Auswahl üben**. |
| Zahlen hören oder sagen | **Vokabeln → Zahlentrainer**. Fang mit 1 bis 10 an. |
| das Tagesziel oder Tempo ändern | **Einstellungen**. Voreingestellt sind fünf Minuten und fünf Karten pro kurzer Runde. |

## So entwickelt sich dein Kurs

Im **Lernpfad** findest du 32 kurze Lektionen in acht Kapiteln. Du beginnst mit Grüßen, Namen und Nachfragen. Dann übst du Café, Zahlen, Restaurant, Wege und Fahrkarten, Hotel und Ferienwohnung, Einkaufen und Verhandeln sowie Smalltalk. In „Ein Abend in Spanien“ wechselst du von der Rezeption zu einer Verabredung und ins Restaurant. Jede Lektion enthält sechs Wörter oder Redewendungen, eine kleine Grammatikaufgabe, einen Lesetext und mündliche Antworten. Schreiben ist für keine Aufgabe erforderlich.

Unter **Gespräche** gibt es 17 Rollenspiele mit je zwei Varianten. Die Gespräche folgen vorbereiteten Szenen. Ab 70 Prozent sicheren Antworten schlägt Dilo beim nächsten Mal die andere Variante vor. Wenn du das Mitsprechen bestätigst, zählt die App die Lernzeit und die gesprochenen Antworten. Eine Station im Lernpfad schließt du über die geführte Runde ab.

**Fortschritt** zeigt dir 7, 14 oder 30 Tage. Der Reiter **Wortschatz** zählt jede der 192 Lernkarten beim ersten Kennenlernen. Wähle einen Tag für die Einzelheiten. „Gefestigt“ bedeutet, dass du die Karte an mindestens drei verschiedenen Lerntagen erfolgreich abgerufen hast. Zum Üben werden auch deine Selbsteinschätzungen gezählt. Der separate Zahlentrainer umfasst 0 bis 100.

Unter **Fortschritt → Wiederholungsplan** siehst du die fälligen Karten und Gespräche. Sichere Karten kommen mit wachsenden Abständen wieder. Schwierige Antworten kannst du am Rundenende gezielt wiederholen. Wenn ein paar Tage dazwischen liegen, bleiben die offenen Wiederholungen erhalten.

## Sicherungen und die eigenständige Datei

Die eigenständige Datei speichert nach den Aufgaben im verwendeten Browser und hält eine vorherige Kopie vor. Öffne möglichst dieselbe Datei am selben Ort mit demselben Browserprofil. Private Fenster, gelöschte Browserdaten, ein anderer Dateipfad oder ein Browserwechsel können diesen Speicher unzugänglich machen.

- **Einstellungen → Sichern** lädt deinen Lernstand als JSON-Datei herunter. Mit **Einlesen** kannst du ihn zurückholen. Vor dem Ersetzen zeigt Dilo dir eine Vorschau. Die App übernimmt auch offene Runden.
- **Einstellungen → Ordner verbinden** ist optional und erscheint in kompatiblen Browsern. Wähle den Projektordner **Spanisch** und erlaube den Zugriff. Im Unterordner `Lernstand` entstehen `Dilo-Fortschritt.json`, bei weiteren Änderungen `Dilo-Sicherung.json` und der lesbare Bericht `Dilo-Lernbericht.md`. Je nach Browsereinstellung kann eine erneute Freigabe nötig sein. Über **Verbindung trennen** beendest du die Aktualisierung, die Dateien bleiben bestehen.
- **Einstellungen → Lernbericht** speichert eine lesbare Übersicht auch ohne Ordnerverbindung. Lege sie für eine gemeinsame Übung hier im Projekt ab oder hänge sie deinem Chat an. Zum Wiederherstellen der App brauchst du die JSON-Datei.

## Zusammen weiterlernen

Wenn der Lernstand im Projekt liegt, reicht bei der nächsten Unterhaltung eine Bitte wie „Übe fünf Minuten mit mir nach meinem Dilo-Lernstand. Stell mir erst zwei Fragen zu unsicheren Wörtern und spiel dann mit mir eine Szene im Café.“ Der Browser allein teilt mir deinen Fortschritt nicht mit.

## Ton und Datenschutz

Die Sprachbeispiele wurden synthetisch auf Spanisch aus Spanien erzeugt. Die optionale Worterkennung läuft lokal und orientiert sich am Kurswortschatz. Sie kann sich verhören und vergibt keine Aussprachebewertung. Nutze das Beispiel und **Meine Aufnahme** zum Vergleich. Wenn dein Mikrofon nicht verfügbar ist, funktionieren die mündlichen Aufgaben auch mit Selbsteinschätzung.

Das Mikrofon startet nur auf deinen ausdrücklichen Klick. Dilo verwirft die Aufnahme beim Aufgabenwechsel. Weder Aufnahme noch Transkript werden Teil der Sicherungen. Bei der optionalen Ordnerkopie können die Fortschrittsdateien durch OneDrive synchronisiert werden.

[Quellen und Lizenzen](licenses/QUELLEN.md) · [Illustrationen und Prompts](tools/illustrations.md) · [Aufbau und Tests](tools/ENTWICKLUNG.md)
