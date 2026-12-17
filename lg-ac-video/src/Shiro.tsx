import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import {
  Captions,
  Cuts,
  LGBadge,
  Pill,
  Pop,
  Sticker,
  TopZone,
  RED,
  PINK,
  YELLOW,
} from "./Composition";
import { SHIRO_DUR, SHIRO_WORDS } from "./shiroVo";

const FPS = 30;
export const SHIRO_FRAMES = Math.round((SHIRO_DUR + 2.0) * FPS);
const WA = "#25D366";

// [first word idx, last word idx (exclusive)] for each section
const SECS = [
  [0, 10], // HOOK
  [10, 18], // INTRO
  [18, 33], // PROBLEM
  [33, 50], // SOLUTION 1: LG Subscribe + harga
  [50, 63], // SOLUTION 2: fitur
  [63, 73], // SOLUTION 3: ahli baru
  [73, 86], // CTA
] as const;

const secStart = (i: number) => SHIRO_WORDS[SECS[i][0]].s - (i === 0 ? 0 : 0.05);
const secEnd = (i: number) =>
  i === SECS.length - 1 ? SHIRO_DUR + 2.0 : secStart(i + 1);

const Tag: React.FC<{ children: React.ReactNode; bg: string }> = ({
  children,
  bg,
}) => (
  <div
    style={{
      alignSelf: "flex-start",
      background: bg,
      color: "#fff",
      fontWeight: 900,
      fontSize: 46,
      letterSpacing: 4,
      padding: "10px 30px",
      borderRadius: 14,
      marginBottom: 22,
    }}
  >
    {children}
  </div>
);

const Big: React.FC<{ children: React.ReactNode; size?: number }> = ({
  children,
  size = 170,
}) => (
  <div
    style={{
      fontSize: size,
      fontWeight: 900,
      lineHeight: 0.98,
      textShadow: "0 8px 30px rgba(0,0,0,0.55)",
    }}
  >
    {children}
  </div>
);

