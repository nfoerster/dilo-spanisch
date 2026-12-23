# Dilo – Quellen und Lizenzen

Der Kurs, die Lernlogik, die Texte und die Bedienoberfläche wurden für dieses Projekt erstellt. Alle zum Üben benötigten Ressourcen sind in Dilo.html eingebettet.

## Spanische Hörbeispiele

Die MP3-Dateien in `app/voices` sprechen die eigens geschriebenen Beispiele und Dialoge. Beim Erstellen kamen [Piper 1.9.2](https://github.com/OHF-Voice/piper1-gpl), die unten genannten Stimmen für Spanisch aus Spanien und FFmpeg zum Einsatz. Sprechtempo, Pausen, Zahlenaussprache und Lautstärke wurden angepasst. Die Trainingsdaten, Sprachsyntheseprogramme und Synthesemodelle sind im Laufzeitpaket nicht enthalten.

- **davefx medium** verwendet laut [Modellkarte](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/davefx/medium/MODEL_CARD) einen [OHF-Voice-Datensatz](https://github.com/OHF-Voice/voice-datasets) unter [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **sharvard medium** verwendet laut [Modellkarte](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/sharvard/medium/MODEL_CARD) den Datensatz *Sharvard_IJA* von Vincent Aubanel, Maria Luisa García Lecumberri und Martin Cooke, LISTA Consortium, 2014. [Datensatz im Edinburgh DataShare](https://datashare.ed.ac.uk/handle/10283/574), [DOI 10.7488/ds/75](https://doi.org/10.7488/ds/75), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Die Beispiele wurden aus neuen Texten synthetisiert und als MP3 kodiert.

## Lokale Worterkennung

- [Vosk-Browser 0.0.8](https://www.npmjs.com/package/vosk-browser/v/0.0.8) von Ciaran O’Reilly mit den [WebAssembly-Bindings für Vosk](https://github.com/ccoreilly/vosk-browser). Der lokal angepasste Worker liest das Modell aus einer eingebetteten Datei und hält es nur im Arbeitsspeicher. Das Skript `tools/browser-model.cjs` dokumentiert die Änderungen.
- [Vosk API](https://github.com/alphacep/vosk-api) und das kleine spanische Modell [vosk-model-small-es-0.42](https://alphacephei.com/vosk/models), Alpha Cephei und AC Technologies LLC. Die Modellinhalte wurden als komprimiertes Archiv eingebettet. `app/offline/phrases.js` enthält den ergänzenden Wortschatz aus dem Kurs. [Apache 2.0](Vosk-Apache-2.0.txt) und [Hinweise zu Vosk-Browser, Kaldi und weiteren Komponenten](Vosk-browser-NOTICE.txt).

## Anzeige und Gestaltung
- [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) von The DM Sans Project Authors, als WOFF2-Datei für Dilo eingebunden. [SIL Open Font License 1.1](DM-Sans-OFL.txt).
- [Lucide](https://lucide.dev/license) liefert die in `app/icons.js` eingebundenen Liniensymbole. [Lizenzhinweise](Lucide.txt).
- Die Illustrationen wurden für Dilo mit dem integrierten Bildgenerator erstellt. Die [Bildübersicht mit den Prompts](../tools/illustrations.md) ordnet die Motive den Dateien zu.
