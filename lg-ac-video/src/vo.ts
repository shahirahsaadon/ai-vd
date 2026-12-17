// Voice-over timing (seconds) from the ElevenLabs generations.
// Voice: Zain - Smooth Malay Commercial Ads (4tIOhnhjaEJdOZjaiV4G)
// `dur` is the (trimmed) length of the audio file used in the video.
export type Word = { w: string; s: number; e: number };
export type VoScene = { file: string; dur: number; words: Word[] };

const RATE = 1.07; // VO sped up 7% for TikTok pace
const W = (w: string, s: number, e: number): Word => ({ w, s: s / RATE, e: e / RATE });

export const VO: VoScene[] = [
  {
    file: "vo/p1.mp3",
    dur: 4.127,
    words: [
      W("Nak", 0, 0.221), W("aircond", 0.267, 0.65), W("LG", 0.72, 1.08),
      W("tapi", 1.242, 1.498), W("tak", 1.556, 1.683), W("nak", 1.718, 1.834),
      W("bayar", 1.881, 2.125), W("mahal", 2.171, 2.438), W("sekali", 2.508, 2.81),
      W("gus?", 2.879, 3.239), W("Dengar", 3.437, 3.75), W("ni!", 3.808, 4.365),
    ],
  },
  {
    file: "vo/p2.mp3",
    dur: 7.68,
    words: [
      W("LG", 0, 0.325), W("Subscribe", 0.488, 1.091), W("bagi", 1.312, 1.591),
      W("anda", 1.66, 1.916), W("aircond", 1.974, 2.403), W("Dual", 2.461, 2.717),
      W("Inverter,", 2.786, 3.39), W("lengkap", 3.587, 3.936), W("dengan", 4.005, 4.261),
      W("Ionizer,", 4.365, 5.085), W("dan", 5.248, 5.399), W("boleh", 5.468, 5.712),
      W("dikawal", 5.747, 6.188), W("guna", 6.258, 6.525), W("aplikasi", 6.583, 7.187),
      W("ThinQ.", 7.291, 8.173),
    ],
  },
  {
    file: "vo/p3.mp3",
    dur: 7.053,
    words: [
      W("Nak", 0, 0.209), W("sejukkan", 0.267, 0.789), W("bilik?", 0.859, 1.358),
      W("Senang", 1.614, 2.009), W("je.", 2.09, 2.438), W("Guna", 2.659, 2.949),
      W("remote", 3.019, 3.367), W("di", 3.425, 3.541), W("tangan,", 3.611, 4.122),
      W("atau", 4.284, 4.563), W("terus", 4.632, 4.911), W("dari", 4.981, 5.178),
      W("telefon", 5.236, 5.654), W("anda", 5.724, 6.095), W("dengan", 6.293, 6.618),
      W("ThinQ.", 6.687, 7.523),
    ],
  },
  {
    file: "vo/p4.mp3",
    dur: 11.2065,
    words: [
      W("Ada", 0, 0.255), W("macam-macam", 0.313, 0.94), W("saiz.", 1.022, 1.486),
      W("Dari", 1.683, 1.916), W("satu", 1.962, 2.218), W("kuasa", 2.276, 2.543),
      W("kuda,", 2.589, 3.065), W("sampai", 3.17, 3.529), W("dua", 3.576, 3.785),
      W("setengah", 3.831, 4.249), W("kuasa", 4.296, 4.563), W("kuda.", 4.609, 5.155),
      W("Ada", 5.352, 5.584), W("juga", 5.642, 5.921), W("model", 5.968, 6.293),
      W("ARTCOOL", 6.397, 6.978), W("berreka", 7.198, 7.732), W("bentuk", 7.79, 8.115),
      W("cermin,", 8.173, 8.719), W("dan", 8.882, 9.079), W("DUALCOOL", 9.16, 9.834),
      W("AI", 9.938, 10.321), W("dengan", 10.426, 10.693), W("Soft", 10.762, 11.053),
      W("Air", 11.111, 11.262), W("Mode.", 11.331, 11.935),
    ],
  },
  {
    file: "vo/p5.mp3",
    dur: 13.5837,
    words: [
      W("Harga", 0, 0.372), W("bermula", 0.43, 0.871), W("dari", 0.94, 1.161),
      W("RM85", 1.242, 1.567), W("sebulan,", 1.637, 2.4), W("dengan", 3.553, 3.855),
      W("jagaan", 3.924, 4.412), W("lima", 4.516, 4.76), W("tahun", 4.818, 5.19),
      W("disertakan.", 5.248, 6.2), W("Dapat", 6.502, 6.85), W("diskaun", 6.896, 7.338),
      W("RM10", 7.419, 7.837), W("sebulan", 7.895, 8.754), W("bila", 9.056, 9.346),
      W("anda", 9.416, 9.694), W("langgan", 9.764, 10.089), W("dua", 10.159, 10.379),
      W("produk", 10.437, 10.786), W("LG", 10.948, 11.297), W("baharu,", 11.459, 12.121),
      W("untuk", 12.318, 12.643), W("enam", 12.713, 12.957), W("puluh", 13.003, 13.259),
      W("bulan", 13.317, 13.572), W("pertama.", 13.63, 14.489),
    ],
  },
  {
    file: "vo/p6.mp3",
    // dur is updated after trimming trailing silence from the file
    dur: 15.2555,
    words: [
      W("Ahli", 0, 0.348), W("baharu", 0.418, 0.894), W("dapat", 1.196, 1.556),
      W("baucar", 1.625, 2.032), W("sambutan", 2.078, 2.577), W("lima", 2.682, 2.972),
      W("peratus,", 3.03, 3.75), W("tambah", 3.947, 4.319), W("diskaun", 4.389, 4.841),
      W("ahli", 4.946, 5.213), W("tiga", 5.283, 5.538), W("peratus,", 5.596, 6.235),
      W("dan", 6.432, 6.629), W("penghantaran", 6.711, 7.407), W("percuma.", 7.477, 8.243),
      W("Langgan", 8.545, 9.009), W("sekarang", 9.091, 9.578), W("di", 9.648, 9.787),
      W("lg.com/my/lg-subscribe!", 9.892, 15.9),
    ],
  },
];

export const FPS = 30;
const PAD = 0.12; // seconds of air between scenes
export const SCENE_FRAMES = VO.map((v) => Math.round((v.dur + PAD) * FPS));
export const TOTAL_FRAMES = SCENE_FRAMES.reduce((a, b) => a + b, 0);
