"""Prepare isolated reference takes from the local Dilo Piper voice. No learner input."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"tutor"))
from spanish import Voice

BUILD = ROOT/".build"/"words"
READ = {"s":"ese", "m":"eme", "wifi":"uifi", "check":"chek", "out":"aut", "iva":"iva"}


def vocabulary():
    data = (ROOT/"app"/"voices.js").read_text("utf8")
    phrases = json.loads(data.split("=",1)[1].split(";",1)[0])["a"]
    return sorted(set(re.findall(r"[a-záéíóúüñ]+"," ".join(phrases).lower())))


# A single short word can lose its initial stop at the edge of a synthesis.
# For selected words take the central repetition between two low-energy pauses.
TAKES = {word:int(take) for take,words in json.loads(
    (ROOT/"tools"/"word-takes.json").read_text("utf8")).items() for word in words}

def middle(voice,word,take=17):
    v=voice.voice
    np=voice.np
    speaker=1 if word in ("quiere","con","cuenta","cuestan","pago","favor") else 0
    if take>=19:
        speaker=(take-19)%2
    symbols = ''.join(v.phonemize(word+".")[0][:-1])
    if take<19:
        symbols=symbols.replace("ɲ","nj")
    ph=list(symbols)
    sep=list(", " if take<21 else " , ")
    cfg=voice.pt.SynthesisConfig(speaker_id=speaker,length_scale=1.28 if take<21 else 1.18,noise_scale=.32,noise_w_scale=.12)
    ids=v.phonemes_to_ids(ph+sep+ph+sep+ph+["."])
    x=v.phoneme_ids_to_audio(ids,syn_config=cfg)
    third=len(x)//3
    def pause(center):
        offset=int(third*.255)
        energy=np.cumsum(np.abs(x[center-offset:center+offset]))
        return center-offset+(energy[520:]-energy[:-520]).argmin()+260
    return x[pause(third):pause(2*third)]


def last(voice,word,take):
    # For certain onsets the word is clearer after a neutral lead-in. Remove that lead-in.
    v=voice.dave if take==25 else voice.voice
    np=voice.np
    ph=''.join(v.phonemize(word+".")[0][:-1])
    ph={"y":"ˈi","wifi":"uˈifi","euro":"ˈeuɾo"}.get(word,ph)
    cfg=voice.pt.SynthesisConfig(speaker_id=None if take==25 else 0,length_scale=1.28,noise_scale=.3,noise_w_scale=.12)
    prefix="ˈeŋ " if take==45 else "ˈuna, "
    ids=v.phonemes_to_ids(list(prefix+ph+"."))
    x=v.phoneme_ids_to_audio(ids,syn_config=cfg)
    if take==45:
        left,right,step=.10,.60 if len(word)<4 else .49,530
    else:
        left,right,step=.22 if len(word)>6 else .31,.74 if len(word)<3 else .61 if len(word)<=6 else .50,850
    low,high=int(len(x)*left),int(len(x)*right)
    energy=np.cumsum(np.abs(x[low:high]))
    at=low+(energy[step:]-energy[:-step]).argmin()+step//2
    return x[at:]


def mp3(voice, word, take):
    np = voice.np
    if take == 46 and word == "pícnic":
        # A small boundary keeps the two adjacent obstruents and nasals distinct.
        cfg=voice.pt.SynthesisConfig(speaker_id=1,length_scale=1.28,noise_scale=.32,noise_w_scale=.12)
        ids=voice.voice.phonemes_to_ids(list("pˈik nik."))
        return encode(voice,voice.voice.phoneme_ids_to_audio(ids,syn_config=cfg))
    if take in (23,25,45):
        return encode(voice,last(voice,word,take))
    if take==17 or 19<=take<=22:
        return encode(voice,middle(voice,word,take))
    v = voice.dave if take in (14,15,16) else voice.voice
    speaker, pace = ([(0,1.26),(1,1.21),(0,1.38),(1,1.33),(0,1.19),(1,1.26)][take]
                     if take < 6 else ((take-6)%2,1.28))
    cfg = voice.pt.SynthesisConfig(speaker_id=speaker if take<14 else None, length_scale=pace,noise_scale=.32,noise_w_scale=.19)
    spoken = READ.get(word,word)
    if take < 6 or take>=14:
        text = ["{}.", "{}.", "¡{}!", "¡{}!", "{},", "{},"][take%6].format(spoken)
        arrays = [p.audio_float_array for p in v.synthesize(text,syn_config=cfg)]
    else:
        if word=="wifi":spoken="wifi"
        before,after=[(" "," ."),(", ","."),("... ","."),(", ",", ")][(take-6)//2]
        phones=v.phonemize(spoken+'.')[0][:-1]
        if word=='y':phones=['ˈ','i']
        ids=v.phonemes_to_ids(list(before)+phones+list(after))
        arrays=[v.phoneme_ids_to_audio(ids,syn_config=cfg)]
    if not arrays:
        return None
    samples = np.concatenate(arrays)
    return encode(voice,samples)


def encode(voice,samples):
    np=voice.np
    if not np.isfinite(samples).all() or np.max(np.abs(samples)) < .025:
        return None
    active = np.where(np.abs(samples)>.004)[0]
    samples = samples[max(0,active.min()-900):active.max()+1400]
    if not 2000 < len(samples) < 73000:
        return None
    samples = samples*(.82/np.max(np.abs(samples)))
    pcm = np.int16(np.pad(samples,(1500,3000))*32766)
    enc = voice.lame.Encoder()
    enc.set_in_sample_rate(22050)
    enc.set_channels(1)
    enc.set_bit_rate(48)
    enc.set_quality(2)
    return enc.encode(pcm.tobytes())+enc.flush()


if __name__=="__main__":
    BUILD.mkdir(parents=True,exist_ok=True)
    words=vocabulary()
    voice=Voice()
    second=ROOT/".build"/"davefx.onnx"
    if second.is_file():
        voice.dave=voice.pt.PiperVoice.load(second)
    wanted=set(sys.argv[1:] or words)
    if not wanted.issubset(words):
        raise SystemExit("Unknown word in arguments")
    for word in sorted(wanted):
        take=TAKES.get(word,0)
        base=BUILD/(word+'-'+str(take)+'.mp3')
        if base.is_file():
            continue
        if take in (14,15,16,25) and not hasattr(voice,'dave'):
            raise SystemExit("Missing .build/davefx.onnx and its configuration")
        data=mp3(voice,word,take)
        if not data:
            raise RuntimeError("Review take for "+word)
        base.write_bytes(data)
    print("Word takes prepared",len(wanted),flush=True)
