import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export const FPS = 30;
export const TOTAL = Math.round(40.28 * FPS); // matches the voiceover length
const RED = '#A50034';

type Scene = {clip: string; from: number; dur: number; startAt?: number; rate?: number; zoom?: [number, number]; tag: string; title: string; bullets: string[]};

// seconds; scenes tile the full voiceover
const scenes: Scene[] = [
  {clip: 'tower', from: 0, dur: 5.2, zoom: [1, 1.12], tag: 'LG SUBSCRIBE · MALAYSIA', title: 'Objet WashTower™', bullets: ['25kg Washer + 20kg Dryer', 'One stacked body · WT2520NHEGR']},
  {clip: 'drawer', from: 5.2, dur: 6.4, zoom: [1.05, 1], tag: 'EASY TO USE', title: 'All-in-one Centre Control', bullets: ['One panel for washer & dryer', 'Smart Pairing™: wash, then just press Start']},
  {clip: 'washer', from: 11.6, dur: 6.2, rate: 0.9, zoom: [1, 1.1], tag: 'THE WASHER · 25KG', title: 'AI Direct Drive™', bullets: ['TurboWash™ 360 deep clean in minutes', 'AI DD™ picks the gentlest motion for your fabric']},
  {clip: 'dryer', from: 17.8, dur: 6.5, zoom: [1.08, 1], tag: 'THE DRYER · 20KG', title: 'Dual Inverter Heat Pump™', bullets: ['Energy-saving, gentle drying', 'Auto Cleaning Condenser: no fuss upkeep']},
  {clip: 'tower', from: 24.3, dur: 5.2, startAt: 0, zoom: [1.1, 1], tag: 'HEALTHIER LAUNDRY', title: 'Allergy Care Cycle', bullets: ['Reduces 99.9% live house dust mites', 'BAF approved · washer & dryer']},
  {clip: 'washer', from: 29.5, dur: 4.6, startAt: 1, rate: 0.8, zoom: [1.1, 1], tag: 'SMART LIFE', title: 'Wash + Dry in an Hour', bullets: ['Small loads: sportswear, pajamas', 'Control it all from the LG ThinQ™ app']},
];
const END_FROM = 34.1;

const Card: React.FC<{s: Scene; dur: number}> = ({s, dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = (d: number) => spring({frame: f - d, fps, config: {damping: 16, stiffness: 140}});
  const out = interpolate(f, [dur * fps - 8, dur * fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', padding: '0 60px 190px', opacity: out}}>
      <div style={{transform: `translateY(${(1 - pop(0)) * 80}px)`, opacity: pop(0), background: 'rgba(255,255,255,0.94)', borderRadius: 40, padding: '44px 48px', boxShadow: '0 20px 60px rgba(0,0,0,.35)'}}>
        <div style={{color: RED, fontSize: 30, fontWeight: 800, letterSpacing: 4}}>{s.tag}</div>
        <div style={{color: '#1a1a1a', fontSize: 74, fontWeight: 900, lineHeight: 1.05, margin: '12px 0 22px'}}>{s.title}</div>
        {s.bullets.map((b, i) => (
          <div key={b} style={{display: 'flex', alignItems: 'center', gap: 18, fontSize: 40, color: '#333', fontWeight: 600, marginTop: 10, opacity: pop(8 + i * 7), transform: `translateX(${(1 - pop(8 + i * 7)) * 40}px)`}}>
            <span style={{width: 16, height: 16, borderRadius: 8, background: RED, flex: 'none'}} />
            {b}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Shot: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const n = Math.round(s.dur * FPS);
  const z = interpolate(f, [0, n], s.zoom ?? [1, 1.06]);
  const fade = interpolate(f, [0, 6], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#000', opacity: fade}}>
      <AbsoluteFill style={{transform: `scale(${z})`}}>
        <OffthreadVideo src={staticFile(`${s.clip}.mp4`)} muted playbackRate={s.rate ?? 1} startFrom={Math.round((s.startAt ?? 0) * FPS)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(to top, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 45%)'}} />
      <Card s={s} dur={s.dur} />
    </AbsoluteFill>
  );
};

const End: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = (d: number) => spring({frame: f - d, fps, config: {damping: 14}});
  const chips = ['7 years care', '10-yr motor & heat pump warranty', 'Nature Beige / Nature Green'];
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 30%, #c4003f, ${RED} 55%, #5c0019)`, alignItems: 'center', justifyContent: 'center', color: '#fff', textAlign: 'center', padding: 70}}>
      <div style={{fontSize: 34, letterSpacing: 6, fontWeight: 800, opacity: p(0)}}>LG SUBSCRIBE</div>
      <div style={{fontSize: 92, fontWeight: 900, lineHeight: 1.05, margin: '24px 0', transform: `scale(${0.8 + p(4) * 0.2})`, opacity: p(4)}}>Objet WashTower™<br />25/20kg</div>
      <div style={{fontSize: 150, fontWeight: 900, opacity: p(12), transform: `scale(${0.7 + p(12) * 0.3})`}}>RM 260</div>
      <div style={{fontSize: 50, fontWeight: 700, marginTop: -6, opacity: p(14)}}>per month</div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 50}}>
        {chips.map((c, i) => (
          <div key={c} style={{background: 'rgba(255,255,255,.16)', border: '2px solid rgba(255,255,255,.5)', borderRadius: 60, padding: '16px 36px', fontSize: 38, fontWeight: 700, opacity: p(20 + i * 6), transform: `translateY(${(1 - p(20 + i * 6)) * 30}px)`}}>{c}</div>
        ))}
      </div>
      <div style={{marginTop: 56, background: '#fff', color: RED, fontSize: 48, fontWeight: 900, borderRadius: 70, padding: '24px 64px', opacity: p(40)}}>Subscribe now at lg.com/my</div>
      <div style={{position: 'absolute', bottom: 60, fontSize: 24, opacity: 0.8}}>Source: lg.com/my · Model WT2520NHEGR · Terms apply</div>
    </AbsoluteFill>
  );
};

export const Promo: React.FC = () => (
  <AbsoluteFill style={{background: '#000', fontFamily: 'Helvetica, Arial, sans-serif'}}>
    {scenes.map((s) => (
      <Sequence key={s.title} from={Math.round(s.from * FPS)} durationInFrames={Math.round(s.dur * FPS)}>
        <Shot s={s} />
      </Sequence>
    ))}
    <Sequence from={Math.round(END_FROM * FPS)} durationInFrames={TOTAL - Math.round(END_FROM * FPS)}>
      <End />
    </Sequence>
    <Audio src={staticFile('vo.mp3')} />
  </AbsoluteFill>
);
