// Voice-over timing: ElevenLabs "Aisyah - Relatable Gen Z Female" (OKXs3meiBjKES3o87ubz), KL Malay.
// public/vo/r*.mp3 = raw takes with long silences compressed and sped up (atempo 1.18).
export type Word = { w: string; s: number; e: number };
export type VoScene = { file: string; dur: number; words: Word[] };

const W = (w: string, s: number, e: number): Word => ({ w, s, e });

export const VO: VoScene[] = [
  {
    file: "vo/r1.mp3",
    dur: 4.415,
    words: [
      W("Korang", 0.0, 0.305), W("nak", 0.344, 0.433), W("aircond", 0.463, 0.787), W("LG,", 0.817, 1.267), W("tapi", 1.288, 1.544), W("tak", 1.584, 1.672), W("nak", 1.691, 1.8), W("keluar", 1.849, 2.075), W("duit", 2.115, 2.282), W("banyak", 2.312, 2.528), W("sekali", 2.557, 2.813), W("gus?", 2.852, 3.176), W("Meh,", 3.266, 3.541), W("dengar", 3.718, 3.965), W("sini!", 4.023, 4.374),
    ],
  },
  {
    file: "vo/r2.mp3",
    dur: 7.158,
    words: [
      W("LG", 0.0, 0.295), W("Subscribe", 0.403, 0.846), W("ni,", 0.886, 1.163), W("korang", 1.17, 1.435), W("dapat", 1.485, 1.701), W("aircond", 1.721, 2.144), W("Dual", 2.241, 2.586), W("Inverter,", 2.645, 3.224), W("siap", 3.294, 3.56), W("ada", 3.619, 3.727), W("Ionizer,", 3.796, 4.364), W("dan", 4.4, 4.509), W("boleh", 4.558, 4.803), W("control", 4.833, 5.148), W("guna", 5.198, 5.443), W("app", 5.503, 5.699), W("ThinQ.", 5.748, 6.299), W("Memang", 6.373, 6.697), W("senang!", 6.757, 7.129),
    ],
  },
  {
    file: "vo/r3.mp3",
    dur: 8.829,
    words: [
      W("Dual", 0.0, 0.265), W("Inverter", 0.335, 0.689), W("ni", 0.728, 0.984), W("pintar", 1.092, 1.505), W("tau.", 1.554, 1.875), W("Dia", 1.924, 2.151), W("laras", 2.2, 2.514), W("kuasa", 2.584, 2.879), W("kompresor", 2.918, 3.469), W("ikut", 3.617, 3.922), W("suhu", 3.961, 4.168), W("bilik,", 4.217, 4.5), W("jadi", 4.607, 4.892), W("lebih", 4.941, 5.148), W("jimat", 5.168, 5.463), W("tenaga.", 5.542, 6.105), W("Bilik", 6.166, 6.431), W("sejuk,", 6.48, 6.838), W("penggunaan", 6.858, 7.311), W("elektrik", 7.37, 7.773), W("pun", 7.783, 7.969), W("lebih", 8.019, 8.225), W("terkawal!", 8.255, 8.789),
    ],
  },
  {
    file: "vo/r4.mp3",
    dur: 10.057,
    words: [
      W("Ada", 0.0, 0.197), W("macam-macam", 0.236, 0.758), W("saiz", 0.826, 1.063), W("tau.", 1.112, 1.425), W("Dari", 1.481, 1.757), W("satu", 1.796, 1.983), W("kuasa", 2.022, 2.308), W("kuda,", 2.347, 2.81), W("sampai", 2.853, 3.188), W("dua", 3.218, 3.425), W("setengah", 3.474, 3.769), W("kuasa", 3.808, 4.064), W("kuda.", 4.103, 4.499), W("Ada", 4.543, 4.77), W("jugak", 4.819, 5.055), W("model", 5.085, 5.469), W("ARTCOOL", 5.547, 6.166), W("yang", 6.25, 6.427), W("design", 6.496, 6.85), W("cermin,", 6.889, 7.326), W("dengan", 7.412, 7.658), W("DUALCOOL", 7.697, 8.219), W("AI", 8.285, 8.659), W("yang", 8.688, 8.806), W("ada", 8.865, 9.151), W("Soft", 9.278, 9.574), W("Air", 9.623, 9.721), W("Mode.", 9.781, 10.006),
    ],
  },
  {
    file: "vo/r5.mp3",
    dur: 12.251,
    words: [
      W("Harga", 0.0, 0.344), W("start", 0.384, 0.679), W("dari", 0.758, 0.964), W("RM85", 1.014, 1.338), W("je", 1.417, 1.695), W("sebulan,", 2.627, 3.109), W("siap", 3.208, 3.503), W("dengan", 3.562, 3.748), W("jagaan", 3.788, 4.064), W("lima", 4.113, 4.309), W("tahun.", 4.349, 4.74), W("Lagi", 4.793, 5.069), W("best,", 5.118, 5.502), W("dapat", 5.63, 5.954), W("diskaun", 5.984, 6.466), W("RM10", 6.643, 7.047), W("sebulan", 7.066, 7.775), W("kalau", 7.853, 8.069), W("korang", 8.109, 8.394), W("langgan", 8.443, 8.709), W("dua", 8.758, 9.064), W("produk", 9.162, 9.467), W("LG", 9.516, 9.821), W("baru,", 10.07, 10.473), W("untuk", 10.512, 10.778), W("enam", 10.798, 11.063), W("puluh", 11.122, 11.378), W("bulan", 11.398, 11.624), W("pertama.", 11.673, 12.202),
    ],
  },
  {
    file: "vo/r6.mp3",
    dur: 13.688,
    words: [
      W("Ahli", 0.0, 0.275), W("baru", 0.325, 0.542), W("pun", 0.581, 0.886), W("dapat", 1.063, 1.358), W("baucar", 1.397, 1.908), W("sambutan", 1.997, 2.421), W("lima", 2.47, 2.686), W("peratus,", 2.726, 3.395), W("tambah", 3.408, 3.693), W("diskaun", 3.733, 4.235), W("ahli", 4.412, 4.648), W("tiga", 4.697, 4.933), W("peratus,", 4.972, 5.671), W("dengan", 5.77, 6.005), W("penghantaran", 6.045, 6.655), W("percuma.", 6.783, 7.345), W("Jom", 7.448, 7.674), W("langgan", 7.733, 8.018), W("sekarang", 8.067, 8.451), W("kat", 8.49, 8.678), W("lg.com/my/lg-subscribe!", 8.737, 10.8),
    ],
  },
];

export const FPS = 30;
export const PAD = 0.2;
export const SCENE_FRAMES = VO.map((v) => Math.round((v.dur + PAD) * FPS));
export const TOTAL_FRAMES = SCENE_FRAMES.reduce((a, b) => a + b, 0);
