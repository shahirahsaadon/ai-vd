import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Audio, Easing, OffthreadVideo, interpolate, random, spring, staticFile,
  useCurrentFrame, useVideoConfig, delayRender, continueRender,
} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import T from './timeline.json';

// ===== DNA lifted from the reference reel (mechanism, not content) =====
// crimson cinematic bg · heavy condensed type · white outline hook + yellow hand-drawn ellipse on the curiosity word
// "N reasons" list delivered through a music-player UI card (disc + tiles + waveform) · comment/DM-style CTA w/ UI + toast
const RED = '#B0003A', DEEP = '#2A0010', YEL = '#FFD21F', WHITE = '#fff';
const DISPLAY = "'Anton', 'Inter Display', sans-serif";
const BODY = "'Inter', sans-serif";
const FPS = T.fps, TRANS = 10;
const B = T.bounds;
const END_FRAMES = Math.ceil((T.voSeconds + 0.5) * FPS) - Math.round(B[5] * FPS);
const sf = (i: number) => Math.round((B[i + 1] - B[i]) * FPS) + TRANS;
export const REEL_FRAMES = Math.ceil((T.voSeconds + 0.5) * FPS) + 5;

type Item = {n: string; label: string; title: string; sub: string};
const ITEMS: Item[] = [
  {n: '01', label: 'SEBAB #1', title: 'No.1 di ASEAN', sub: 'Home laundry appliances brand'},
  {n: '02', label: 'NOW WASHING', title: 'TurboWash™ 360', sub: '25kg · AI Direct Drive'},
  {n: '03', label: 'NOW DRYING', title: 'Heat Pump™ Dryer', sub: '20kg · Dual Inverter'},
  {n: '04', label: 'SMART PAIRING™', title: 'Basuh → Kering Auto', sub: 'Tekan Start je'},
];
const SCENES = [
  {clip: 'hero.mp4', rate: 0.92, zoom: [1.02, 1.12]},
  {clip: 'no1.mp4', rate: 0.84, zoom: [1.0, 1.1]},
  {clip: 'washer.mp4', rate: 0.61, zoom: [1.0, 1.12]},
  {clip: 'dryer.mp4', rate: 0.78, zoom: [1.12, 1.0]},
  {clip: 'drawer.mp4', rate: 0.56, zoom: [1.0, 1.1]},
] as const;

// ---------- helpers ----------
const useSp = (delay: number, damping = 11, stiffness = 140) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  return spring({frame: f - delay, fps, config: {damping, stiffness, mass: 0.6}});
};
const s2f = (s: number) => Math.round(s * FPS);

