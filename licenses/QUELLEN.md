# Dilo – Quellen und Lizenzen

Der Kurs, die Lernlogik, die Texte und die Bedienoberfläche wurden für dieses Projekt erstellt. Alle zum Üben benötigten Ressourcen sind in Dilo.html eingebettet.

## Spanische Hörbeispiele

Die MP3-Dateien in `app/voices` sprechen die eigens geschriebenen Beispiele und Dialoge. Beim Erstellen kamen [Piper 1.9.2](https://github.com/OHF-Voice/piper1-gpl), die unten genannten Stimmen für Spanisch aus Spanien und je nach Umgebung FFmpeg oder LAME über lameenc zum Einsatz. Sprechtempo, Pausen, Zahlenaussprache und Lautstärke wurden angepasst. Die Trainingsdaten, Sprachsyntheseprogramme und Synthesemodelle sind im Laufzeitpaket nicht enthalten.

- **davefx medium** verwendet laut [Modellkarte](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/davefx/medium/MODEL_CARD) einen [OHF-Voice-Datensatz](https://github.com/OHF-Voice/voice-datasets) unter [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **sharvard medium** verwendet laut [Modellkarte](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/sharvard/medium/MODEL_CARD) den Datensatz *Sharvard_IJA* von Vincent Aubanel, Maria Luisa García Lecumberri und Martin Cooke, LISTA Consortium, 2014. [Datensatz im Edinburgh DataShare](https://datashare.ed.ac.uk/handle/10283/574), [DOI 10.7488/ds/75](https://doi.org/10.7488/ds/75), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Die Beispiele wurden aus neuen Texten synthetisiert und als MP3 kodiert.

Die 577 isolierten Hörbeispiele im MP3-Paket `app/offline/palabras.bin` wurden mit denselben beiden Piper-Stimmen synthetisiert, in der Lautstärke angeglichen und mit [LAME über lameenc](https://github.com/chrisstaite/lameenc) kodiert. Die absichtlich veränderten Sprachbeispiele unter `checks/fixtures` sind synthetische Aufnahmen mit der Stimme sharvard. Sie dienen nur den Tests.

Die 46 zusätzlichen, langsam gesprochenen Beispiele in `app/offline/despacio.bin` wurden mit einer für Dilo erstellten synthetischen Stimme in OpenAI Sound (AudioGen) auf Spanisch erzeugt. Die Beispiele wurden aus der Aufnahme geschnitten, in der Lautstärke angeglichen und mit FFmpeg über PyAV als MP3 kodiert. Das Stimmenprofil und die Originalaufnahme sind privat und gehören nicht zum Kursdownload.

## Deutscher Sprachcoach und lokale Erkennung

Für kurze deutsche Hinweise und fünf feste Ansagen in `mobile/prompts/` wird die Stimme **Thorsten medium** verwendet. Laut [Modellkarte](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/thorsten/medium/MODEL_CARD) steht der zugrunde liegende deutsche Sprachdatensatz unter [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Die Ansagen sind mit Piper erzeugte neue Texte. Die Stimme selbst wird separat auf dem PC installiert.

Die lokale Erkennung nutzt [Whisper](https://github.com/openai/whisper) und [whisper.cpp](https://github.com/ggml-org/whisper.cpp). Die optionale GPU-Version stammt aus der [Windows-Freigabe b5907](https://github.com/ggml-org/whisper.cpp/releases/tag/b5907). Dilo lädt die Laufzeit bei der Einrichtung separat. Das Repository und der Kurs enthalten weder die PC-Modelle noch die CUDA-Bibliotheken.

## Optionale Lautprüfung am PC

Die folgenden Modelle und Bibliotheken werden getrennt für das Windows-Profil eingerichtet. Sie sind weder in der HTML-Datei noch in der Web-App enthalten.

- [Bookbot, spanischer Zipformer](https://huggingface.co/bookbot/sherpa-onnx-zipformer-streaming-robust-es-v0) mit [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) für die spanische Lautfolge.
- [Wav2Vec2 XLSR 53 eSpeak von Meta](https://huggingface.co/facebook/wav2vec2-xlsr-53-espeak-cv-ft) in der [ONNX-Fassung von Dayfob](https://huggingface.co/Dayfob/wav2vec2-xlsr-53-espeak-cv-ft-onnx) für eine zweite Lautfolge und eine zeitliche Zuordnung mit [ONNX Runtime](https://github.com/microsoft/onnxruntime).
- Grundlage für die handgeschriebenen Zuordnungen von Buchstaben zu spanischen Lauten und die vereinfachten Lernhinweise ist unter anderem die [Orthografie der Real Academia Española](https://www.rae.es/diccionario-estudiante/docs/ortografia.pdf#page=2).

## Lokale Worterkennung

- [Vosk-Browser 0.0.8](https://www.npmjs.com/package/vosk-browser/v/0.0.8) von Ciaran O’Reilly mit den [WebAssembly-Bindings für Vosk](https://github.com/ccoreilly/vosk-browser). Der lokal angepasste Worker liest das Modell aus einer eingebetteten Datei und hält es nur im Arbeitsspeicher. Das Skript `tools/browser-model.cjs` dokumentiert die Änderungen.
- [Vosk API](https://github.com/alphacep/vosk-api) und das kleine spanische Modell [vosk-model-small-es-0.42](https://alphacephei.com/vosk/models), Alpha Cephei und AC Technologies LLC. Die Modellinhalte wurden als komprimiertes Archiv eingebettet. `app/offline/phrases.js` enthält den ergänzenden Wortschatz aus dem Kurs. [Apache 2.0](Vosk-Apache-2.0.txt) und [Hinweise zu Vosk-Browser, Kaldi und weiteren Komponenten](Vosk-browser-NOTICE.txt).

## Anzeige und Gestaltung
- [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) von The DM Sans Project Authors, als WOFF2-Datei für Dilo eingebunden. [SIL Open Font License 1.1](DM-Sans-OFL.txt).
- [Lucide](https://lucide.dev/license) liefert die in `app/icons.js` eingebundenen Liniensymbole. [Lizenzhinweise](Lucide.txt).
- Die Illustrationen wurden für Dilo mit dem integrierten Bildgenerator erstellt. Die [Bildübersicht mit den Prompts](../tools/illustrations.md) ordnet die Motive den Dateien zu.
