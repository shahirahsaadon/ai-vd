import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Audio,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';

// ---- brand + product data (source: lg.com/my WT2520NHEGR subscribe page) ----
const RED = '#A50034';
const INK = '#0B0B0F';
const CREAM = '#F6F1E9';
const FONT = "'Inter', 'Inter Display', system-ui, sans-serif";

const TRANS = 12; // frames of overlap between scenes
const FPS = 30;
// Scene start times (s) taken from the pauses between sentences in the voiceover.
// Edit these to re-time the cut; everything else follows.
const VO_SECONDS = 43.23;
const BOUNDS = [0, 5.2, 11.25, 19.8, 27.55, 38.3];
const END_FRAMES = Math.ceil((VO_SECONDS + 0.5) * FPS) - Math.round(BOUNDS[5] * FPS);
const sceneFrames = (i: number) => Math.round((BOUNDS[i + 1] - BOUNDS[i]) * FPS) + TRANS;

type Scene = {
  clip: string;
  frames: number; // scene length incl. its share of transitions
  rate: number; // clip playback speed (slow-mo to fill the VO beat)
  kicker: string;
  title: string[]; // lines
  chips: string[];
  tag?: string;
  zoom: [number, number];
  align: 'bottom' | 'top';
};

const SCENES: Scene[] = [
  {
    clip: 'hero.mp4',
    frames: sceneFrames(0),
    rate: 0.92,
    kicker: 'LG Subscribe · Objet WashTower™',
    title: ['One tower.', 'Wash + dry.'],
    chips: ['25kg Washer', '20kg Dryer', 'All-in-one control'],
    tag: 'WT2520NHEGR',
    zoom: [1.0, 1.1],
    align: 'bottom',
  },
  {
    clip: 'no1.mp4',
    frames: sceneFrames(1),
    rate: 0.84,
    kicker: 'Trusted choice',
    title: ['No.1 home laundry', 'brand in ASEAN'],
    chips: ['Korean Technology', 'ThinQ™ app ready'],
    zoom: [1.0, 1.08],
    align: 'bottom',
  },
  {
    clip: 'washer.mp4',
    frames: sceneFrames(2),
    rate: 0.61,
    kicker: '25kg Washer',
    title: ['TurboWash™ 360', 'Deep clean in minutes'],
    chips: ['AI Direct Drive', 'Allergy Care · 99.9% dust mites*'],
    zoom: [1.0, 1.12],
    align: 'bottom',
  },
  {
    clip: 'dryer.mp4',
    frames: sceneFrames(3),
    rate: 0.78,
    kicker: '20kg Dryer',
    title: ['Dual Inverter', 'Heat Pump™ dry'],
    chips: ['Energy-saving', 'Auto-cleaning condenser'],
    zoom: [1.12, 1.0],
    align: 'bottom',
  },
  {
    clip: 'drawer.mp4',
    frames: sceneFrames(4),
    rate: 0.56,
    kicker: 'Smart Pairing™',
    title: ['Wash. Press Start.', 'Dries at the ideal cycle.'],
    chips: ['Washed clothes dry optimally', 'Control from anywhere · ThinQ™'],
    zoom: [1.0, 1.1],
    align: 'top',
  },
];


export const TOTAL_FRAMES =
  SCENES.reduce((a, s) => a + s.frames, 0) + END_FRAMES - TRANS * SCENES.length;

// ---- helpers ----
const useSpring = (delay: number, damping = 14) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping, stiffness: 120, mass: 0.7}});
};

const Line: React.FC<{text: string; delay: number; size: number; color?: string; weight?: number}> = ({
  text,
  delay,
  size,
  color = '#fff',
  weight = 800,
}) => {
  const p = useSpring(delay);
  return (
    <div style={{overflow: 'hidden', paddingBottom: 6}}>
      <div
        style={{
          fontSize: size,
          lineHeight: 1.04,
          fontWeight: weight,
          color,
          letterSpacing: -2,
          transform: `translateY(${interpolate(p, [0, 1], [110, 0])}%)`,
          opacity: interpolate(p, [0, 0.4], [0, 1], {extrapolateRight: 'clamp'}),
        }}
      >
        {text}
      </div>
    </div>
  );
};