const Sparkles: React.FC<{seed: string; count?: number}> = ({seed, count = 16}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {Array.from({length: count}).map((_, i) => {
        const x = random(seed + 'x' + i) * 1080, y0 = random(seed + 'y' + i) * 1920;
        const tw = 0.5 + 0.5 * Math.sin(f / (6 + random(seed + 't' + i) * 10) + i);
        const y = y0 - ((f * (0.3 + random(seed + 'v' + i) * 0.6)) % 80);
        const k = i % 3;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, color: k === 2 ? YEL : '#fff', opacity: 0.25 + tw * 0.6,
            fontSize: 16 + random(seed + 's' + i) * 22, fontFamily: BODY, fontWeight: 300}}>
            {k === 0 ? '+' : k === 1 ? '✦' : '·'}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Grade: React.FC<{strength?: number}> = ({strength = 1}) => (
  <>
    <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(40,0,14,${0.55 * strength}) 0%, rgba(30,0,10,${0.25 * strength}) 45%, rgba(120,0,40,${0.55 * strength}) 100%)`, mixBlendMode: 'multiply'}} />
    <AbsoluteFill style={{background: 'radial-gradient(120% 70% at 50% 105%, rgba(220,20,80,0.45) 0%, rgba(0,0,0,0) 60%), radial-gradient(90% 90% at 50% 40%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)'}} />
  </>
);

const Flash: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: '#fff', opacity: interpolate(f, [0, 7], [0.55, 0], {extrapolateRight: 'clamp'})}} />;
};

const Ellipse: React.FC<{delay: number; w: number; h: number; rot?: number}> = ({delay, w, h, rot = -4}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [delay, delay + 14], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const per = Math.PI * (3 * (w / 2 + h / 2) - Math.sqrt((3 * w / 2 + h / 2) * (w / 2 + 3 * h / 2)));
  return (
    <svg width={w + 40} height={h + 40} style={{position: 'absolute', left: -20, top: -20, overflow: 'visible', transform: `rotate(${rot}deg)`}}>
      <ellipse cx={(w + 40) / 2} cy={(h + 40) / 2} rx={w / 2} ry={h / 2} fill="none" stroke={YEL} strokeWidth={9} strokeLinecap="round"
        strokeDasharray={per} strokeDashoffset={per * (1 - p)} />
    </svg>
  );
};

const Brackets: React.FC<{delay: number; w: number; h: number}> = ({delay, w, h}) => {
  const p = useSp(delay, 14);
  const c = {position: 'absolute' as const, width: 46, height: 46, borderColor: '#fff', opacity: p};
  return (
    <div style={{position: 'relative', width: w, height: h}}>
      <div style={{...c, left: -26 * (2 - p), top: -10, borderLeft: '6px solid', borderTop: '6px solid'}} />
      <div style={{...c, right: -26 * (2 - p), bottom: -10, borderRight: '6px solid', borderBottom: '6px solid'}} />
    </div>
  );
};

// ---------- scene 0: hook ----------
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const a = useSp(s2f(0.13), 9, 170);
  const glitch = f < s2f(0.13) + 10 ? (Math.sin(f * 9) * 14) : 0;
  const line = useSp(s2f(1.8), 14);
  const q = useSp(s2f(2.3), 8, 190);
  const chip1 = useSp(s2f(3.6)), chip2 = useSp(s2f(3.85));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 150, left: 0, right: 0, textAlign: 'center'}}>
        <div style={{display: 'inline-block', position: 'relative', transform: `scale(${interpolate(a, [0, 1], [1.5, 1])}) translateX(${glitch}px)`, opacity: Math.min(1, a * 2)}}>
          <div style={{fontFamily: DISPLAY, fontSize: 250, lineHeight: 1, color: 'transparent', WebkitTextStroke: '5px #fff', letterSpacing: 4, textShadow: `${glitch}px 0 0 rgba(255,40,90,0.7)`}}>
            LAUNDRY!
          </div>
          <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}><Brackets delay={s2f(0.2)} w={820} h={250} /></div>
        </div>
      </div>
      <div style={{position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', opacity: line, transform: `translateY(${interpolate(line, [0, 1], [30, 0])}px)`}}>
        <div style={{fontFamily: BODY, fontWeight: 500, fontSize: 42, color: '#fff', letterSpacing: 1}}>— Nak basuh & kering dalam —</div>
      </div>
      <div style={{position: 'absolute', top: 540, left: 0, right: 0, textAlign: 'center'}}>
        <div style={{display: 'inline-block', position: 'relative', transform: `scale(${interpolate(q, [0, 1], [0.4, 1])}) rotate(-3deg)`, opacity: q}}>
          <div style={{fontFamily: DISPLAY, fontSize: 190, color: YEL, lineHeight: 1.05, padding: '0 20px'}}>SATU TOWER?</div>
          <div style={{position: 'absolute', left: 0, top: 10}}><Ellipse delay={s2f(2.9)} w={800} h={230} /></div>
        </div>
      </div>
      <div style={{position: 'absolute', bottom: 160, left: 60, right: 60, display: 'flex', gap: 16, justifyContent: 'center'}}>
        {[['25kg WASHER', chip1], ['20kg DRYER', chip2]].map(([t, p]) => (
          <div key={t as string} style={{fontFamily: DISPLAY, fontSize: 52, letterSpacing: 2, color: '#fff', background: 'rgba(20,0,8,0.7)', border: `3px solid ${YEL}`, padding: '10px 30px', borderRadius: 14,
            opacity: p as number, transform: `translateY(${interpolate(p as number, [0, 1], [50, 0])}px) scale(${interpolate(p as number, [0, 1], [0.8, 1])})`}}>{t as string}</div>
        ))}
      </div>
      <div style={{position: 'absolute', bottom: 80, width: '100%', textAlign: 'center', fontFamily: BODY, fontSize: 26, letterSpacing: 8, color: 'rgba(255,255,255,0.75)', fontWeight: 600}}>LG OBJET WASHTOWER™ · WT2520NHEGR</div>
    </AbsoluteFill>
  );
};

// ---------- list scenes: player card ----------
const Icon: React.FC<{d: string; size?: number}> = ({d, size = 36}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

const PlayerCard: React.FC<{idx: number}> = ({idx}) => {
  const f = useCurrentFrame(); const {durationInFrames} = useVideoConfig();
  const item = ITEMS[idx];
  const inP = useSp(s2f(0.55), 13, 120);
  const progress = interpolate(f, [s2f(0.55), durationInFrames - TRANS], [0.04, 0.96], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const spin = f * 3.2;
  const bars = 52;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 120, transform: `translateY(${interpolate(inP, [0, 1], [500, 0])}px)`, opacity: inP}}>
      {/* tiles + disc */}
      <div style={{position: 'relative', height: 360, display: 'flex', justifyContent: 'center', alignItems: 'flex-end'}}>
        {[-1, 1].map((d) => {
          const j = (idx + d + 4) % 4;
          return (
            <div key={d} style={{position: 'absolute', bottom: 40, [d < 0 ? 'left' : 'right']: 30, width: 180, height: 250, borderRadius: 22,
              background: `linear-gradient(160deg, #6b0a2a, #1c0008)`, border: '2px solid rgba(255,255,255,0.25)', opacity: 0.8,
              transform: `perspective(700px) rotateY(${d * -32}deg) translateY(${Math.sin(f / 18 + d) * 8}px)`, display: 'grid', placeItems: 'center'}}>
              <div style={{fontFamily: DISPLAY, fontSize: 90, color: 'rgba(255,255,255,0.35)'}}>{ITEMS[j].n}</div>
            </div>
          );
        })}
        {/* vinyl → drum disc */}
        <div style={{position: 'absolute', bottom: 20, left: 560, width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, #FFD21F 0 16%, #111 17% 100%)', border: '3px solid #2b2b2b',
          transform: `rotate(${spin}deg)`, boxShadow: '0 0 60px rgba(255,40,90,0.45)'}}>
          {[30, 40, 50].map((r) => <div key={r} style={{position: 'absolute', inset: `${50 - r}%`, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.12)'}} />)}
          <div style={{position: 'absolute', left: '50%', top: '8%', width: 8, height: '14%', background: 'rgba(255,255,255,0.25)', transform: 'translateX(-50%)'}} />
        </div>
        {/* main tile */}
        <div style={{position: 'relative', width: 300, height: 300, borderRadius: 26, marginRight: 150, transform: `rotate(${Math.sin(f / 24) * 2}deg)`,
          background: `linear-gradient(150deg, ${YEL} 0%, #ff7a18 55%, ${RED} 100%)`, boxShadow: '0 25px 70px rgba(0,0,0,0.6)', display: 'grid', placeItems: 'center', border: '3px solid rgba(255,255,255,0.7)'}}>
          <div style={{fontFamily: DISPLAY, fontSize: 210, color: '#2A0010', lineHeight: 1}}>{item.n}</div>
          <div style={{position: 'absolute', bottom: 14, left: 0, right: 0, textAlign: 'center', fontFamily: BODY, fontWeight: 800, fontSize: 22, color: '#2A0010', letterSpacing: 4}}>LG WASHTOWER™</div>
        </div>
      </div>
      {/* card */}
      <div style={{margin: '0 50px', padding: '28px 36px 30px', borderRadius: 34, background: 'rgba(22,8,14,0.86)', border: '2px solid rgba(255,255,255,0.22)', boxShadow: '0 30px 80px rgba(0,0,0,0.55)'}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, fontFamily: BODY, fontWeight: 700, fontSize: 24, letterSpacing: 6, color: YEL}}>
          <div style={{width: 14, height: 14, borderRadius: 7, background: YEL, opacity: 0.5 + 0.5 * Math.sin(f / 4)}} />{item.label}
        </div>
        <div style={{textAlign: 'center', fontFamily: DISPLAY, fontSize: 92, color: '#fff', lineHeight: 1.1, marginTop: 6, letterSpacing: 1}}>{item.title.toUpperCase()}</div>
        <div style={{textAlign: 'center', fontFamily: BODY, fontWeight: 500, fontSize: 32, color: 'rgba(255,255,255,0.8)', marginTop: 2}}>{item.sub}</div>
        <div style={{display: 'flex', alignItems: 'center', gap: 4, height: 70, marginTop: 18}}>
          {Array.from({length: bars}).map((_, i) => {
            const h = 14 + 52 * Math.abs(Math.sin(i * 0.9 + f / 4 + random('w' + i) * 6)) * (0.4 + random('h' + i) * 0.6);
            return <div key={i} style={{flex: 1, height: h, borderRadius: 3, background: i / bars < progress ? YEL : 'rgba(255,255,255,0.25)'}} />;
          })}
        </div>
        <div style={{display: 'flex', justifyContent: 'space-around', alignItems: 'center', marginTop: 16}}>
          <Icon d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /><Icon d="M19 20 9 12l10-8v16zM5 19V5" />
          <div style={{width: 86, height: 86, borderRadius: 43, background: YEL, display: 'grid', placeItems: 'center'}}>
            <svg width={40} height={40} viewBox="0 0 24 24" fill="#2A0010"><rect x={6} y={5} width={4} height={14} rx={1} /><rect x={14} y={5} width={4} height={14} rx={1} /></svg>
          </div>
          <Icon d="M5 4l10 8-10 8V4zM19 5v14" /><Icon d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" />
        </div>
      </div>
    </div>
  );
};

