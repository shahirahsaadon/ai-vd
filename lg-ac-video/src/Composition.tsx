import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FPS, SCENE_FRAMES, TOTAL_FRAMES as TOTAL, VO, Word } from "./vo";

export const TOTAL_FRAMES = TOTAL;

export const RED = "#A50034";
export const PINK = "#ff5d8f";
export const YELLOW = "#FFE14D";
export const FONT =
  "'Helvetica Neue', Helvetica, Arial, 'Segoe UI', system-ui, sans-serif";

const sec = (s: number) => Math.round(s * FPS);

// ---------------- helpers ----------------

const usePop = (delay = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: frame - delay,
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.7 },
  });
};

/** Pops in at `at` seconds into the scene (matches the VO). */
export const Pop: React.FC<{ at: number; children: React.ReactNode }> = ({
  at,
  children,
}) => {
  const p = usePop(sec(at));
  return (
    <div
      style={{
        opacity: interpolate(p, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
        transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`,
        transformOrigin: "left center",
      }}
    >
      {children}
    </div>
  );
};

type Cut = { src: string; from: number; len?: number };

/** Fast TikTok-style cuts with a punch-in on every cut. */
export const Cuts: React.FC<{ cuts: Cut[]; dim?: number }> = ({ cuts, dim = 0.25 }) => {
  const { durationInFrames } = useVideoConfig();
  let t = 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {cuts.map((c, i) => {
        const len = c.len ?? Math.max(1, durationInFrames - t); // last = remainder
        const from = t;
        t += len;
        return (
          <Sequence key={i} from={from} durationInFrames={len} premountFor={20}>
            <CutShot src={c.src} start={c.from} />
          </Sequence>
        );
      })}
      <AbsoluteFill
        style={{
          background: `linear-gradient(to bottom, rgba(0,0,0,${dim + 0.15}) 0%, rgba(0,0,0,${dim}) 45%, rgba(0,0,0,${dim + 0.3}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const CutShot: React.FC<{ src: string; start: number }> = ({ src, start }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const scale =
    interpolate(frame, [0, 6], [1.16, 1.05], {
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }) + interpolate(frame, [0, durationInFrames], [0, 0.05]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <OffthreadVideo
          src={staticFile(src)}
          startFrom={start}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------- captions ----------------

type Chunk = { words: Word[]; s: number; e: number };

const chunkWords = (words: Word[]): Chunk[] => {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) {
      out.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e });
      cur = [];
    }
  };
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 3 || /[.?!,]$/.test(w.w)) flush();
  }
  flush();
  return out;
};

export const Captions: React.FC<{ words: Word[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const chunks = React.useMemo(() => chunkWords(words), [words]);
  let idx = -1;
  for (let i = 0; i < chunks.length; i++) {
    if (t >= chunks[i].s - 0.02) idx = i;
  }
  const chunk = idx >= 0 ? chunks[idx] : null;
  const chars = chunk ? chunk.words.map((x) => x.w).join(" ").length : 1;
  const fs = Math.max(54, Math.min(98, 900 / (chars * 0.56)));
  const pop = spring({
    frame: frame - Math.round((chunk?.s ?? 0) * FPS),
    fps: FPS,
    config: { damping: 12, stiffness: 200, mass: 0.6 },
  });
  if (!chunk || t > chunk.e + 0.55) return null;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-start",
        alignItems: "center",
        padding: "1240px 70px 0",
      }}
    >
      <div
        style={{
          transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: `0 ${fs * 0.28}px`,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: fs,
          lineHeight: 1.12,
          textTransform: "uppercase",
          textAlign: "center",
        }}
      >
        {chunk.words.map((x, i) => {
          const active = t >= x.s - 0.02 && t <= x.e + 0.1;
          return (
            <span
              key={i}
              style={{
                color: active ? YELLOW : "#fff",
                WebkitTextStroke: `${fs * 0.13}px #000`,
                paintOrder: "stroke fill",
                textShadow: "0 8px 24px rgba(0,0,0,0.5)",
                display: "inline-block",
                transform: active ? "scale(1.08)" : "scale(1)",
              }}
            >
              {x.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- overlay pieces ----------------

export const TopZone: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{ padding: "210px 70px 0", fontFamily: FONT, color: "#fff" }}
  >
    {children}
  </AbsoluteFill>
);

export const LGBadge: React.FC = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
    <div
      style={{
        width: 92,
        height: 92,
        borderRadius: 46,
        background: RED,
        color: "#fff",
        fontWeight: 900,
        fontSize: 44,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "4px solid #fff",
      }}
    >
      LG
    </div>
    <div style={{ fontSize: 50, fontWeight: 800 }}>Subscribe</div>
  </div>
);

export const Pill: React.FC<{ children: React.ReactNode; at: number }> = ({
  children,
  at,
}) => (
  <Pop at={at}>
    <div
      style={{
        background: "#fff",
        color: "#161616",
        borderRadius: 999,
        padding: "20px 42px",
        fontSize: 58,
        fontWeight: 800,
        display: "inline-flex",
        alignItems: "center",
        gap: 20,
        boxShadow: "0 12px 36px rgba(0,0,0,0.35)",
      }}
    >
      <span style={{ color: RED, fontWeight: 900 }}>✓</span>
      {children}
    </div>
  </Pop>
);

export const Sticker: React.FC<{
  children: React.ReactNode;
  bg?: string;
  color?: string;
  size?: number;
}> = ({ children, bg = RED, color = "#fff", size = 56 }) => (
  <div
    style={{
      background: bg,
      color,
      borderRadius: 26,
      padding: "20px 36px",
      fontSize: size,
      fontWeight: 900,
      display: "inline-block",
      boxShadow: "0 12px 36px rgba(0,0,0,0.35)",
    }}
  >
    {children}
  </div>
);

/** start time (s) of word `idx` in scene `scene` */
const wt = (scene: number, idx: number) => VO[scene].words[idx].s;

// ---------------- scenes ----------------

const Scene1: React.FC = () => (
  <>
    <Cuts
      cuts={[
        { src: "clips/a.mp4", from: 0, len: 62 },
        { src: "clips/b.mp4", from: 30 },
      ]}
    />
    <TopZone>
      <Pop at={0.05}>
        <LGBadge />
      </Pop>
      <div style={{ height: 40 }} />
      <Pop at={0.2}>
        <div
          style={{
            fontSize: 132,
            fontWeight: 900,
            lineHeight: 0.98,
            textShadow: "0 8px 30px rgba(0,0,0,0.5)",
          }}
        >
          AIRCOND LG
          <br />
          <span style={{ color: PINK }}>BAYAR</span> BULANAN
        </div>
      </Pop>
    </TopZone>
    <Captions words={VO[0].words} />
  </>
);

const Scene2: React.FC = () => (
  <>
    <Cuts
      cuts={[
        { src: "clips/b.mp4", from: 80, len: 80 },
        { src: "clips/remote.mp4", from: 300, len: 77 },
        { src: "clips/c.mp4", from: 30 },
      ]}
    />
    <TopZone>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 28,
          alignItems: "flex-start",
        }}
      >
        <Pill at={wt(1, 6)}>Dual Inverter</Pill>
        <Pill at={wt(1, 10)}>Ionizer</Pill>
        <Pill at={wt(1, 16)}>Kawal guna app ThinQ™</Pill>
      </div>
    </TopZone>
    <Captions words={VO[1].words} />
  </>
);

const Scene3: React.FC = () => (
  <>
    <Cuts
      cuts={[
        { src: "clips/d.mp4", from: 0, len: 72 },
        { src: "clips/remote.mp4", from: 600, len: 72 },
        { src: "clips/c.mp4", from: 150 },
      ]}
    />
    <TopZone>
      <Pop at={wt(2, 12)}>
        <div
          style={{
            fontSize: 190,
            fontWeight: 900,
            lineHeight: 0.95,
            textShadow: "0 8px 30px rgba(0,0,0,0.55)",
          }}
        >
          JIMAT
          <br />
          <span style={{ color: PINK }}>TENAGA</span>
        </div>
      </Pop>
      <div style={{ height: 36 }} />
      <div style={{ display: "flex", gap: 20 }}>
        <Pop at={wt(2, 6)}>
          <Sticker bg="#fff" color="#161616" size={52}>
            Laras ikut suhu bilik
          </Sticker>
        </Pop>
        <Pop at={wt(2, 18)}>
          <Sticker size={52}>Elektrik lebih terkawal</Sticker>
        </Pop>
      </div>
    </TopZone>
    <Captions words={VO[2].words} />
  </>
);

const MODELS = ["1.0HP", "1.5HP", "2.0HP", "2.5HP"];

const Scene4: React.FC = () => (
  <>
    <Cuts
      dim={0.4}
      cuts={[
        { src: "clips/b.mp4", from: 10, len: 85 },
        { src: "clips/d.mp4", from: 90, len: 85 },
        { src: "clips/c.mp4", from: 150, len: 85 },
        { src: "clips/remote.mp4", from: 900 },
      ]}
    />
    <TopZone>
      <Pop at={0.1}>
        <div
          style={{
            fontSize: 96,
            fontWeight: 900,
            textShadow: "0 6px 24px rgba(0,0,0,.5)",
          }}
        >
          PILIH SAIZ
        </div>
      </Pop>
      <div style={{ height: 24 }} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          width: 700,
        }}
      >
        {MODELS.map((m, i) => (
          <Pop
            key={m}
            at={[wt(3, 4), wt(3, 5), wt(3, 8), wt(3, 9)][i]}
          >
            <div
              style={{
                background: "rgba(255,255,255,0.95)",
                color: "#161616",
                borderRadius: 28,
                padding: "26px 0",
                textAlign: "center",
                fontSize: 78,
                fontWeight: 900,
                boxShadow: "0 12px 36px rgba(0,0,0,0.35)",
              }}
            >
              {m}
            </div>
          </Pop>
        ))}
      </div>
      <div style={{ height: 30 }} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 18,
          alignItems: "flex-start",
        }}
      >
        <Pop at={wt(3, 16)}>
          <Sticker size={50}>ARTCOOL™ Mirror</Sticker>
        </Pop>
        <Pop at={wt(3, 21)}>
          <Sticker bg="#fff" color={RED} size={50}>
            DUALCOOL AI · Soft Air Mode
          </Sticker>
        </Pop>
      </div>
    </TopZone>
    <Captions words={VO[3].words} />
  </>
);