const Chip: React.FC<{text: string; delay: number}> = ({text, delay}) => {
  const p = useSpring(delay, 12);
  return (
    <div
      style={{
        fontSize: 38,
        fontWeight: 600,
        color: '#fff',
        padding: '16px 30px',
        borderRadius: 999,
        background: 'rgba(20,20,24,0.55)',
        border: '2px solid rgba(255,255,255,0.35)',
        transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px) scale(${interpolate(p, [0, 1], [0.85, 1])})`,
        opacity: p,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

const SceneView: React.FC<{s: Scene; index: number}> = ({s, index}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const scale = interpolate(frame, [0, durationInFrames], s.zoom, {easing: Easing.inOut(Easing.quad)});
  const barP = useSpring(2, 18);
  const top = s.align === 'top';

  return (
    <AbsoluteFill style={{background: INK, fontFamily: FONT}}>
      <AbsoluteFill style={{transform: `scale(${scale})`}}>
        <OffthreadVideo src={staticFile(`clips/${s.clip}`)} muted playbackRate={s.rate} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      {/* legibility gradient */}
      <AbsoluteFill
        style={{
          background: top
            ? 'linear-gradient(180deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 60%)'
            : 'linear-gradient(0deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.4) 38%, rgba(0,0,0,0) 62%)',
        }}
      />
      {/* LG-red progress ribbon */}
      <div style={{position: 'absolute', left: 0, top: 0, height: 10, width: `${((index + 1) / SCENES.length) * 100 * barP}%`, background: RED}} />
      {/* top-left brand */}
      <div style={{position: 'absolute', top: 64, left: 64, display: 'flex', alignItems: 'center', gap: 14, opacity: top || index === 0 ? 0 : 1}}>
        <div style={{width: 54, height: 54, borderRadius: 27, background: RED, color: '#fff', fontWeight: 900, fontSize: 22, display: 'grid', placeItems: 'center'}}>LG</div>
        <div style={{color: '#fff', fontSize: 30, fontWeight: 600, letterSpacing: 1}}>WashTower™</div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 64,
          right: 64,
          [top ? 'top' : 'bottom']: top ? 130 : 150,
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 16, opacity: useSpring(4)}}>
          <div style={{width: 56, height: 6, background: RED, borderRadius: 3}} />
          <div style={{fontSize: 34, fontWeight: 700, color: '#fff', letterSpacing: 4, textTransform: 'uppercase'}}>{s.kicker}</div>
        </div>
        <div>
          {s.title.map((t, i) => (
            <Line key={t} text={t} delay={8 + i * 6} size={i === 0 ? 104 : 80} color={i === 0 ? '#fff' : '#F2C9D6'} weight={i === 0 ? 900 : 700} />
          ))}
        </div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 8}}>
          {s.chips.map((c, i) => (
            <Chip key={c} text={c} delay={22 + i * 6} />
          ))}
        </div>
        {s.tag && <div style={{color: 'rgba(255,255,255,0.7)', fontSize: 28, letterSpacing: 6, fontWeight: 600}}>MODEL {s.tag}</div>}
      </div>
      {index === 2 && (
        <div style={{position: 'absolute', bottom: 70, left: 64, right: 64, color: 'rgba(255,255,255,0.6)', fontSize: 22}}>
          *Allergy Care cycle, BAF-approved. Results vary by load and environment.
        </div>
      )}
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const p1 = useSpring(4);
  const p2 = useSpring(14);
  const p3 = useSpring(24);
  const p4 = useSpring(34, 10);
  const pulse = 1 + 0.025 * Math.sin(frame / 5);
  return (
    <AbsoluteFill style={{fontFamily: FONT, background: `radial-gradient(120% 80% at 50% 0%, #D0124F 0%, ${RED} 40%, #4A0017 100%)`, color: '#fff', padding: 72}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16, opacity: p1}}>
        <div style={{width: 64, height: 64, borderRadius: 32, background: '#fff', color: RED, fontWeight: 900, fontSize: 26, display: 'grid', placeItems: 'center'}}>LG</div>
        <div style={{fontSize: 34, fontWeight: 700, letterSpacing: 2}}>LG Subscribe</div>
      </div>
      <div style={{marginTop: 150}}>
        <Line text="Objet WashTower™" delay={6} size={84} weight={800} />
        <Line text="25kg + 20kg" delay={12} size={120} weight={900} />
      </div>
      <div style={{marginTop: 70, opacity: p2, transform: `translateY(${interpolate(p2, [0, 1], [40, 0])}px)`}}>
        <div style={{fontSize: 40, fontWeight: 600, opacity: 0.85}}>Subscribe from</div>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 14}}>
          <div style={{fontSize: 210, fontWeight: 900, letterSpacing: -8, lineHeight: 1}}>RM260</div>
          <div style={{fontSize: 52, fontWeight: 600}}>/ month</div>
        </div>
      </div>
      <div style={{marginTop: 40, display: 'flex', flexWrap: 'wrap', gap: 14, opacity: p3, transform: `translateY(${interpolate(p3, [0, 1], [40, 0])}px)`}}>
        {['7 years care', '10-yr motor warranty', 'Nature Beige / Green'].map((t) => (
          <div key={t} style={{fontSize: 38, fontWeight: 700, padding: '16px 30px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', border: '2px solid rgba(255,255,255,0.45)'}}>
            {t}
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, bottom: 190, opacity: p4, transform: `scale(${interpolate(p4, [0, 1], [0.8, 1]) * pulse})`}}>
        <div style={{background: '#fff', color: RED, textAlign: 'center', fontSize: 62, fontWeight: 900, padding: '36px 0', borderRadius: 28, boxShadow: '0 20px 60px rgba(0,0,0,0.35)'}}>
          Subscribe Now
        </div>
        <div style={{textAlign: 'center', marginTop: 26, fontSize: 32, opacity: 0.85, fontWeight: 500}}>lg.com/my/lg-subscribe</div>
      </div>
    </AbsoluteFill>
  );
};

export const WashTowerPromo: React.FC = () => {
  const timing = linearTiming({durationInFrames: TRANS});
  const presentations = [fade(), slide({direction: 'from-right'}), fade(), slide({direction: 'from-bottom'}), fade()];
  const frame = useCurrentFrame();
  const vol = interpolate(frame, [0, 20, TOTAL_FRAMES - 45, TOTAL_FRAMES], [0, 0.32, 0.32, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: INK}}>
      <Audio src={staticFile('audio/music.mp3')} volume={vol} />
      <Audio src={staticFile('audio/vo.mp3')} volume={1} />
      <TransitionSeries>
        {SCENES.map((s, i) => (
          <React.Fragment key={s.clip}>
            <TransitionSeries.Sequence durationInFrames={s.frames}>
              <SceneView s={s} index={i} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition presentation={presentations[i]} timing={timing} />
          </React.Fragment>
        ))}
        <TransitionSeries.Sequence durationInFrames={END_FRAMES}>
          <EndCard />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
