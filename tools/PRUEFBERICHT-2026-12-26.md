# Dilo · Prüfung vom 26. Dezember 2026

[Projekt](../README.md) · [Bedienung](ANLEITUNG.md) · [Vergleich mit fünf Sprachlern-Apps](APP-VERGLEICH.md) · [Tests wiederholen](ENTWICKLUNG.md)

Der getestete Kurs enthält 12 Kapitel, 48 Lektionen, 288 Karten und 25 Situationen mit je zwei geführten Abläufen. Für den KI-Livechat gibt es 78 Einstiege mit zugehörigen Zusatzaufgaben, die aktuelle Lektion und den Zahlentrainer. Die Tests verwendeten ein separates lokales Konto, erfundene Lernstände und synthetische Stimmen.

## So reagiert der Tutor

| Probe | Beobachtung |
| --- | --- |
| Ein bekannter Ausdruck mit *maleta*, erste Runde am Gepäckschalter | Die Aufgabe griff das Wort wieder auf. Die Stufe blieb **Einfach**. Der Satz nach Aufklappen des Beispiels wurde als unterstützt erfasst. |
| Zwei vorangegangene selbstständige Runden am Hafen mit gefestigtem Wortschatz | Die Bootsfahrt begann auf **A2**. Für drei Personen waren draußen nur zwei Plätze frei. Dilo fragte nach Plätzen im Innenraum. Nach der Entscheidung kam die Zahlungsfrage. |
| „Was heißt das?“ während dieser Bootsfahrt | Der Tutor erklärte die Frage. Die nächste Antwort wurde als unterstützt gezählt. Auf **A1** wurden Bargeld und Karte zur Wahl gestellt. |
| „Lass uns in die Bäckerei gehen.“ | Neuer Schauplatz, neue Rolle und **Einfach**. Der Eintrag für den Hafen blieb separat erhalten. |
| 38 erfolgreiche Minirunden mit einem simulierten Lernstand | Alle 25 Rollenspiele erschienen mindestens einmal. Der Vergleichsdurchlauf mit Hilfe vor jeder Antwort blieb durchgehend auf **Einfach**. Das ist eine deterministische Prüfung der Auswahlregeln. |
| Modellfehler bei einer offenen Antwort | Nach einem simulierten Zeitlimit und einer simulierten Codex-Kontingentgrenze ließ sich derselbe Text bewusst mit dem kleinen lokalen Modell erneut senden. Der Antwortzähler erhöhte sich einmal. |

Die vollständige Gesprächsfolge vom Koffer bis zur Bäckerei lief über die lokale Testverbindung mit **Qwen3.5 9B** und **Qwen4 35B**. Der Chat mit **Codex** wurde separat mit einem erfundenen Hotelgespräch und der vorhandenen Anmeldung geprüft. Für den Lauf mit Codex wurde das angemeldete Kontingent genutzt. Freisprechen, deutsche Zwischenfragen, Aussprachetraining und Pause wurden mit eingespeisten Tonbeispielen geprüft.

Eine weitere Runde prüfte die sechs Lernziele der Lektion „Brot und Gebäck“. Dilo verlangte das Stangenbrot zunächst ohne sichtbare spanische Lösung und erkannte „Una barra de pan, por favor“ als selbstständige Anwendung. In **Meine Lektion** zählt auch „ocho“ als richtige Einzelantwort. Bei „No entiendo“ unterscheidet der Tutor eine gefragte Übersetzung von einer Bitte um Hilfe. Beide lokalen Modelle griffen die anschließend bestellten acht Fahrkarten nach Madrid korrekt auf. Eines fragte nach dem Reisetag, das andere nach der Rückfahrt.

Für alle 288 Karten prüfte die Kurslogik die Antwort mit Hilfe, ohne Hilfe und als unmittelbare Wiederholung. Ein Test ohne Sprachmodell prüfte für jede Karte den Einstieg und die anschließende Anwendung auf allen drei Stufen. Die 48 zusätzlichen A2-Aufgaben waren erreichbar. Nach Nutzung einer Hilfe blieb die Anschlussaufgabe einfach.

