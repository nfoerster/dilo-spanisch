"""Build the Spanish voice pack offline. Only the resulting MP3 files ship."""
from pathlib import Path
import subprocess as sp
import sys
import json
import re
import os

ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'.build'
out=ROOT/'app'/'voices'
out.mkdir(exist_ok=True)
installed=Path(os.environ.get('LOCALAPPDATA',''))/'Dilo'/'stimme'
if (installed/'lib').is_dir():
    sys.path.insert(0,str(installed/'lib'))
import numpy as np
import piper_tts as pt
try:
    import imageio_ffmpeg as ff
    encoder=ff.get_ffmpeg_exe()
except ImportError:
    import lameenc
    encoder=None
jobs=json.loads((src/'voice-jobs.json').read_text(encoding='utf-8'))
# Spoken forms of symbols and numbers on signs.
def speakable(text):
    text=re.sub(r'\b2410\b','dos, cuatro, uno, cero',text)
    text=text.replace(' · ','. ').replace('IVA','iva')
    text=text.replace('las tallas S y M','las tallas ese y eme')
    text=text.replace('check-out','chék aut').replace('wifi','uifi')
    text=text.replace('…',',')
    text=text.replace('Sí, aquí.', 'Sí. Aquí.').replace('Siga todo recto.', 'Siga, todo recto.')
    text=text.replace('efectivo o con', 'efectivo, o con')
    text=text.replace('Muy bien, ¿y tú?', 'Muy bien. ¿Y tú?')
    text=text.strip()
    if text[-1] not in '?.!':text+='.'
    return text

def voice_for(job):
    if job['role']=='b':return 'b'
    if job['text'].endswith('¿Y tú?'):return 'short'
    if job['text']=='¿Cuánto es?':return 'a'
    if job['text'] in ['Me llamo Norman. ¿Y tú?', 'Uno. Un café. Una mesa.', 'Sí, a nombre de Norman.', 'Cuatro, por favor.', 'La llave del hotel. La llave de la habitación.', 'Muy bien, ¿y tú?', 'Hola, soy Leo. Estoy muy bien. ¿Y tú?', '¿El desayuno está incluido?', '¿Me la puedo probar?']:return 'short'
    if len(job['text'])<=12 or job['text'].islower():return 'short'
    return 'a'

for role,model,speaker,pace in [('a','davefx',None,1.12),('b','sharvard',1,1.22),('short','sharvard',0,1.27)]:
    batch=[t for t in jobs if voice_for(t)==role and (not (out/(t['name']+'.mp3')).exists() or t['name'] in sys.argv or ('--'+role) in sys.argv)]
    if not batch:continue
    print('Preparing',len(batch),'clips',role,flush=True)
    source=src/(model+'.onnx')
    if model=='sharvard' and not source.exists():
        source=installed/'es.onnx'
    voice=pt.PiperVoice.load(source)
    for i,job in enumerate(batch):
        fn=out/(job['name']+'.mp3')
        cfg=pt.SynthesisConfig(speaker_id=speaker,length_scale=pace,noise_scale=.43,noise_w_scale=.27)
        signal=[np.zeros(1250)]
        txt=speakable(job['text'])
        for chunk in voice.synthesize(txt,syn_config=cfg):
            x=chunk.audio_float_array
            if len(x)<1000 or not np.isfinite(x).all() or np.max(np.abs(x))<0.01:
                raise ValueError(f'No speech in {job}')
            # Keep short natural pauses, with comfortable headroom for playback.
            signal += [x*.84,np.zeros(4350)]
        if len(signal)<3: raise ValueError(job)
        data=np.int16(np.clip(np.concatenate(signal),-1,1)*32766)
        if encoder:
            mp3=sp.run([encoder,'-loglevel','error','-f','s16le','-ar','22050','-ac','1','-i','pipe:0',
                '-map_metadata','-1','-b:a','64k','-f','mp3','pipe:1'],input=data.tobytes(),stdout=sp.PIPE,check=True).stdout
        else:
            enc=lameenc.Encoder()
            enc.set_in_sample_rate(22050)
            enc.set_channels(1)
            enc.set_bit_rate(64)
            enc.set_quality(2)
            mp3=enc.encode(data.tobytes())+enc.flush()
        if len(mp3)<1900:raise ValueError(job)
        fn.write_bytes(mp3)
        if i%35==0:print(f'{role}: {i+1}/{len(batch)}',flush=True)
print('Pack ready',len(jobs),flush=True)
