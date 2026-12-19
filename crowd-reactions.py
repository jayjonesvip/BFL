# Optional rebuild of the bundled crowd samples. Requires NumPy and SciPy.
import numpy as np, scipy.signal as sig, base64, json
from pathlib import Path
S=16000; R=np.random.default_rng(309);U=R.uniform;pi=np.pi
def norm(a):return a/(np.std(a)+1e-10)
def band(x,f,w):return sig.lfilter(*sig.iirpeak(f,f/w,fs=S),x)
def throat(k,d,h):
 t=np.arange(int(d*S))/S;u=t/d
 curve,F,noise,att,fall={
 'boo':([.83,1.12,1.07,1.02,.87],[(360,94,1),(825,145,.55),(2290,240,.16)],.13,.105,.34),
 'groan':([.97,1.29,1.13,.78,.61],[(640,145,1),(1160,210,.78),(2520,280,.31)],.27,.078,.52),
 'oh':([.8,1.44,1.3,1.07,.78],[(485,120,1),(925,165,.65),(2600,230,.15)],.2,.053,.35),
 'gasp':([.68,1.09,1.34,1.44,1.33],[(850,310,1),(1490,340,1),(2950,690,.6),(4510,880,.45)],1.7,.035,.68)
 }[k]
 pitch=h*np.interp(u,[0,.16,.39,.78,1],curve)*(1+.023*np.sin(2*pi*U(3,7)*t)+.025*np.interp(u,np.linspace(0,1,14),R.normal(size=14)))
 ph=np.cumsum(pitch/S)+U()
 breath=R.normal(size=len(t))
 source=norm(np.exp(8*(np.cos(ph*2*pi)-1)))+noise*breath
 size=U(.84,1.16)
 voice=sum(a*band(source,f*size,w) for f,w,a in F)
 voice=norm(voice)+.24*norm(band(breath,2300,2600))+.12*np.sin(2*pi*ph)
 env=np.minimum(1,t/att)*np.minimum(1,(1-u)/fall)**1.4
 return voice*env*(.8+.2*np.sin(2*pi*U(2,6)*t+U(0,6)))
def render(groups,length,level):
 n=int(length*S);mix=np.zeros((n,2))
 for k,count,start,spread,dur,pitch,vol in groups:
  for i in range(count):
   v=throat(k,dur*U(.68,1.28),pitch*np.exp(R.normal(0,.23)))
   j=int((.5+start+U()**1.55*spread)*S);l=min(len(v),n-j)
   pan=U(.05,1.52)
   mix[j:j+l]+=v[:l,None]*np.array([np.cos(pan),np.sin(pan)])*vol*U(.45,1.3)
 for ch in range(2):
  ir=R.normal(size=S*2)*np.exp(-np.arange(2*S)/S*3.9)
  ir[:700]=0;ir/=np.linalg.norm(ir)
  mix[:,ch]+=sig.fftconvolve(mix[:,ch],ir)[:n]*.67
 mix=sig.sosfilt(sig.butter(2,[115,5800],fs=S,btype='bandpass',output='sos'),mix,axis=0)
 rms=np.max(np.sqrt(np.mean(mix[:n//1600*1600].reshape(-1,1600,2)**2,axis=(1,2))))
 mix*=level/rms
 mix[-S:]*=np.linspace(1,0,S)[:,None]
 # Trim the preview lead-in and leave the stadium bed to the live mixer.
 mono=np.tanh(mix[int(.47*S):].mean(axis=1))
 raw=np.rint(128+127*np.sign(mono)*np.sqrt(abs(mono))).astype('uint8')
 return base64.b64encode(raw).decode('ascii')
groan=('groan',90,0,.34,1.45,203,1)
boo=('boo',52,.72,1.62,1.57,235,1.1)

samples = {
 'awayTD': ([groan,boo],5.8,.165),
 'awayPick': ([('gasp',86,0,.117,.48,257,1),('oh',24,.015,.14,.42,253,1.15)],2.6,.145),
 'awayGain': ([('oh',85,0,.24,.95,226,1)],3,.127),
 'missedFG': ([('groan',124,0,.21,1.86,181,1),('oh',22,.02,.18,1.32,225,.92)],4,.16),
 'awayWinner': ([groan,('boo',155,.43,.9,2.83,236,1.15),('boo',113,1.84,1.97,2.15,211,1.05),('boo',23,3.28,1.13,1.94,268,1.15)],8,.207),
 'wow': ([('oh',102,0,.12,.78,239,1),('gasp',31,0,.07,.42,265,.72)],2.4,.143),
 'gasp': ([('gasp',98,0,.08,.47,250,1),('oh',18,.05,.13,.49,210,.75)],2.1,.124)
}
Path(__file__).with_name('crowd-reactions.json').write_text(json.dumps({k:render(*v) for k,v in samples.items()},indent=2)+'\n')