const Scene5: React.FC = () => {
  const frame = useCurrentFrame();
  const start = sec(wt(4, 3));
  const n = Math.round(
    interpolate(frame, [start, start + 18], [0, 85], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }),
  );
  return (
    <>
      <Cuts
        dim={0.45}
        cuts={[
          { src: "clips/remote.mp4", from: 1000, len: 137 },
          { src: "clips/c.mp4", from: 0, len: 137 },
          { src: "clips/d.mp4", from: 20 },
        ]}
      />
      <TopZone>
        <Pop at={0.1}>
          <div style={{ fontSize: 66, fontWeight: 800 }}>Bermula dari</div>
        </Pop>
        <Pop at={wt(4, 3) - 0.1}>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 12,
              textShadow: "0 8px 30px rgba(0,0,0,.55)",
            }}
          >
            <span style={{ fontSize: 96, fontWeight: 900 }}>RM</span>
            <span style={{ fontSize: 300, fontWeight: 900, lineHeight: 1 }}>
              {n}
            </span>
            <span style={{ fontSize: 66, fontWeight: 800 }}>/bulan</span>
          </div>
        </Pop>
        <div style={{ height: 14 }} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            alignItems: "flex-start",
          }}
        >
          <Pop at={wt(4, 8)}>
            <Sticker size={56}>Jagaan 5 tahun disertakan</Sticker>
          </Pop>
          <Pop at={wt(4, 15)}>
            <Sticker bg={YELLOW} color="#161616" size={56}>
              RM10 OFF / bulan
            </Sticker>
          </Pop>
          <Pop at={wt(4, 19)}>
            <div
              style={{
                fontSize: 44,
                fontWeight: 700,
                textShadow: "0 4px 16px rgba(0,0,0,.7)",
              }}
            >
              Langgan 2 produk LG baharu · 60 bulan pertama
            </div>
          </Pop>
        </div>
      </TopZone>
      <Captions words={VO[4].words} />
      <div
        style={{
          position: "absolute",
          bottom: 330,
          left: 70,
          right: 70,
          fontFamily: FONT,
          fontSize: 28,
          color: "rgba(255,255,255,0.75)",
          textAlign: "center",
        }}
      >
        1.5HP Dual Inverter Premium (S3-Q12JAYPP). Harga di lg.com/my,
        tertakluk kepada terma.
      </div>
    </>
  );
};

