import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const RED = "#A50034";
const FONT =
  "'Helvetica Neue', Helvetica, Arial, 'Segoe UI', system-ui, sans-serif";

// Content taken from lg.com/my/lg-subscribe/residential-air-conditioners
const MODELS = [
  { hp: "1.0HP", tag: "S3-Q09JAPPA" },
  { hp: "1.5HP", tag: "S3-Q12JAPPA" },
  { hp: "2.0HP", tag: "S3-Q18KLPPA" },
  { hp: "2.5HP", tag: "S3-Q24K2PPA" },
];

const USPS = [
  "Dual Inverter",
  "Ionizer",
  "ThinQ™ app control",
  "ARTCOOL™ Mirror design",
  "DUALCOOL AI · Soft Air Mode",
];

// Scene lengths (frames @30fps)
const S = {
  hook: 100,
  usp: 120,
  remote: 120,
  models: 170,
  price: 170,
  cta: 130,
};
export const TOTAL_FRAMES =
  S.hook + S.usp + S.remote + S.models + S.price + S.cta;

const useIn = (delay = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: frame - delay,
    fps,
    config: { damping: 200 },
    durationInFrames: 24,
  });
};

const Rise: React.FC<{ delay?: number; children: React.ReactNode }> = ({
  delay = 0,
  children,
}) => {
  const p = useIn(delay);
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [50, 0])}px)`,
      }}
    >
      {children}
    </div>
  );
};

const Clip: React.FC<{
  src: string;
  startFrom?: number;
  dim?: number;
  blur?: number;
}> = ({ src, startFrom = 0, dim = 0, blur = 0 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  // slow push-in, Ken Burns style
  const scale = interpolate(frame, [0, durationInFrames], [1, 1.08], {
    easing: Easing.out(Easing.quad),
  });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <OffthreadVideo
          src={staticFile(src)}
          startFrom={startFrom}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: blur ? `blur(${blur}px)` : undefined,
          }}
        />
      </AbsoluteFill>
      {dim > 0 && (
        <AbsoluteFill style={{ background: `rgba(10,10,14,${dim})` }} />
      )}
    </AbsoluteFill>
  );
};

const Fade: React.FC<{ children: React.ReactNode; len: number }> = ({
  children,
  len,
}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 8, len - 8, len], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

const BottomShade: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 62%)",
    }}
  />
);

const Logo: React.FC = () => (
  <div
    style={{
      position: "absolute",
      top: 110,
      left: 80,
      display: "flex",
      alignItems: "center",
      gap: 18,
      fontFamily: FONT,
    }}
  >
    <div
      style={{
        width: 84,
        height: 84,
        borderRadius: 42,
        background: RED,
        color: "#fff",
        fontWeight: 900,
        fontSize: 40,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        letterSpacing: -1,
      }}
    >
      LG
    </div>
    <div style={{ color: "#fff", fontSize: 44, fontWeight: 700 }}>
      Subscribe
    </div>
  </div>
);

const Pill: React.FC<{ children: React.ReactNode; delay: number }> = ({
  children,
  delay,
}) => (
  <Rise delay={delay}>
    <div
      style={{
        background: "rgba(255,255,255,0.96)",
        color: "#1a1a1a",
        borderRadius: 999,
        padding: "22px 44px",
        fontSize: 56,
        fontWeight: 700,
        fontFamily: FONT,
        display: "inline-flex",
        alignItems: "center",
        gap: 20,
        boxShadow: "0 12px 40px rgba(0,0,0,0.25)",
      }}
    >
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          background: RED,
          display: "inline-block",
        }}
      />
      {children}
    </div>
  </Rise>
);

// ---------- Scenes ----------

const Hook: React.FC = () => (
  <AbsoluteFill>
    <Clip src="clips/a.mp4" />
    <BottomShade />
    <Logo />
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        padding: "0 80px 220px",
        fontFamily: FONT,
        color: "#fff",
      }}
    >
      <Rise delay={4}>
        <div style={{ fontSize: 120, fontWeight: 900, lineHeight: 1.0 }}>
          Cool home.
          <br />
          <span style={{ color: "#ff5d8f" }}>Simple monthly.</span>
        </div>
      </Rise>
      <Rise delay={14}>
        <div style={{ fontSize: 52, marginTop: 28, opacity: 0.92 }}>
          LG Air Conditioner on subscription
        </div>
      </Rise>
    </AbsoluteFill>
  </AbsoluteFill>
);

const Usp: React.FC = () => (
  <AbsoluteFill>
    <Clip src="clips/b.mp4" />
    <BottomShade />
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "flex-start",
        padding: "0 80px 200px",
        gap: 26,
      }}
    >
      <Pill delay={4}>Dual Inverter</Pill>
      <Pill delay={14}>Ionizer · fresher air</Pill>
      <Pill delay={24}>Control with ThinQ™ app</Pill>
    </AbsoluteFill>
  </AbsoluteFill>
);

const Remote: React.FC = () => (
  <AbsoluteFill>
    <Clip src="clips/remote.mp4" startFrom={60} />
    <BottomShade />
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        padding: "0 80px 220px",
        fontFamily: FONT,
        color: "#fff",
      }}
    >
      <Rise delay={4}>
        <div style={{ fontSize: 104, fontWeight: 900, lineHeight: 1.02 }}>
          Easy control.
        </div>
      </Rise>
      <Rise delay={14}>
        <div style={{ fontSize: 54, marginTop: 24, opacity: 0.94 }}>
          Remote in hand, or from your phone with ThinQ™
        </div>
      </Rise>
    </AbsoluteFill>
  </AbsoluteFill>
);

const Models: React.FC = () => {
  return (
    <AbsoluteFill>
      <Clip src="clips/c.mp4" dim={0.72} blur={6} />
      <AbsoluteFill
        style={{
          padding: "260px 80px 140px",
          fontFamily: FONT,
          color: "#fff",
        }}
      >
        <Rise>
          <div style={{ fontSize: 100, fontWeight: 900, lineHeight: 1.02 }}>
            Pick your size
          </div>
          <div style={{ fontSize: 48, opacity: 0.85, marginTop: 14 }}>
            Split-type models, 1.0HP to 2.5HP
          </div>
        </Rise>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 24,
            marginTop: 60,
          }}
        >
          {MODELS.map((m, i) => (
            <Rise key={m.hp} delay={10 + i * 7}>
              <div
                style={{
                  background: "rgba(255,255,255,0.12)",
                  border: "2px solid rgba(255,255,255,0.3)",
                  borderRadius: 32,
                  padding: "36px 36px",
                }}
              >
                <div style={{ fontSize: 92, fontWeight: 900 }}>{m.hp}</div>
                <div style={{ fontSize: 34, opacity: 0.75, marginTop: 6 }}>
                  {m.tag}
                </div>
              </div>
            </Rise>
          ))}
        </div>
        <div style={{ marginTop: 52, display: "flex", flexDirection: "column", gap: 18 }}>
          {USPS.map((u, i) => (
            <Rise key={u} delay={44 + i * 6}>
              <div
                style={{
                  fontSize: 50,
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                }}
              >
                <span style={{ color: "#ff5d8f", fontWeight: 900 }}>✓</span>
                {u}
              </div>
            </Rise>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Price: React.FC = () => {
  const frame = useCurrentFrame();
  const n = Math.round(
    interpolate(frame, [10, 50], [0, 85], {
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }),
  );
  return (
    <AbsoluteFill>
      <Clip src="clips/d.mp4" dim={0.74} blur={6} />
      <AbsoluteFill
        style={{
          padding: "300px 80px 140px",
          fontFamily: FONT,
          color: "#fff",
        }}
      >
        <Rise>
          <div style={{ fontSize: 60, fontWeight: 600, opacity: 0.9 }}>
            Subscribe from
          </div>
        </Rise>
        <Rise delay={6}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            <span style={{ fontSize: 90, fontWeight: 800 }}>RM</span>
            <span style={{ fontSize: 300, fontWeight: 900, lineHeight: 1 }}>
              {n}
            </span>
            <span style={{ fontSize: 64, fontWeight: 600 }}>/month</span>
          </div>
        </Rise>
        <Rise delay={20}>
          <div
            style={{
              marginTop: 24,
              background: RED,
              borderRadius: 28,
              padding: "30px 40px",
              fontSize: 56,
              fontWeight: 800,
              display: "inline-block",
            }}
          >
            5 years care included
          </div>
        </Rise>
        <div style={{ marginTop: 56, display: "flex", flexDirection: "column", gap: 20 }}>
          {[
            "RM10 OFF monthly with 2 new LG subscriptions",
            "Price applies for the first 60 months",
            "1.5HP Dual Inverter Premium (S3-Q12JAYPP)",
          ].map((t, i) => (
            <Rise key={t} delay={34 + i * 8}>
              <div style={{ fontSize: 46, opacity: 0.92 }}>• {t}</div>
            </Rise>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <Rise delay={70}>
          <div style={{ fontSize: 34, opacity: 0.6 }}>
            Pricing as shown on lg.com/my at time of editing. Terms apply.
          </div>
        </Rise>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = 1 + 0.03 * Math.sin(frame / 5);
  return (
    <AbsoluteFill>
      <Clip src="clips/b.mp4" startFrom={100} dim={0.7} blur={8} />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          textAlign: "center",
          padding: "0 80px",
          fontFamily: FONT,
          color: "#fff",
          gap: 28,
        }}
      >
        <Rise>
          <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 1.02 }}>
            Subscribe today
          </div>
        </Rise>
        <Rise delay={8}>
          <div style={{ fontSize: 52, opacity: 0.92, lineHeight: 1.3 }}>
            5% welcome voucher on your first purchase
            <br />
            Extra 3% member discount · Free delivery
          </div>
        </Rise>
        <Rise delay={18}>
          <div
            style={{
              marginTop: 24,
              background: RED,
              borderRadius: 999,
              padding: "36px 70px",
              fontSize: 60,
              fontWeight: 800,
              transform: `scale(${pulse})`,
            }}
          >
            lg.com/my/lg-subscribe
          </div>
        </Rise>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const LGAircond: React.FC = () => {
  let t = 0;
  const seq = (len: number, node: React.ReactNode) => {
    const from = t;
    t += len;
    return (
      <Sequence from={from} durationInFrames={len} premountFor={30}>
        <Fade len={len}>{node}</Fade>
      </Sequence>
    );
  };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {seq(S.hook, <Hook />)}
      {seq(S.usp, <Usp />)}
      {seq(S.remote, <Remote />)}
      {seq(S.models, <Models />)}
      {seq(S.price, <Price />)}
      {seq(S.cta, <Cta />)}
    </AbsoluteFill>
  );
};
