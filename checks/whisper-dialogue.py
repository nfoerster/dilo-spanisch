"""Synthetic speech on the installed PC voices. Never requests a microphone or keeps audio."""
import sys
import time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tutor"))

from spanish import Voice
from course_reference import normalize
from transcribe import recognize


def utterance(voice, lang, text):
    model=voice.german if lang=="de" else voice.voice
    np=voice.np
    cfg=voice.pt.SynthesisConfig(speaker_id=None if lang=="de" else 1,length_scale=1.13,noise_scale=.4,noise_w_scale=.29)
    samples=np.concatenate([x.audio_float_array for x in model.synthesize(text,syn_config=cfg)])
    mono=np.interp(np.arange(0,len(samples),22050/16000),np.arange(len(samples)),samples)
    return bytes(7104)+np.int16(np.clip(mono,-1,1)*32766).tobytes()+bytes(9344)


if __name__=="__main__":
    v=Voice()
    assert v.speak_de("Probier es noch einmal.") and v.speak("Hola, ¿qué tal?", "basic")
    assert recognize(bytes(6000),"auto")==("","auto")
    cases=[
        ("de","Was heißt das?",("was heisst","was ist")),
        ("es","Tengo un reserva a nombre de Pablo.", ("un reserva",)),
        ("de","Nochmal bitte.",("noch mal","nochmal")),
        ("es","Tengo una reserva en nombre de Ana.",("en nombre",)),
        ("de","Ich habe das nicht verstanden.",("nicht verstanden",)),
        ("es","Un café con leche, por favor.",("con leche",)),
        ("de","Ein bisschen schwieriger.",("schwieriger",)),
        ("es","Para tres personas.",("tres","3")),
        ("de","Pause.",("pause",)),
    ]
    failed=[]
    for lang,text,expected in cases:
        pcm=utterance(v,lang,text)
        start=time.monotonic()
        result,detected=recognize(pcm,"auto",live=True)
        print(detected,round(time.monotonic()-start,2),result)
        if detected!=lang or not any(x in normalize(result) for x in expected):
            failed.append(text)
    assert not failed, failed
    print("PASS bilingual Whisper and both voices")
