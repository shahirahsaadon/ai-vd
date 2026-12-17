# Synthesises the SFX bed from src/timeline.json (whoosh / hit / pop / tick / swish / riser / click / chime)
import json, numpy as np, wave, sys
SR=44100; T=json.load(open('src/timeline.json')); DUR=T['voSeconds']+0.6
N=int(SR*DUR); L=np.zeros(N); R=np.zeros(N); rng=np.random.default_rng(3)
def lp(x,c):
    a=np.exp(-2*np.pi*c/SR); y=np.empty_like(x); p=0.0
    for i,v in enumerate(x): p=(1-a)*v+a*p; y[i]=p
    return y
def bp_sweep(n,f0,f1,q=0.9):
    t=np.linspace(0,1,n); x=rng.standard_normal(n); out=np.zeros(n)
    # time-varying lowpass minus slower lowpass ~ bandpass sweep (block-wise)
    blk=512
    for i in range(0,n,blk):
        c=f0*(f1/f0)**t[min(i,n-1)]
        seg=x[i:i+blk]; out[i:i+blk]=lp(seg,c*1.3)-lp(seg,c*0.45)
    return out
def whoosh(d=0.55):
    n=int(d*SR); t=np.arange(n)/SR; e=np.sin(np.pi*np.minimum(1,t/d))**2
    return bp_sweep(n,500,6000)*e*2.2
def swish(d=0.35):
    n=int(d*SR); t=np.arange(n)/SR; e=np.sin(np.pi*np.minimum(1,t/d))**1.5
    return bp_sweep(n,2500,9000)*e*2.0
def hit(d=0.9):
    n=int(d*SR); t=np.arange(n)/SR
    f=38+90*np.exp(-t*22); ph=2*np.pi*np.cumsum(f)/SR
    boom=np.sin(ph)*np.exp(-t*4.5)
    nz=lp(rng.standard_normal(n),3500)*np.exp(-t*14)*0.7
    return (boom*1.1+nz)
def pop(d=0.18):
    n=int(d*SR); t=np.arange(n)/SR; f=900*np.exp(-t*18)+250
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*22)*0.9
def tick(d=0.06):
    n=int(d*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*2400*t)+0.5*rng.standard_normal(n))*np.exp(-t*90)*0.5
def click(d=0.12):
    n=int(d*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*1200*t)*np.exp(-t*60)+0.6*rng.standard_normal(n)*np.exp(-t*160))*0.8
def chime(d=1.1):
    n=int(d*SR); t=np.arange(n)/SR
    x=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,a,k in [(1568,1,4),(2093,0.7,5),(2637,0.5,6),(3136,0.3,7)])
    return x*np.minimum(1,t/0.004)*0.5
def riser(d=1.5):
    n=int(d*SR); t=np.linspace(0,1,n)
    x=bp_sweep(n,300,9000)*(t**2.2)*2.4
    tone=np.sin(2*np.pi*np.cumsum(180*(2**(t*3)))/SR)*(t**2)*0.25
    return x+tone
fn=dict(whoosh=whoosh,swish=swish,hit=hit,pop=pop,tick=tick,click=click,chime=chime,riser=riser)
gain=dict(whoosh=0.55,swish=0.4,hit=0.9,pop=0.6,tick=0.45,click=0.7,chime=0.5,riser=0.45)
for name,t0 in T['sfx']:
    s=fn[name]()*gain[name]; i=int(t0*SR)
    if name=='riser': pass
    s=s[:N-i]; pan=0.5+0.15*np.sin(t0*7)
    L[i:i+len(s)]+=s*(1-pan)*1.4; R[i:i+len(s)]+=s*pan*1.4
m=max(np.abs(L).max(),np.abs(R).max()); L=np.tanh(L/m*1.4)*0.85; R=np.tanh(R/m*1.4)*0.85
pcm=(np.stack([L,R],1)*32767).astype('<i2')
with wave.open('sfx.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
