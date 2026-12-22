import glob,wave,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('medium',device='cpu',compute_type='int8')
def lire(f):
    w=wave.open(f);a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768;r=w.getframerate();n=int(len(a)*16000/r);return np.interp(np.arange(n)*r/16000,np.arange(len(a)),a).astype(np.float32)
for d in sorted(glob.glob('out/*/')):
    for f in sorted(glob.glob(d+'*.wav')):
        s,_=m.transcribe(lire(f),language='fr',beam_size=3); print('ECOUTE',f[4:-4],'|',''.join(x.text for x in s).strip(),flush=True)