const ListHeader: React.FC<{idx: number}> = ({idx}) => {
  const p = useSp(s2f(0.2), 10, 170);
  const big = idx === 0;
  return (
    <div style={{position: 'absolute', top: big ? 130 : 90, left: 0, right: 0, textAlign: 'center', opacity: Math.min(1, p * 2), transform: `scale(${interpolate(p, [0, 1], [1.4, 1])})`}}>
      <div style={{fontFamily: BODY, fontWeight: 700, fontSize: big ? 44 : 30, letterSpacing: 10, color: '#fff'}}>TRY THESE</div>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 20, marginTop: big ? 0 : -6}}>
        <div style={{fontFamily: DISPLAY, fontSize: big ? 230 : 120, color: '#fff', lineHeight: 1.05, letterSpacing: 2}}>4 SEBAB</div>
        <div style={{fontFamily: DISPLAY, fontSize: big ? 90 : 56, background: YEL, color: '#2A0010', borderRadius: 18, padding: '4px 22px', transform: 'rotate(6deg)'}}>{idx + 1}/4</div>
      </div>
      {big && <div style={{fontFamily: DISPLAY, fontSize: 78, color: YEL, letterSpacing: 2, marginTop: -6}}>KENAPA WASHTOWER?</div>}
    </div>
  );
};