const Scene6: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = 1 + 0.035 * Math.sin(frame / 4);
  return (
    <>
      <Cuts
        dim={0.4}
        cuts={[
          { src: "clips/a.mp4", from: 0, len: 100 },
          { src: "clips/b.mp4", from: 100, len: 120 },
          { src: "clips/c.mp4", from: 100, len: 120 },
          { src: "clips/remote.mp4", from: 700 },
        ]}
      />
      <TopZone>
        <Pop at={wt(5, 4)}>
          <Sticker size={70}>Baucar 5%</Sticker>
        </Pop>
        <div style={{ height: 22 }} />
        <Pop at={wt(5, 9)}>
          <Sticker bg="#fff" color={RED} size={70}>
            Diskaun ahli 3%
          </Sticker>
        </Pop>
        <div style={{ height: 22 }} />
        <Pop at={wt(5, 14)}>
          <Sticker bg={YELLOW} color="#161616" size={70}>
            Penghantaran percuma
          </Sticker>
        </Pop>
        <div style={{ height: 50 }} />
        <Pop at={wt(5, 20)}>
          <div
            style={{
              background: RED,
              border: "5px solid #fff",
              borderRadius: 999,
              padding: "30px 56px",
              fontSize: 58,
              fontWeight: 900,
              display: "inline-block",
              transform: `scale(${pulse})`,
              transformOrigin: "left center",
            }}
          >
            lg.com/my/lg-subscribe
          </div>
        </Pop>
      </TopZone>
      <Captions words={VO[5].words} />
    </>
  );
};

const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];

export const LGAircond: React.FC = () => {
  let t = 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SCENES.map((S, i) => {
        const from = t;
        const len = SCENE_FRAMES[i];
        t += len;
        return (
          <Sequence key={i} from={from} durationInFrames={len} premountFor={30}>
            <S />
            <Sequence from={2}>
              <Audio src={staticFile(VO[i].file)} />
            </Sequence>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
