"""Generate minimal pairs locally. Verify that neither version of a sound is favoured by the recognizer."""

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tutor"))
from course_reference import normalize
from hearing import reconcile
from phones import Analyzer
from spanish import Voice
from transcribe import recognize


def samples(v, text, speaker, speed):
    cfg = v.pt.SynthesisConfig(speaker_id=speaker, length_scale=speed, noise_scale=0, noise_w_scale=0)
    audio = v.np.concatenate([x.audio_float_array for x in v.voice.synthesize(text, syn_config=cfg)])
    data = v.np.interp(v.np.arange(0, len(audio), 22050 / 16000), v.np.arange(len(audio)), audio)
    return bytes(6400) + v.np.int16(v.np.clip(data, -1, 1) * 32766).tobytes() + bytes(9600)


if __name__ == "__main__":
    v = Voice()
    analyzer = Analyzer()
    prior = matches = regressions = total = onsets = 0
    cases = [(1, 1.10), (0, 1.18), (1, 0.99)] if "--full" in sys.argv else [(1, 1.10)]
    for speaker, speed in cases:
        for name in ("Ana", "Carlos", "Pablo", "María"):
            for word in ("en", "a"):
                phrase = f"Tengo una reserva {word} nombre de {name}."
                pcm = samples(v, phrase, speaker, speed)
                start = time.monotonic()
                text, lang = recognize(pcm, "auto", live=True)
                refined = reconcile(text, analyzer.read(pcm))
                onsets += normalize(refined).startswith("tengo ")
                goal = f" {word} nombre"
                before = goal in normalize(text)
                after = goal in normalize(refined)
                print(
                    speaker,
                    speed,
                    name,
                    word,
                    "ok" if before else "miss",
                    "=>",
                    "ok" if after else "miss",
                    round(time.monotonic() - start, 2),
                )
                total += 1
                prior += before
                matches += after
                regressions += before and not after
    print("Pairs", total, "Whisper", prior, "+ independent phones", matches, "regressions", regressions,
          "intact first word", onsets)
    assert matches >= prior and not regressions and matches >= total * 0.80
    assert onsets >= total * 0.9
    if "--full" in sys.argv:
        for speaker in (0, 1):
            for actual, other in (("Tengo", "Metimos"), ("Tenemos", "Tengo"), ("Metimos", "Tenemos")):
                pcm = samples(v, actual + " una reserva en nombre de Ana.", speaker, 1.13 if speaker else 1.04)
                decoded = analyzer.read(pcm)
                for given in (actual, other):
                    heard = reconcile(given + " una reserva en nombre de Ana.", decoded)
                    assert heard.split()[0] == actual, (speaker, actual, given, heard)
        print("PASS 12 checks of matched and mismatched initial verbs on two voices")
