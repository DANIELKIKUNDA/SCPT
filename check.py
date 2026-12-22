import glob
from faster_whisper import WhisperModel
m=WhisperModel('medium',device='cpu',compute_type='int8')
for d in sorted(glob.glob('out/*/')):
    for f in sorted(glob.glob(d+'*.wav')):
        s,_=m.transcribe(f,language='fr',beam_size=3); print('ECOUTE',f[4:-4],'|',''.join(x.text for x in s).strip(),flush=True)
