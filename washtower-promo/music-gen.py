import numpy as np, wave
SR=44100; BPM=120; B=60/BPM; DUR=44.0
N=int(SR*DUR); L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(7)
def mid(n): return 440*2**((n-69)/12)
def add(sig,t0,pan=0.5,g=1.0):
    i=int(t0*SR)
    if i>=N: return
    s=sig[:N-i]*g
    L[i:i+len(s)]+=s*(1-pan)*1.4; R[i:i+len(s)]+=s*pan*1.4
def env(n,a,d,s=0.0,r=0.0):
    e=np.ones(n); a=int(a*SR); 
    e[:a]=np.linspace(0,1,max(a,1)); 
    dn=np.arange(n-a)/SR; e[a:]=np.exp(-dn/d)
    return e
def kick():
    n=int(.35*SR); t=np.arange(n)/SR
    f=45+110*np.exp(-t*28); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t*9)
def clap():
    n=int(.25*SR); t=np.arange(n)/SR
    x=rng.standard_normal(n)
    x=np.convolve(x,[1,-1])[:n]  # highpass-ish
    return x*(np.exp(-t*28)+0.6*np.exp(-((t-.012)**2)*8e4))*0.5
def hat(o=False):
    n=int((.18 if o else .05)*SR); t=np.arange(n)/SR
    x=np.diff(rng.standard_normal(n+1)); return x*np.exp(-t*(30 if o else 90))*0.28
def saw(f,n,det=0.004,k=3):
    t=np.arange(n)/SR; x=0
    for d in np.linspace(-det,det,k):
        x=x+2*((t*f*(1+d))%1)-1
    return x/k
def lp(x,c):
    a=np.exp(-2*np.pi*c/SR); y=np.zeros_like(x); p=0
    for i,v in enumerate(x): p=(1-a)*v+a*p; y[i]=p
    return y
# progression Am F C G, 2 beats*... one chord per bar (4 beats), 14 bars
chords=[(57,[69,72,76]),(53,[65,69,72]),(48,[67,72,76]),(55,[67,71,74])]
bars=int(DUR/(4*B))+1
def sect(bar):  # bars defined above  # intensity
    if bar<2: return 0
    if bar<4: return 1
    if bar<bars-4: return 2
    return 1
for bar in range(bars):
    t0=bar*4*B; root,ch=chords[bar%4]; sec=sect(bar)
    # pad
    n=int(4*B*SR); pad=sum(saw(mid(c),n,0.006,3) for c in ch)
    pad=lp(pad,1800 if sec>0 else 900)*np.minimum(1,np.arange(n)/SR/0.3)*np.minimum(1,(n-np.arange(n))/SR/0.3)
    add(pad,t0,0.5,0.10)
    for beat in range(4):
        tb=t0+beat*B
        if sec>=1:
            add(kick(),tb,0.5,0.9) if sec>=2 or True else None
        if sec>=2 and beat in (1,3): add(clap(),tb,0.55,0.8)
        if sec>=1:
            add(hat(True),tb+B/2,0.65,0.7)
        if sec>=2:
            add(hat(),tb,0.35,0.5); add(hat(),tb+B/2+B/4,0.6,0.4)
    # bass (8ths) sec>=1
    if sec>=1:
        for e in range(8):
            tb=t0+e*B/2; n=int(.22*SR); t=np.arange(n)/SR
            f=mid(root-12+ (12 if e%4==3 else 0))
            x=np.sin(2*np.pi*f*t)+0.3*np.sin(4*np.pi*f*t)
            add(x*np.exp(-t*7)*np.minimum(1,t/0.004),tb,0.5,0.45)
    # arp 16ths sec>=2 (and soft sec1)
    if sec>=1:
        pat=[0,1,2,1,0,1,2,1,0,1,2,1,2,1,0,1] if sec>=2 else [0,None,2,None,1,None,2,None]*2
        step=B/4 if sec>=2 else B/2
        for k,p in enumerate(pat):
            if p is None: continue
            n=int(.28*SR); t=np.arange(n)/SR
            f=mid(ch[p]+12)
            x=(np.sin(2*np.pi*f*t)+0.4*np.sin(4*np.pi*f*t)+0.2*np.sin(6*np.pi*f*t))
            add(x*np.exp(-t*11)*np.minimum(1,t/0.003),t0+k*step,0.3+0.4*((k%4)/3),0.16 if sec>=2 else 0.12)
    # riser into big section / end
    if bar in (3,bars-5):
        n=int(B*4*SR); t=np.arange(n)/SR
        x=rng.standard_normal(n); x=lp(x,6000)*(t/t[-1])**2
        add(x,t0,0.5,0.12)
# outro: final hit at end bar
# master: fade in/out, soft limit
fin=int(0.6*SR); fout=int(2.2*SR)
for ch_ in (L,R):
    ch_[:fin]*=np.linspace(0,1,fin); ch_[-fout:]*=np.linspace(1,0,fout)
m=max(np.abs(L).max(),np.abs(R).max()); L=np.tanh(L/m*1.6)*0.8; R=np.tanh(R/m*1.6)*0.8
pcm=(np.stack([L,R],1)*32767).astype('<i2')
with wave.open('music.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
