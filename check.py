import glob,wave,re,unicodedata,collections,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=4)
ref=open('texte.txt').read().strip().split('\n')
def lire(f):
    w=wave.open(f);a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768;return a,w.getframerate()
num={'72':'septantedeux','95':'nonantecinq','16':'seize','32':'trentedeux','2':'deux','4':'quatre','5':'cinq','9':'neuf'}
def cle(s):
    s=s.lower().replace('ixe','x').replace('plusse','plus').replace('+',' plus ').replace('=',' egale ').replace('²',' carre').replace('√','racine carree de ').replace('δ','delta')
    s=unicodedata.normalize('NFD',s);s=''.join(c for c in s if not unicodedata.combining(c))
    s=re.sub(r'(\d+)(?=[a-z])',r'\1 ',s);s=re.sub('soixante[ -]douze','septantedeux',s);s=re.sub('quatre[ -]vingt[ -]quinze','nonantecinq',s);s=re.sub('septante[ -]deux','septantedeux',s);s=re.sub('nonante[ -]cinq','nonantecinq',s);s=re.sub('trente[ -]deux','trentedeux',s)
    s=' '.join(num.get(w,w) for w in re.findall(r'[a-z]+|\d+',s));return s.replace(' ','')
def dist(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]
T=collections.defaultdict(lambda:[0,0,0,0,0])
for d in sorted(glob.glob('out/*/')):
    n=d[4:-1];k='_'.join(n.split('_')[:2])
    for i,r in enumerate(ref):
        a,sr=lire(f'{d}{i}.wav');N=int(len(a)*16000/sr);x=np.interp(np.arange(N)*sr/16000,np.arange(len(a)),a).astype(np.float32)
        s,_=m.transcribe(x,language='fr',beam_size=3,condition_on_previous_text=False);h=''.join(q.text for q in s).strip()
        e=dist(cle(h),cle(r))/max(1,len(cle(r)));j=np.abs(np.diff(a,2));w=np.convolve(np.abs(a),np.ones(480)/480,'same')[1:-1]+.01;clic=int((j/w>4).sum())
        t=T[k];t[0]+=e;t[1]+=e>.12;t[2]+=clic;t[3]+=float((np.abs(a)>.985).sum());t[4]+=1
        if e>.12: print('FAUTE',n,i,round(e,2),'|',h,flush=True)
for k,t in sorted(T.items()): print('BILAN',k,'erreur %.1f%%'%(100*t[0]/t[4]),'phrases ratees',t[1],'/',t[4],'clics',t[2],'sature',int(t[3]),flush=True)
