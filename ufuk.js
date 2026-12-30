// Her bölümü farklılaştıran iki şey: ufuk çizgisindeki görünüm ve yükseldikçe geçen sürpriz misafirler.
(function () {
const { TAU, grad, top_, isik, elips, kutu, cizgi, sekil } = window.Cizim;
const W = 360, H = 720, EN = 420;
const zemin = (x, y, renk) => { x.fillStyle = renk; x.fillRect(-EN, y, W + EN * 2, H - y + 200); };
// sırt: verilen tepe noktalarını iki yana uzatıp altını doldurur
const sirt = (x, noktalar, renk) => sekil(x, [-EN, H, -EN, noktalar[1], ...noktalar, W + EN, noktalar[noktalar.length - 1], W + EN, H], renk);
const dalga = (x, y, gen, boy, faz, renk) => {
  x.fillStyle = renk; x.beginPath(); x.moveTo(-EN, H);
  for (let a = -EN; a <= W + EN; a += 12) x.lineTo(a, y + Math.sin(a / boy + faz) * gen);
  x.lineTo(W + EN, H); x.fill();
};
const beyaz = (x, a, c, g) => sekil(x, [a, c, a + g, c + g * 1.2, a + g * .35, c + g * .9, a, c + g * 1.4, a - g * .45, c + g * .9, a - g, c + g * 1.2], '#ffffff');
const cam_ = (x, a, b, o, r) => sekil(x, [a - 13 * o, b, a - 6 * o, b - 14 * o, a - 10 * o, b - 14 * o, a, b - 40 * o, a + 10 * o, b - 14 * o, a + 6 * o, b - 14 * o, a + 13 * o, b], r);

// r: paletin uzak renkleri [koyu, açık], t: saniye, ek: { kar, gece }
const TIPLER = {
  daglar(x, r, t, ek) {
    sirt(x, [-120, 360, 10, 440, 90, 330, 190, 450, 270, 345, 380, 430, 470, 350], r[1] + 'cc');
    sirt(x, [-60, 480, 70, 385, 130, 450, 215, 345, 300, 440, 400, 390], r[0]);
    [[70, 385], [215, 345], [400, 390]].forEach(([a, c]) => beyaz(x, a, c, 17));
  },
  tepeler(x, r, t, ek) {
    dalga(x, 395, 34, 70, 1, r[1]); dalga(x, 440, 26, 52, 3.6, r[0]);
    for (let i = 0; i < 9; i++) { const a = i * 52 - 30; elips(x, a, 452 + (i % 3) * 14, 22, 9, ek.kar ? '#ffffffaa' : ['#e8d06a88', '#8fc46a88', '#d99a5a88'][i % 3], (i % 2 ? .2 : -.2)); }
  },
  peribacasi(x, r, t, ek) {
    dalga(x, 450, 10, 60, 0, r[1]);
    [[20, 150, 30], [70, 95, 22], [118, 180, 34], [188, 80, 20], [250, 135, 30], [305, 200, 36], [365, 105, 24], [-55, 120, 28], [430, 150, 30]].forEach(([a, u, g], i) => {
      const taban = 495, tepe = taban - u;
      sekil(x, [a - g, taban, a - g * .55, tepe + 18, a, tepe, a + g * .55, tepe + 18, a + g, taban], ek.kar ? '#cdd8ea' : i % 2 ? '#e2b98c' : '#d4a478');
      sekil(x, [a - g * .62, tepe + 22, a, tepe - 8, a + g * .62, tepe + 22], ek.kar ? '#ffffff' : '#9a6a54');
      for (let j = 0; j < 3; j++) kutu(x, a - 4 + (j % 2) * 9 - 4, tepe + 36 + j * 22, 7, 11, 3, ek.gece ? '#ffd46a' : '#5a382c');
    });
  },
  deniz(x, r, t, ek) {
    zemin(x, 390, grad(x, 390, 500, ek.gece ? ['#3a5a8a', '#14284a'] : ek.kar ? ['#cfe6f6', '#7fb0d8'] : ['#7fd0e8', '#2f7fb8']));
    for (let i = 0; i < 24; i++) { const a = ((i * 67 + t * 9) % (W + 200)) - 100, b = 398 + (i * 23) % 92; cizgi(x, [a, b, a + 14, b], '#ffffff77', 1.6); }
    if (ek.kar) [[40, 424, 44], [215, 408, 28], [320, 446, 52]].forEach(([a, b, g]) => { sekil(x, [a - g, b, a - g * .4, b - g * .9, a, b - g * .55, a + g * .5, b - g * 1.1, a + g, b], '#ffffff'); sekil(x, [a, b - g * .55, a + g * .5, b - g * 1.1, a + g, b], '#bcd8f0'); });
    else {
      elips(x, 232, 396, 62, 16, '#5f9a5a'); kutu(x, 245, 340, 14, 46, 3, '#fdfaf0'); kutu(x, 245, 354, 14, 9, 0, '#d8483a'); kutu(x, 245, 372, 14, 9, 0, '#d8483a'); kutu(x, 242, 330, 20, 12, 3, '#ffd25e');
      const a = ((t * 8) % (W + 160)) - 80;
      sekil(x, [a - 30, 440, a + 30, 440, a + 18, 454, a - 18, 454], '#8a4a2a'); cizgi(x, [a, 440, a, 386], '#5a3a20', 2.4); sekil(x, [a + 3, 388, a + 30, 432, a + 3, 432], '#ffffff'); sekil(x, [a - 3, 398, a - 24, 432, a - 3, 432], '#ffd9a0');
    }
  },
  gol(x, r, t, ek) {
    sirt(x, [-40, 420, 90, 300, 180, 420, 260, 330, 400, 420], r[0]); beyaz(x, 90, 300, 20); beyaz(x, 260, 330, 15);
    zemin(x, 420, grad(x, 420, 500, ek.kar ? ['#e8f4ff', '#a8ccec'] : ['#a8e0f0', '#4a98c8']));
    x.globalAlpha = .35; sekil(x, [-10, 422, 90, 494, 165, 422], r[0]); sekil(x, [195, 422, 260, 480, 330, 422], r[0]); x.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const b = 430 + i * 8; cizgi(x, [30 + (i * 83) % 260, b, 70 + (i * 83) % 260 + Math.sin(t + i) * 6, b], '#ffffffaa', 1.4); }
  },
  ormansirti(x, r, t, ek) {
    [[395, r[1], .9, 0], [432, r[0], 1.25, 13], [470, ek.kar ? '#5a7a9a' : '#2f5a44', 1.5, 7]].forEach(([y, renk, o, kay]) => {
      zemin(x, y + 6, renk);
      for (let a = -130 + kay; a < W + 130; a += 19 * o) cam_(x, a, y + 10 + Math.sin(a) * 6, o * (.8 + Math.abs(Math.sin(a * 3)) * .5), renk);
    });
  },
  volkan(x, r, t, ek) {
    sirt(x, [-80, 450, 0, 410, 80, 470, 300, 470, 390, 400], r[1]);
    sekil(x, [40, 500, 158, 300, 212, 300, 330, 500], ek.kar ? '#8a9ab8' : '#6a4a52');
    sekil(x, [158, 300, 212, 300, 222, 318, 204, 312, 196, 352, 186, 314, 170, 330, 166, 310, 148, 318], ek.kar ? '#ffffff' : '#ff7a2a');
    isik(x, 185, 298, 46, ek.kar ? '#ffffff55' : '#ff9a3c88');
    for (let i = 0; i < 6; i++) { const p = (t * .16 + i / 6) % 1; x.globalAlpha = (1 - p) * .7; elips(x, 185 + Math.sin(p * 5 + i) * 14 + p * 46, 292 - p * 130, 9 + p * 24, 8 + p * 18, '#d8d0d8'); }
    x.globalAlpha = 1;
  },
  kanyon(x, r, t, ek) {
    const masa = (a, g, tepe, renk) => { sekil(x, [a - g - 14, 505, a - g, tepe + 12, a - g + 6, tepe, a + g - 6, tepe, a + g, tepe + 12, a + g + 14, 505], renk); for (let y = tepe + 26; y < 490; y += 24) cizgi(x, [a - g - 4, y, a + g + 4, y], ek.kar ? '#ffffffcc' : '#ffffff33', 4); if (ek.kar) kutu(x, a - g, tepe - 4, g * 2, 9, 4, '#ffffff'); };
    masa(-70, 44, 385, '#c4825a'); masa(65, 52, 345, ek.kar ? '#8a86a8' : '#b4643c'); masa(198, 22, 300, ek.kar ? '#9a96b8' : '#c87a4a'); masa(300, 48, 370, ek.kar ? '#8a86a8' : '#a85a38'); masa(430, 40, 340, '#b4643c');
  },
  kasaba(x, r, t, ek) {
    dalga(x, 445, 12, 80, 2, r[1]);
    for (let i = 0; i < 17; i++) {
      const a = -110 + i * 36, u = 40 + (i * 29) % 58, b = 492;
      kutu(x, a, b - u, 30, u, 2, ['#e8d4b8', '#d8a890', '#c8c0d8', '#f0e4c8'][i % 4]);
      sekil(x, [a - 4, b - u, a + 15, b - u - 18, a + 34, b - u], ek.kar ? '#ffffff' : ['#a8483a', '#8a5a7a', '#c0623a'][i % 3]);
      for (let y = b - u + 9; y < b - 8; y += 18) { kutu(x, a + 6, y, 6, 8, 1, ek.gece ? '#ffd46a' : '#5a6a8a'); kutu(x, a + 18, y, 6, 8, 1, ek.gece && i % 2 ? '#ffd46a' : '#5a6a8a'); }
    }
    kutu(x, 232, 326, 34, 130, 3, '#d8c0a0'); sekil(x, [228, 328, 249, 286, 270, 328], '#3f6a8a'); elips(x, 249, 352, 11, 11, '#fffbe8'); cizgi(x, [249, 352, 249, 344], '#3a2a1a', 2); cizgi(x, [249, 352, 255, 354], '#3a2a1a', 2);
  },
  selale(x, r, t, ek) {
    sirt(x, [-90, 340, 10, 320, 60, 350, 120, 345, 128, 470], r[0]);
    sirt(x, [232, 470, 240, 312, 300, 300, 360, 330, 450, 320], r[0]);
    sekil(x, [128, 362, 232, 362, 244, 500, 116, 500], ek.kar ? '#d8ecff' : '#8fd0ee');
    for (let i = 0; i < 26; i++) { const a = 132 + (i * 37) % 96, b = 364 + ((i * 53 + t * 90) % 120); cizgi(x, [a, b, a, b + 12], '#ffffffcc', 2); }
    for (let i = 0; i < 7; i++) elips(x, 122 + i * 20, 486 + Math.sin(t * 3 + i) * 3, 18, 11, '#ffffffbb');
    if (!ek.kar) [[20, 322], [70, 350], [300, 302], [345, 322]].forEach(([a, b]) => cam_(x, a, b + 4, 1, '#3f7a4a'));
  },
  sato(x, r, t, ek) {
    dalga(x, 438, 14, 70, 0, r[1]);
    sekil(x, [40, 505, 82, 462, 112, 428, 140, 406, 188, 398, 236, 406, 266, 430, 298, 464, 344, 505], r[0]);
    const tas = ek.gece ? '#8a86a8' : '#e0d6c4', cati = ek.kar ? '#ffffff' : '#7a4a8a';
    kutu(x, 148, 356, 82, 50, 2, tas); for (let a = 148; a < 228; a += 16) kutu(x, a, 348, 9, 10, 1, tas);
    [[136, 330, 24], [218, 316, 26], [174, 292, 30]].forEach(([a, y, g], i) => { kutu(x, a, y, g, 406 - y, 2, tas); sekil(x, [a - 5, y, a + g / 2, y - 38, a + g + 5, y], cati); kutu(x, a + g / 2 - 3, y + 14, 6, 11, 3, ek.gece ? '#ffd46a' : '#5a4a6a'); const s = Math.sin(t * 4 + i) * 3; cizgi(x, [a + g / 2, y - 38, a + g / 2, y - 52], '#5a3a20', 1.5); sekil(x, [a + g / 2, y - 52, a + g / 2 + 14, y - 49 + s, a + g / 2, y - 44], '#e4574c'); });
    kutu(x, 178, 380, 22, 26, 10, '#5a3a20');
  },
  colkum(x, r, t, ek) {
    dalga(x, 408, 30, 85, .5, ek.gece ? '#8a7aa0' : '#f0d090'); dalga(x, 452, 24, 66, 3, ek.gece ? '#6a5a82' : '#d8ac68');
    [[52, 440, 1], [300, 410, .8]].forEach(([a, b, o]) => { x.save(); x.translate(a, b); x.scale(o, o); cizgi(x, [0, 0, 8, -34, 6, -70], '#7a5030', 7); [[-34, -60], [-24, -92], [6, -104], [36, -90], [44, -58]].forEach(([c, d]) => sekil(x, [6, -70, (6 + c) / 2 - 4, d - 4, c, d, (6 + c) / 2 + 6, d + 12], '#3f7a5a')); x.restore(); });
    sekil(x, [150, 450, 196, 362, 242, 450], ek.gece ? '#a890b0' : '#e0b060'); sekil(x, [196, 362, 242, 450, 210, 450], '#00000022');
  },
  baglar(x, r, t, ek) {
    dalga(x, 388, 22, 75, 2.2, r[1]);
    for (let i = 0; i < 7; i++) dalga(x, 418 + i * 13, 16, 58, i * .18, ek.kar ? (i % 2 ? '#f4f8ff' : '#c8d8ee') : i % 2 ? '#8aa848' : '#c8b060');
    [[64, 442], [244, 420]].forEach(([a, b]) => { kutu(x, a, b - 26, 34, 26, 2, '#f4ead4'); sekil(x, [a - 5, b - 25, a + 17, b - 44, a + 39, b - 25], '#b0503a'); });
  },
  cicek(x, r, t, ek) {
    dalga(x, 405, 8, 90, 0, r[1]); zemin(x, 420, '#7aa848');
    const renk = ['#e4574c', '#ffd25e', '#b06ae0', '#ff8fb0', '#ffffff', '#ff9a3c'];
    for (let i = -9; i < 10; i++) sekil(x, [180 + i * 7, 420, 180 + i * 7 + 6, 420, 180 + i * 68 + 44, 520, 180 + i * 68, 520], ek.kar ? (i % 2 ? '#ffffff' : '#bcd4f0') : renk[(i + 12) % renk.length]);
  },
  kemer(x, r, t, ek) {
    dalga(x, 452, 14, 65, 1.4, r[1]);
    const tas = ek.gece ? '#8a86a8' : '#c8ac88';
    kutu(x, -EN, 368, W + EN * 2, 22, 0, tas);
    for (let a = -EN; a < W + EN; a += 74) { kutu(x, a, 388, 16, 110, 0, tas); x.strokeStyle = tas; x.lineWidth = 9; x.beginPath(); x.arc(a + 45, 420, 30, Math.PI, TAU); x.stroke(); }
    const bas = ((t * 34) % (W + 420)) - 200; // tren
    for (let i = 0; i < 4; i++) { const a = bas - i * 44; kutu(x, a, 342, 40, 23, 5, i ? '#3f7ac0' : '#d8483a'); for (let j = 0; j < 3; j++) kutu(x, a + 6 + j * 11, 347, 7, 8, 2, '#fff6c8'); elips(x, a + 9, 366, 5, 5, '#2a2a30'); elips(x, a + 31, 366, 5, 5, '#2a2a30'); }
    kutu(x, bas + 26, 328, 8, 15, 2, '#444'); for (let i = 0; i < 3; i++) elips(x, bas + 24 - i * 17, 318 - i * 7, 8 + i * 3, 7 + i * 2, '#ffffffaa');
  },
  turbin(x, r, t, ek) {
    dalga(x, 420, 30, 80, 4, r[1]); dalga(x, 468, 18, 55, 1, r[0]);
    [[28, 300, 1], [118, 350, .7], [238, 282, 1.1], [330, 362, .65]].forEach(([a, b, o], i) => {
      sekil(x, [a - 4 * o, 480, a - 1.6 * o, b, a + 1.6 * o, b, a + 4 * o, 480], '#f4f6fa');
      x.save(); x.translate(a, b); x.rotate(t * 1.1 + i); for (let k = 0; k < 3; k++) { x.rotate(TAU / 3); sekil(x, [0, -3 * o, 56 * o, -1, 56 * o, 1, 6 * o, 7 * o], '#ffffff'); } x.restore(); elips(x, a, b, 4 * o, 4 * o, '#c0c8d4');
    });
  },
  devagac(x, r, t, ek) {
    dalga(x, 440, 20, 70, 5, r[1]);
    sekil(x, [150, 505, 166, 420, 160, 368, 182, 392, 198, 356, 200, 420, 224, 505], '#6a4428');
    const yap = ek.kar ? ['#ffffff', '#a8c0e0'] : ek.gece ? ['#4a8a78', '#1c4438'] : ['#9ad46a', '#3f7a34'];
    [[110, 372, 46], [255, 366, 50], [140, 318, 52], [225, 308, 55], [182, 276, 58], [182, 350, 52]].forEach(([a, b, g]) => top_(x, a + Math.sin(t + a) * 1.5, b, g, ...yap));
    if (!ek.kar) [[130, 330], [200, 290], [250, 350], [170, 366], [222, 332]].forEach(([a, b]) => elips(x, a, b, 6, 6, '#ffd23f'));
  },
  adalar(x, r, t, ek) {
    dalga(x, 462, 12, 60, 2, r[1]);
    [[58, 372, 1], [220, 312, 1.2], [336, 398, .75], [-60, 320, .8]].forEach(([a, b, o], i) => {
      const y = b + Math.sin(t * .9 + i * 2) * 7;
      x.save(); x.translate(a, y); x.scale(o, o); sekil(x, [-44, 0, -24, 26, -8, 22, 2, 50, 14, 22, 30, 28, 46, 0], '#8a6a5a'); elips(x, 0, 0, 46, 10, ek.kar ? '#ffffff' : '#7ab85a'); cam_(x, -18, -2, 1, '#2f6a50'); cam_(x, 16, -1, .75, '#3f8060'); cizgi(x, [32, 4, 32, 58 + Math.sin(t * 3 + i) * 4], '#bfe8ffaa', 3); x.restore();
    });
  },
  kayakemeri(x, r, t, ek) {
    dalga(x, 455, 12, 75, 0, r[1]);
    const tas = ek.kar ? '#8a96b8' : ek.gece ? '#5a4a6a' : '#b8704c';
    sekil(x, [72, 505, 88, 380, 118, 322, 178, 300, 246, 316, 288, 372, 306, 505, 254, 505, 244, 420, 218, 372, 180, 360, 144, 378, 128, 430, 120, 505], tas);
    cizgi(x, [96, 376, 126, 334, 182, 314, 240, 330, 276, 374], ek.kar ? '#ffffff' : '#ffffff44', 8);
    sekil(x, [-70, 505, -40, 392, 6, 388, 30, 505], tas); sekil(x, [352, 505, 372, 410, 412, 404, 440, 505], tas);
  },
};

// Her diyarda 10 bölümün 10'u da farklı; art arda gelen iki bölüm aynı olmaz.
const SIRA = [
  'tepeler', 'daglar', 'baglar', 'cicek', 'kasaba', 'gol', 'ormansirti', 'turbin', 'peribacasi', 'sato',
  'turbin', 'kanyon', 'tepeler', 'kemer', 'deniz', 'cicek', 'volkan', 'peribacasi', 'daglar', 'kayakemeri',
  'selale', 'gol', 'ormansirti', 'kemer', 'devagac', 'deniz', 'tepeler', 'sato', 'baglar', 'kayakemeri',
  'devagac', 'baglar', 'peribacasi', 'selale', 'kasaba', 'kanyon', 'daglar', 'gol', 'sato', 'ormansirti',
  'deniz', 'daglar', 'ormansirti', 'sato', 'gol', 'kasaba', 'devagac', 'kanyon', 'volkan', 'kemer',
  'kasaba', 'deniz', 'peribacasi', 'adalar', 'sato', 'volkan', 'gol', 'colkum', 'turbin', 'kayakemeri',
];
const ciz = (x, n, renk, t, ek = {}) => TIPLER[SIRA[n - 1]](x, renk, t, ek);

// ---- sürpriz misafirler: p 0'dan 1'e giderken gökten geçer ----
const gecis = (p) => -90 + p * (W + 180);
const minikKoyun = (x, a, b) => { elips(x, a, b, 13, 10, '#ffffff'); elips(x, a + 11, b - 6, 7, 6, '#4a3228'); elips(x, a + 13, b - 7, 1.4, 1.4, '#ffffff'); [-6, 2].forEach((d) => cizgi(x, [a + d, b + 8, a + d, b + 15], '#3a2618', 3)); };
const SURPRIZLER = [
  { ad: '🕊️ Leylek sürüsü geçiyor!', ciz(x, p, t) { [[0, 0], [-34, 22], [-30, -24], [-68, 40], [-62, -46]].forEach(([dx, dy], i) => { const a = gecis(p) + dx, b = 190 + dy, f = Math.sin(t * 8 + i) * 11; elips(x, a, b, 12, 5, '#ffffff'); sekil(x, [a - 6, b - 2, a - 2, b - 16 - f, a + 7, b - 2], '#ffffff'); sekil(x, [a - 2, b - 16 - f, a + 1, b - 9 - f / 2, a - 7, b - 6], '#2a2a30'); cizgi(x, [a + 10, b - 2, a + 17, b - 6], '#ffffff', 3); cizgi(x, [a + 17, b - 6, a + 26, b - 5], '#e8702a', 2.4); cizgi(x, [a - 11, b + 1, a - 22, b + 3], '#e8702a', 1.6); }); } },
  { ad: '🎈 Balon şenliği!', ciz(x, p) { [['#e4574c', 40, 0, 1], ['#5ab4f0', 150, 90, .75], ['#ffd23f', 268, 40, .9], ['#8fdd6a', 325, 150, .6]].forEach(([r, a, gec, o]) => { const b = 700 - p * 820 + gec; x.save(); x.translate(a, b); x.scale(o, o); elips(x, 0, 0, 28, 34, r); elips(x, 0, 0, 13, 34, '#ffffffaa'); cizgi(x, [-16, 27, -8, 48], '#6b4a2c', 1.4); cizgi(x, [16, 27, 8, 48], '#6b4a2c', 1.4); kutu(x, -10, 47, 20, 14, 4, '#8c5a32'); x.restore(); }); } },
  { ad: '🪂 Paraşütlü koyun!', ciz(x, p, t) { const a = 60 + p * 210 + Math.sin(t * 2) * 18, b = 40 + p * 420; sekil(x, [a - 34, b, a - 24, b - 24, a, b - 32, a + 24, b - 24, a + 34, b, a + 17, b - 7, a, b, a - 17, b - 7], '#e4574c'); sekil(x, [a - 11, b - 3, a, b - 32, a + 11, b - 3], '#ffffff'); [-32, -12, 12, 32].forEach((d) => cizgi(x, [a + d, b - 3, a, b + 30], '#5a4a3a', 1)); minikKoyun(x, a, b + 36); } },
  { ad: '🛸 Uçan daire ineği ışınlıyor!', ciz(x, p, t) { const a = p < .35 ? -60 + p / .35 * 240 : p > .7 ? 180 + (p - .7) / .3 * 260 : 180, b = 170 + Math.sin(t * 5) * 4; if (p >= .35 && p <= .7) { const u = (p - .35) / .35; x.globalAlpha = .45; sekil(x, [a - 12, b + 8, a + 12, b + 8, a + 44, b + 190, a - 44, b + 190], '#d8fff0'); x.globalAlpha = 1; const y = b + 180 - u * 160; elips(x, a, y, 16, 10, '#ffffff'); elips(x, a + 5, y - 2, 6, 5, '#2a2a30'); elips(x, a + 15, y - 7, 7, 6, '#ffffff'); [-8, 6].forEach((d) => cizgi(x, [a + d, y + 8, a + d, y + 16], '#3a3a40', 3)); } elips(x, a, b - 9, 19, 15, '#9ae8ffcc'); elips(x, a, b, 46, 13, '#b0b8c8'); elips(x, a, b + 4, 30, 7, '#7a8298'); for (let i = -2; i <= 2; i++) elips(x, a + i * 17, b + 1, 3, 3, (i + Math.floor(t * 6)) % 2 ? '#ffd23f' : '#ff6a8a'); } },
  { ad: '✈️ Gökten bir haber var!', ciz(x, p, t) { const a = -200 + p * (W + 420), b = 165 + Math.sin(t * 2) * 6; kutu(x, a - 128, b - 13, 98, 26, 5, '#fff6c8'); x.fillStyle = '#7a3a1a'; x.font = 'bold 13px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('DEVAM ET!', a - 79, b + 5); cizgi(x, [a - 30, b, a - 4, b], '#5a4a3a', 1.2); elips(x, a + 18, b, 27, 10, '#e4574c'); sekil(x, [a + 12, b - 2, a + 28, b - 2, a + 16, b + 22, a + 6, b + 22], '#b8362f'); sekil(x, [a - 8, b - 2, a - 14, b - 20, a + 4, b - 3], '#b8362f'); elips(x, a + 30, b - 6, 7, 5, '#bfe4ff'); elips(x, a + 46, b, 2.4, 13 * Math.abs(Math.sin(t * 25)) + 3, '#5a5a66'); } },
  { ad: '🌠 Kayan yıldızlar! Dilek tut', ciz(x, p) { [[0, 320, 90], [.22, 210, 160], [.45, 355, 190]].forEach(([g, a, b]) => { const u = (p - g) / .5; if (u < 0 || u > 1) return; const px = a - u * 260, py = b + u * 150; cizgi(x, [px + 56, py - 32, px, py], '#fff6b055', 6); cizgi(x, [px + 26, py - 15, px, py], '#fffbe0', 3); isik(x, px, py, 16, '#fff6b0cc'); elips(x, px, py, 4, 4, '#ffffff'); }); } },
  { ad: '🎆 Havai fişek gösterisi!', ciz(x, p) { [[.02, 80, 190, '#ff6a8a'], [.2, 270, 150, '#ffd23f'], [.4, 170, 240, '#6ae8ff'], [.58, 60, 130, '#8fff7a'], [.72, 290, 230, '#d89aff']].forEach(([g, a, b, r]) => { const u = (p - g) / .24; if (u < 0 || u > 1) return; x.globalAlpha = 1 - u * u; for (let i = 0; i < 16; i++) { const y = i / 16 * TAU, m = 12 + u * 52, n = m * .62; cizgi(x, [a + Math.cos(y) * n, b + Math.sin(y) * n + u * u * 26, a + Math.cos(y) * m, b + Math.sin(y) * m + u * u * 26], r, 3); } x.globalAlpha = 1; }); } },
  { ad: '🐷 Domuzlar uçuyor!?', ciz(x, p, t) { [[0, 205, 1], [-74, 160, .75], [-130, 232, .6]].forEach(([dx, b0, o], i) => { x.save(); x.translate(gecis(p) + dx, b0 + Math.sin(t * 3 + i) * 12); x.scale(o, o); const f = Math.sin(t * 11 + i) * 9; sekil(x, [-6, -8, -24, -26 - f, -10, -24 - f / 2, -4, -30 - f, 6, -10], '#ffffff'); elips(x, 0, 0, 20, 14, '#ffb0c0'); elips(x, 17, -5, 11, 10, '#ffc0cc'); elips(x, 26, -3, 5, 4, '#e8788a'); elips(x, 19, -9, 1.8, 1.8, '#2a1a1a'); sekil(x, [10, -12, 13, -22, 18, -13], '#e8788a'); [-10, 2].forEach((d) => cizgi(x, [d, 12, d, 19], '#e8788a', 4)); x.restore(); }); } },
  { ad: '🪁 Uçurtma bayramı!', ciz(x, p, t) { [[0, 190, '#e4574c'], [-110, 130, '#5ab4f0'], [-60, 260, '#ffd23f']].forEach(([dx, b0, r], i) => { const a = gecis(p) + dx, b = b0 + Math.sin(t * 2.4 + i * 2) * 16; sekil(x, [a, b - 27, a + 18, b, a, b + 27, a - 18, b], r); cizgi(x, [a, b - 27, a, b + 27], '#ffffffaa', 1.2); cizgi(x, [a - 18, b, a + 18, b], '#ffffffaa', 1.2); for (let k = 1; k <= 4; k++) { const c = a - k * 5 + Math.sin(t * 6 + k) * 6, d = b + 27 + k * 13; sekil(x, [c - 6, d - 4, c + 6, d + 4, c + 6, d - 4, c - 6, d + 4], ['#8fdd6a', '#ff8fb0'][k % 2]); } }); } },
  { ad: '🌈 Çifte gökkuşağı!', ciz(x, p) { x.globalAlpha = Math.min(1, p * 4, (1 - p) * 4) * .85; [[230, 9], [300, 5]].forEach(([r0, g]) => ['#ff6a5a', '#ffab4a', '#ffe25a', '#7fd66a', '#5ab4f0', '#9a7ae8'].forEach((r, i) => { x.strokeStyle = r; x.lineWidth = g; x.beginPath(); x.arc(180, 430, r0 - i * g, Math.PI * 1.06, Math.PI * 1.94); x.stroke(); })); x.globalAlpha = 1; } },
  { ad: '🦋 Kelebek bulutu!', ciz(x, p, t) { for (let i = 0; i < 18; i++) { const a = gecis(p) - (i * 37) % 150, b = 130 + (i * 61) % 250 + Math.sin(t * 3 + i) * 14, f = Math.abs(Math.sin(t * 12 + i)) * 7 + 1.5, r = ['#ff8fb0', '#ffd23f', '#8fc8ff', '#c89aff', '#ff9a5a'][i % 5]; elips(x, a - f * .7, b, f, 6, r, .5); elips(x, a + f * .7, b, f, 6, r, -.5); cizgi(x, [a, b - 5, a, b + 5], '#3a2408', 1.6); } } },
  { ad: '🦅 Kartal süzülüyor!', ciz(x, p, t) { const a = gecis(p), b = 210 + Math.sin(p * 7) * 60, f = Math.sin(t * 3) * 9; sekil(x, [a, b - 6, a - 46, b - 18 - f, a - 62, b - 14 - f, a - 40, b - 6 - f / 2, a - 10, b + 4], '#5a3a22'); sekil(x, [a, b - 6, a + 46, b - 18 - f, a + 62, b - 14 - f, a + 40, b - 6 - f / 2, a + 10, b + 4], '#5a3a22'); elips(x, a, b + 1, 11, 8, '#4a2e1a'); elips(x, a + 10, b - 4, 6.5, 6, '#ffffff'); sekil(x, [a + 15, b - 5, a + 23, b - 2, a + 15, b - 1], '#f0b030'); } },
];
// Art arda bölümlerde farklı misafir gelir.
const surprizSec = (n) => (n * 5) % SURPRIZLER.length;

window.Ufuk = { TIPLER, SIRA, ciz, SURPRIZLER, surprizSec };
})();