// ---------- scene wrapper ----------
const ClipScene: React.FC<{i: number}> = ({i}) => {
  const f = useCurrentFrame(); const {durationInFrames} = useVideoConfig();
  const s = SCENES[i];
  const scale = interpolate(f, [0, durationInFrames], [s.zoom[0], s.zoom[1]], {easing: Easing.inOut(Easing.quad)});
  return (
    <AbsoluteFill style={{background: '#000', fontFamily: BODY}}>
      <AbsoluteFill style={{transform: `scale(${scale})`}}>
        <OffthreadVideo src={staticFile(`clips/${s.clip}`)} muted playbackRate={s.rate} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      <Grade strength={i === 0 ? 0.9 : 1} />
      <Sparkles seed={'s' + i} />
      {i === 0 ? <Hook /> : (<><ListHeader idx={i - 1} /><PlayerCard idx={i - 1} /></>)}
      <Flash />
      <div style={{position: 'absolute', left: 0, top: 0, height: 8, width: `${((i + 1) / 6) * 100}%`, background: YEL}} />
    </AbsoluteFill>
  );
};

// ---------- CTA ----------
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const l1 = useSp(s2f(0.1), 14), big = useSp(s2f(0.5), 8, 190), price = useSp(s2f(1.3), 8, 190);
  const chips = useSp(s2f(2.6)), btn = useSp(s2f(2.9), 12);
  const click = interpolate(f, [s2f(3.4), s2f(3.5), s2f(3.65)], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const done = f > s2f(3.6);
  const toast = useSp(s2f(3.65), 13);
  const check = interpolate(f, [s2f(3.65), s2f(3.65) + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{fontFamily: BODY, background: `radial-gradient(110% 70% at 50% 100%, #E0185A 0%, ${RED} 35%, ${DEEP} 100%)`}}>
      <Sparkles seed="cta" count={22} />
      <div style={{position: 'absolute', top: 150, left: 0, right: 0, textAlign: 'center', opacity: l1, transform: `translateY(${interpolate(l1, [0, 1], [30, 0])}px)`}}>
        <div style={{fontSize: 44, fontWeight: 500, color: '#fff', letterSpacing: 2}}>— Nak yang macam ni? —</div>
      </div>
      <div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', transform: `scale(${interpolate(big, [0, 1], [1.8, 1])})`, opacity: Math.min(1, big * 2)}}>
        <div style={{fontFamily: DISPLAY, fontSize: 250, color: '#fff', lineHeight: 0.95, letterSpacing: 2}}>SUBSCRIBE</div>
        <div style={{fontFamily: DISPLAY, fontSize: 130, color: YEL, lineHeight: 1, letterSpacing: 2}}>LG WASHTOWER™</div>
      </div>
      <div style={{position: 'absolute', top: 760, left: 0, right: 0, textAlign: 'center'}}>
        <div style={{display: 'inline-block', position: 'relative', transform: `scale(${interpolate(price, [0, 1], [0.3, 1])}) rotate(-3deg)`, opacity: price}}>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 16, padding: '0 40px'}}>
            <div style={{fontFamily: DISPLAY, fontSize: 290, color: '#fff', lineHeight: 1.05}}>RM260</div>
            <div style={{fontFamily: DISPLAY, fontSize: 76, color: YEL}}>/BULAN</div>
          </div>
          <div style={{position: 'absolute', left: 0, top: 30}}><Ellipse delay={s2f(1.9)} w={900} h={300} rot={-2} /></div>
        </div>
      </div>
      <div style={{position: 'absolute', top: 1180, left: 40, right: 40, display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', opacity: chips, transform: `translateY(${interpolate(chips, [0, 1], [40, 0])}px)`}}>
        {['7 TAHUN CARE', '10-THN WARANTI MOTOR', 'BEIGE / GREEN'].map((t) => (
          <div key={t} style={{fontFamily: DISPLAY, fontSize: 48, letterSpacing: 2, color: '#fff', border: `3px solid ${YEL}`, borderRadius: 14, padding: '8px 24px', background: 'rgba(20,0,8,0.5)'}}>{t}</div>
        ))}
      </div>
      {/* UI row + toast */}
      <div style={{position: 'absolute', left: 60, right: 60, bottom: 250, opacity: btn, transform: `translateY(${interpolate(btn, [0, 1], [60, 0])}px)`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, justifyContent: 'center'}}>
          <div style={{width: 96, height: 96, borderRadius: 48, background: '#fff', color: RED, display: 'grid', placeItems: 'center', fontFamily: DISPLAY, fontSize: 40}}>LG</div>
          <div style={{position: 'relative', fontFamily: BODY, fontWeight: 800, fontSize: 52, padding: '22px 60px', borderRadius: 18, background: done ? '#fff' : YEL, color: '#2A0010', transform: `scale(${1 - click * 0.08})`}}>
            {done ? 'Subscribed ✓' : 'Subscribe Now'}
            {click > 0 && <div style={{position: 'absolute', left: '60%', top: '55%', width: 120 * click, height: 120 * click, marginLeft: -60 * click, marginTop: -60 * click, borderRadius: '50%', border: '4px solid #fff', opacity: 1 - click * 0.6}} />}
          </div>
          {[ 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z', 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z' ].map((d) => (
            <div key={d} style={{width: 96, height: 96, borderRadius: 48, background: 'rgba(255,255,255,0.14)', border: '2px solid rgba(255,255,255,0.4)', display: 'grid', placeItems: 'center'}}><Icon d={d} size={44} /></div>
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', left: 90, right: 90, bottom: 100, transform: `translateY(${interpolate(toast, [0, 1], [140, 0])}px)`, opacity: toast}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, background: 'rgba(20,8,12,0.9)', border: '2px solid rgba(255,255,255,0.25)', borderRadius: 24, padding: '22px 30px'}}>
          <div style={{width: 62, height: 62, borderRadius: 31, background: YEL, display: 'grid', placeItems: 'center', flex: 'none'}}>
            <svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke="#2A0010" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={30} strokeDashoffset={30 * (1 - check)}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </div>
          <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 34, color: '#fff'}}>lg.com/my/lg-subscribe</div>
        </div>
      </div>
      <Flash />
      <div style={{position: 'absolute', left: 0, top: 0, height: 8, width: '100%', background: YEL}} />
    </AbsoluteFill>
  );
};

export const ReelStyle: React.FC = () => {
  const [h] = useState(() => delayRender('font'));
  useEffect(() => {
    const ff = new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`);
    ff.load().then(() => { document.fonts.add(ff); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame();
  const vMusic = interpolate(frame, [0, 20, REEL_FRAMES - 45, REEL_FRAMES], [0, 0.22, 0.22, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const timing = linearTiming({durationInFrames: TRANS});
  const pres = [slide({direction: 'from-right'}), slide({direction: 'from-right'}), slide({direction: 'from-bottom'}), slide({direction: 'from-right'}), fade()];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('audio/music.mp3')} volume={vMusic} />
      <Audio src={staticFile('audio/sfx.mp3')} volume={0.9} />
      <Audio src={staticFile('audio/vo.mp3')} volume={1} />
      <TransitionSeries>
        {SCENES.map((_, i) => (
          <React.Fragment key={i}>
            <TransitionSeries.Sequence durationInFrames={sf(i)}><ClipScene i={i} /></TransitionSeries.Sequence>
            <TransitionSeries.Transition presentation={pres[i]} timing={timing} />
          </React.Fragment>
        ))}
        <TransitionSeries.Sequence durationInFrames={END_FRAMES}><Cta /></TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