Beim Test mit dem großen Modell gab es unter knappen Speicherbedingungen einen Antwortausfall und einen langsamen Start. Im erfolgreichen einzelnen Messlauf dauerte der Start rund 54 Sekunden. Die Modellaufrufe lagen zwischen 1,1 und 7 Sekunden. Beim kleinen Modell waren es rund 11 Sekunden beim Start und 0,45 bis 1,73 Sekunden je Modellaufruf. Eine Gesprächsantwort kann mehrere Aufrufe, Sprachverarbeitung und Übertragung umfassen. Die Messwerte gelten für diesen PC und diese Testläufe.

## Kurs, Ton und Anzeige

Auf diesem PC kann Whisper sein Modell zwischen zwei Sprachversuchen geladen lassen. Ein eigener Test verglich sieben identische kurze Aufnahmen aufeinanderfolgend in beiden Modi. Einschließlich des ersten Starts sank der Median der reinen Erkennungszeit von 1,192 auf 0,531 Sekunden. Der erste Aufruf mit dem neuen Helfer dauerte 1,956 Sekunden. Bei einer Wiederholung nach den Kursänderungen lagen die Medianwerte bei 0,897 und 0,096 Sekunden. Alle sieben Ergebnisse stimmten im jeweiligen Vergleich im Wortlaut überein. Auslastung und verfügbare Hardware beeinflussen die Zeiten erheblich. Das Beenden des Helfers, der Schutz vor einem veralteten Zeitgeber und der Rückfall auf die alte Ausführung bei fehlendem Helfer wurden geprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Kurslogik | 335 Durchläufe und 2.883 Schritte. Fortsetzen, fällige Wiederholungen, Kalenderwechsel, Ladeprüfung und Kursreferenz bestanden. |
| Bedienung im Browser | 246 Runden mit 2.316 Aufgabenschritten. Alle Lektionen und drei Durchgänge je Rollenspiel, jeweils laut und leise. Der dritte erfolgreiche Durchgang verwendete die andere Fassung. |
| Einzeldatei | 1.297 Hörbeispiele, 577 Einzelwörter, 46 langsame Varianten, 30 Bilder, Schrift und Spracherkennung geladen. Keine externen Anfragen beim Offline-Test. |
| Layout | 224 Ansichten der Einzeldatei, 130 Ansichten der Web-App und 18 Kombinationen für den Gesprächsstart. Zusätzlich drei Größen für den Modellwechsel ab 320 Pixel Breite. |
| Browsererkennung | 288 von 288 synthetischen Karten wurden mit der Kurswortliste und den zugelassenen Varianten zugeordnet. |
| Whisper am PC | 14 von 15 kurzen synthetischen Sätzen wortgleich. Bei *Bien, gracias* kam ein zusätzliches *y* vor. Vier Uhrzeiten und neun zweisprachige Dialogproben bestanden. Von 288 synthetischen Karten wurden mit allgemeinem Reisevokabular 261 den zulässigen Lösungen zugeordnet. Mit dem kürzeren Wortschatz waren es 251. Die freie Unterhaltung bekommt eine eigene, kurze Wortliste. |
| Lautprüfung | 953 Sätze im Korpustest. Von 623 Wortbeispielen wurden 570 als klar und 53 als unsicher eingeordnet. Keine falsche konkrete Korrektur bei diesen Referenzen. Zehn absichtlich veränderte Testfälle erkannt. |
| Hörkontraste | Bei 24 synthetischen Paarbeispielen mit *en nombre de* und *a nombre de* erkannte Whisper im letzten Lauf 20. Mit zwei unabhängigen Lautmodellen waren es 23. Alle zwölf Prüfungen der Anfangsverben bestanden. |
| Anzeigename und Ordner | Der Name blieb im jeweiligen Browser. Abbrechen, Zurücksetzen, Neustart, schmale Displays und fehlende Übernahme in Lernstand und Bericht geprüft. Alte und neue Berichtsüberschriften wurden gelesen, externe Änderungen nicht überschrieben. |
| Zwei Geräte | Zwei unabhängige Browserprofile. Gleichzeitige und verspätete Änderungen, getrennte Gesprächsrunden, verlorene Speicherbestätigung und Rücknahme einer Erkennung geprüft. Für widersprüchliche offene Übungen erschien die Auswahl mit Sicherungskopie. |
| Versionswechsel | Der Browser verwarf eine veraltete Skriptdatei sowie eine veraltete Startseite. Der bisherige Kurs blieb in beiden Fällen offline nutzbar. Als eine Datei nur beim ersten Abruf abwich, aktivierte der Browser nach der Wiederholung das vollständige Update. |
| Offlinekurs | Installation und Neustart ohne Netz bestanden. Bei der Aktualisierung lädt die Schrift DM Sans auch dann aus dem Speicher, wenn der lokale Server je nach Herkunft unterschiedliche Antworten kennzeichnet (`Vary: Origin`). 27 unveränderte Pakete mit 59.760.916 Bytes wurden übernommen. Acht neue Pakete mit 7.359.703 Bytes wurden nachgeladen. Eine beschädigte Kopie derselben Größe wurde erkannt. |