const Section: React.FC<{ i: number }> = ({ i }) => {
  const t0 = secStart(i);
  const words = SHIRO_WORDS.slice(SECS[i][0], SECS[i][1]).map((w) => ({
    ...w,
    s: w.s - t0,
    e: w.e - t0,
  }));
  const at = (idx: number) => SHIRO_WORDS[idx].s - t0;
  const sceneCuts = [
    [
      { src: "clips/a.mp4", from: 0, len: 62 },
      { src: "clips/b.mp4", from: 30 },
    ],
    [
      { src: "clips/d.mp4", from: 0, len: 70 },
      { src: "clips/c.mp4", from: 60 },
    ],
    [
      { src: "clips/b.mp4", from: 90, len: 80 },
      { src: "clips/remote.mp4", from: 300, len: 80 },
      { src: "clips/c.mp4", from: 140 },
    ],
    [
      { src: "clips/c.mp4", from: 20, len: 90 },
      { src: "clips/d.mp4", from: 60, len: 90 },
      { src: "clips/b.mp4", from: 10 },
    ],
    [
      { src: "clips/remote.mp4", from: 800, len: 90 },
      { src: "clips/d.mp4", from: 100, len: 90 },
      { src: "clips/a.mp4", from: 0 },
    ],
    [
      { src: "clips/c.mp4", from: 150, len: 80 },
      { src: "clips/b.mp4", from: 120 },
    ],
    [
      { src: "clips/d.mp4", from: 20, len: 100 },
      { src: "clips/a.mp4", from: 0, len: 100 },
      { src: "clips/c.mp4", from: 100 },
    ],
  ][i];

  let overlay: React.ReactNode = null;
  if (i === 0)
    overlay = (
      <>
        <Pop at={0}>
          <Tag bg={RED}>HOOK</Tag>
          <Big>
            AIRCOND
            <br />
            LAMA DAH
            <br />
            <span style={{ color: YELLOW }}>SEMPUT?</span>
          </Big>
        </Pop>
        <div style={{ height: 30 }} />
        <Pop at={at(6)}>
          <Sticker bg="#fff" color="#161616" size={60}>
            Poket tak larat? 💸
          </Sticker>
        </Pop>
      </>
    );
  if (i === 1)
    overlay = (
      <>
        <Pop at={0}>
          <LGBadge />
        </Pop>
        <div style={{ height: 30 }} />
        <Pop at={at(10)}>
          <Big size={150}>
            HAI
            <br />
            <span style={{ color: PINK }}>SEMUA! 👋</span>
          </Big>
        </Pop>
        <div style={{ height: 36 }} />
        <Pop at={at(12)}>
          <div
            style={{
              background: "#fff",
              color: "#161616",
              borderRadius: 26,
              padding: "22px 40px",
              boxShadow: "0 12px 36px rgba(0,0,0,0.35)",
              borderLeft: `18px solid ${RED}`,
            }}
          >
            <div style={{ fontSize: 76, fontWeight: 900 }}>SHIRO</div>
            <div style={{ fontSize: 40, fontWeight: 700, color: RED }}>
              LG Subscribe Malaysia
            </div>
          </div>
        </Pop>
      </>
    );
  if (i === 2)
    overlay = (
      <>
        <Pop at={0}>
          <Tag bg="#161616">MASALAH</Tag>
        </Pop>
        <Pop at={at(21)}>
          <Sticker bg="#fff" color="#161616" size={66}>
            Duit banyak sekali gus 💸
          </Sticker>
        </Pop>
        <div style={{ height: 24 }} />
        <Pop at={at(29)}>
          <Sticker size={66}>Risau servis & repair 😩</Sticker>
        </Pop>
      </>
    );
  if (i === 3)
    overlay = (
      <>
        <Pop at={0}>
          <Tag bg={WA}>SOLUSI</Tag>
        </Pop>
        <Pop at={at(35)}>
          <LGBadge />
        </Pop>
        <div style={{ height: 20 }} />
        <Pop at={at(38)}>
          <Big size={130}>BAYAR BULANAN JE!</Big>
        </Pop>
        <div style={{ height: 26 }} />
        <Pop at={at(43)}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            <span style={{ fontSize: 60, fontWeight: 800 }}>Mula dari</span>
            <span
              style={{
                fontSize: 190,
                fontWeight: 900,
                color: YELLOW,
                textShadow: "0 8px 30px rgba(0,0,0,0.6)",
              }}
            >
              RM85
            </span>
            <span style={{ fontSize: 60, fontWeight: 800 }}>/bulan</span>
          </div>
        </Pop>
        <Pop at={at(47)}>
          <Sticker bg="#fff" color={RED} size={56}>
            Jagaan 5 tahun disertakan
          </Sticker>
        </Pop>
        <div style={{ marginTop: 18, fontSize: 28, opacity: 0.9, maxWidth: 900 }}>
          *1.5HP, selepas RM10 off dengan 2 langganan LG baharu · 60 bulan pertama
        </div>
      </>
    );
  if (i === 4)
    overlay = (
      <>
        <Pop at={0}>
          <Tag bg={WA}>SOLUSI</Tag>
        </Pop>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <Pill at={at(51)}>Dual Inverter</Pill>
          <Pill at={at(54)}>Jimat tenaga</Pill>
          <Pill at={at(56)}>Ionizer</Pill>
          <Pill at={at(61)}>Kawal guna app ThinQ™</Pill>
        </div>
      </>
    );
  if (i === 5)
    overlay = (
      <>
        <Pop at={0}>
          <Tag bg={WA}>BONUS AHLI BARU</Tag>
        </Pop>
        <Pop at={at(67)}>
          <Big size={150}>
            BAUCAR
            <br />
            <span style={{ color: YELLOW }}>5% OFF</span>
          </Big>
        </Pop>
        <div style={{ height: 28 }} />
        <Pop at={at(71)}>
          <Sticker bg="#fff" color={RED} size={64}>
            Penghantaran percuma 🚚
          </Sticker>
        </Pop>
      </>
    );
  if (i === 6)
    overlay = (
      <>
        <Pop at={0}>
          <div
            style={{
              background: WA,
              color: "#fff",
              borderRadius: 40,
              padding: "28px 44px",
              boxShadow: "0 16px 50px rgba(0,0,0,0.45)",
            }}
          >
            <div style={{ fontSize: 100, fontWeight: 900, lineHeight: 1 }}>
              WHATSAPP
              <br />
              NOW! 💬
            </div>
          </div>
        </Pop>
        <div style={{ height: 28 }} />
        <Pop at={at(76)}>
          <div
            style={{
              background: "#fff",
              color: "#161616",
              borderRadius: 30,
              padding: "26px 40px",
              boxShadow: "0 12px 36px rgba(0,0,0,0.35)",
              borderLeft: `18px solid ${RED}`,
            }}
          >
            <div style={{ fontSize: 96, fontWeight: 900, color: RED }}>
              010 315 6797
            </div>
            <div style={{ fontSize: 60, fontWeight: 900, marginTop: 6 }}>
              SHIRO LG
            </div>
            <div style={{ fontSize: 40, fontWeight: 700 }}>
              LG Subscribe Manager
            </div>
          </div>
        </Pop>
      </>
    );

  return (
    <>
      <Cuts cuts={sceneCuts} />
      <TopZone>{overlay}</TopZone>
      <Captions words={words} />
    </>
  );
};

export const ShiroVideo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {SECS.map((_, i) => {
      const from = Math.round(secStart(i) * FPS);
      const to = Math.round(secEnd(i) * FPS);
      return (
        <Sequence key={i} from={from} durationInFrames={to - from}>
          <Section i={i} />
        </Sequence>
      );
    })}
    <Audio src={staticFile("shiro/vo.mp3")} />
    <Audio
      src={staticFile("shiro/music.mp3")}
      volume={(f) =>
        interpolate(f, [0, 20, SHIRO_FRAMES - 60, SHIRO_FRAMES], [0, 0.2, 0.2, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      }
    />
  </AbsoluteFill>
);