## Veröffentlichung und Grenzen

Die öffentliche Fassung wurde aus dem Git-Index in einen leeren Ordner exportiert. Der Offline-Build gelang mit Node.js ohne installierte Projektpakete und war bytegleich mit der lokalen Datei. Die Installation aus beiden npm-Sperrdateien, der Web-Build, die TypeScript-Prüfung und die Migration einer leeren lokalen D1-Datenbank verliefen erfolgreich. Eine neue Vorschau mit simuliertem Konto begann bei null Antworten. Ein zweites, unabhängiges Browserprofil konnte die begonnene erste Lektion fortsetzen.

Die private Dilo-App wurde mit unverändertem Besitzerzugriff aktualisiert. Der abschließende Abgleich bezog sich auf Version 9. Der anonyme Abruf von Kurs, Startseite, Service Worker und Lernstand wurde abgewiesen. Das Dienstkonto konnte die Kursdateien lesen und erhielt keinen persönlichen Lernstand. Eine leere PC-Verbindung wurde bei der Prüfung der Serverfunktionen geöffnet und geschlossen. Während des abschließenden Dateivergleichs blieb die PC-Verbindung unberührt. Die Prüfung hat keinen Lernstand auf der echten Site verändert.

Der Vergleich des Builds `cf7c8144caa8574660` mit der veröffentlichten Fassung erfasste den Service Worker, alle 83 App-Dateien und 35 Offlinepakete mit insgesamt 75.856.355 Bytes. Alle eigenen Inhalte stimmten byteweise überein. Am Ende der HTML-Seite fügt der Hoster ein dynamisches Cloudflare-Skript hinzu. Diese Ergänzung wurde beim Vergleich separat erkannt. Die veröffentlichte Sites-Revision beginnt mit `0061780`.

Der Windows-Start, die Verknüpfung und die vorhandenen Modellinstallationen wurden separat geprüft. Chrome öffnete den Kurs mit der Option `--app` im eigenständigen Fenstermodus mit einem frischen Testprofil. Anmeldung am lokalen Testserver und erneutes Laden gelangen. Handyansichten und Touch-Eingaben liefen im Browser mit emulierten Geräteeigenschaften. Ein physisches Android-Gerät, die Stimme eines Lernenden und spontane Sprache in einer lauten Umgebung wurden nicht getestet. Die Einstufungen sind Übungsempfehlungen, keine formale Feststellung eines Sprachniveaus.
