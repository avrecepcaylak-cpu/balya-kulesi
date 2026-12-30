// Kurtarma Yolculuğu: bölümler, madalyalar ve kayıt. Ekrandan bağımsız.
(function () {
  // Harita: 6 bölge × 10 bölüm. Zorluk 60 bölüme yayılır; şans yok, her deneme aynı.
  // gold/heavy/balloon/clover/fast/zig/icy: kaçıncı balyaların özel olacağı. time: saniye.
  // wind: rüzgârın sürüklemesi, float: balonun savrulması, ice: buzlu balyanın kayması,
  // sway: kulenin en çok sallanması, balance: devrilmeden önceki en büyük eğiklik.
  const REGION = 10;
  const REGIONS = [
    ['Ağıl ve Çiftlik', [['Eski ağıl', '🐑 Çıngıraklı kuzu'], ['Yem teknesi', '🪣 Yem kovası'], ['Saman ambarı', '🐄 Buzağı'], ['Tavuk kümesi', '🐔 Gurk tavuk'], ['Kuyu başı', '🎈 Kaçan çan balonu'], ['Süt sağımhanesi', '🥛 Süt güğümü'], ['Traktör yolu', '🚜 Küçük traktör'], ['Elma bahçesi', '🫏 Sıpa'], ['Arpa tarlası', '🌾 Arpa çuvalı'], ['Çiftlik kapısı', '🐕 Çoban köpeği']]],
    ['Rüzgârlı Tepe', [['Yel değirmeni', '🥖 Köy ekmeği'], ['Lavanta yamacı', '🐝 Arı kraliçe'], ['Keçi patikası', '🐐 Oğlak'], ['Peynir mahzeni', '🧀 Tulum peyniri'], ['Uçurtma düzlüğü', '🪁 Uçurtma'], ['Kekik sırtı', '🍯 Bal küpü'], ['Çoban çeşmesi', '🏺 Ayran testisi'], ['Karga kayalığı', '🔔 Sürü çanı'], ['Yün yıkama deresi', '🧶 Yün yumağı'], ['Tepe ağılı', '🐏 Koç']]],
    ['Yağmurlu Vadi', [['Çamurlu geçit', '🐖 Domurcuk domuzcuk'], ['Sazlık göl', '🦆 Ördek ailesi'], ['Taş köprü', '🪿 Kaz sürüsü'], ['Çeltik tarlası', '🍚 Pirinç çuvalı'], ['Mandıra yolu', '🐃 Manda yavrusu'], ['Söğüt dibi', '🐸 Kurbağa dostu'], ['Alabalık çiftliği', '🐟 Yem torbası'], ['Sel kapağı', '🪜 Ahşap merdiven'], ['Mantar koruluğu', '🍄 Mantar sepeti'], ['Gökkuşağı sırtı', '🦢 Kuğu']]],
    ['Sonbahar Ormanı', [['Ceviz ağacı', '🌰 Ceviz çuvalı'], ['Balkabağı tarlası', '🎃 Balkabağı'], ['Bağ evi', '🍇 Üzüm küfesi'], ['Kestane yolu', '🐿️ Sincap'], ['Kuru yaprak patikası', '🦔 Kirpi'], ['Pekmez ocağı', '🫙 Pekmez kavanozu'], ['Oduncu kulübesi', '🪵 Kışlık odun'], ['At çiftliği', '🐎 Tay'], ['Hindi avlusu', '🦃 Hindi'], ['Orman sınırı', '🦌 Ceylan yavrusu']]],
    ['Karlı Yayla', [['Donmuş gölet', '🧊 Donan süt tankı'], ['Çam geçidi', '🐇 Kar tavşanı'], ['Yayla evi', '🧣 Yün atkı'], ['Kızak pisti', '🛷 Kızak'], ['Buzlu dere', '🐂 Öküz'], ['Kurt yamacı', '🐺 Yavru köpek'], ['Kışlık ahır', '🐑 İkiz kuzular'], ['Tipi vadisi', '🏮 Ahır feneri'], ['Kardan köy', '🥣 Sıcak çorba'], ['Zirve ağılı', '🦙 Alpaka']]],
    ['Yıldızlı Gece', [['Ay ışığı çayırı', '🐄 Sarıkız'], ['Baykuş ağacı', '🦉 Baykuş'], ['Kamp ateşi', '🎻 Çobanın kemanı'], ['Ateş böceği deresi', '🕯️ Gaz lambası'], ['Sessiz harman', '🌽 Mısır çuvalı'], ['Bekçi kulesi', '🔭 Dürbün'], ['Kervan yolu', '🐪 Deve yavrusu'], ['Panayır yeri', '🎪 Panayır kurdelesi'], ['Büyük hasat', '🏆 Altın çıngırak'], ['Özgürlük kapısı', '🐑 Bütün sürü']]],
  ];
  // Her diyar bir yeni balya getirir; öncekiler de sürer.
  const NEW_KINDS = [['fast'], ['heavy', 'karga'], ['gold', 'clover'], ['balloon'], ['zig'], ['icy']];
  const kindsOf = (r) => NEW_KINDS.slice(0, r + 1).reverse().flat(); // en yenisi ilk gelir

  function level(n) {
    const r = Math.floor((n - 1) / REGION), k = (n - 1) % REGION, d = (n - 1) / 59;
    const [name, prize] = REGIONS[r][1][k];
    const height = 15 + 3 * (n - 1);
    const lv = {
      n, region: r, height, name, prize, kind: 'normal', width: Math.round(178 - 28 * d), speed: Math.round(122 + 58 * d), ramp: 45 / height, // bölüm boyunca toplam +45 hız
      tol: Math.round(9 - 4 * d), time: 0, wind: 0, float: Math.round(20 + 12 * d), ice: 0, crow: false,
      sway: Math.round(4 + 20 * d), balance: Math.round(30 - 14 * d), perch: ['agac', 'direk', 'platform'][(n - 1) % 3],
      gold: [], heavy: [], balloon: [], clover: [], fast: [], zig: [], icy: [], karga: [],
      silver: Math.ceil(height * (0.36 + 0.06 * d)), goldAt: Math.ceil(height * (0.6 + 0.08 * d)),
    };
    // özel balyalar diyar ilerledikçe sıklaşır; ilk iki bölüm sadedir
    const kinds = n > 2 ? kindsOf(r) : [];
    const gap = Math.max(2, 6 - r - (k >= 5 ? 1 : 0));
    for (let at = 4, i = 0; kinds.length && at <= height; at += gap, i += 1) lv[kinds[i % kinds.length]].push(at);
    if (lv.icy.length) lv.ice = Math.round(8 + 6 * d);
    // hava ve diğer engeller de sırayla gelir
    if (r >= 1 && k % 2 === 1) lv.wind = Math.round(12 + 16 * d);
    if (r >= 3 && k % 3 === 1) lv.crow = true;
    if (r >= 1 && k === 5) { lv.time = Math.round(height * 2.8); lv.kind = 'time'; }
    if (k === 9) lv.kind = 'final';
    if (k === 5 && r % 2 === 1) { lv.width -= 25; lv.kind = 'narrow'; }
    return lv;
  }
  const LEVELS = Array.from({ length: REGIONS.length * REGION }, (_, i) => level(i + 1));
  const HELPER_FROM = 3, NEXT_GATE = 25;

  function parse(raw) {
    let p;
    try { p = JSON.parse(raw); } catch (e) { p = null; }
    const medals = LEVELS.map((_, i) => {
      const m = p && Array.isArray(p.medals) ? p.medals[i] : 0;
      return [1, 2, 3].includes(m) ? m : 0;
    });
    return { medals, paid: !!p && p.paid === true };
  }

  const regionStars = (j, r) => j.medals.slice(r * REGION, (r + 1) * REGION).reduce((sum, m) => sum + m, 0);
  // Yeni bölgenin kapısı: önceki bölge bitmiş ve o bölgede en az NEXT_GATE yıldız alınmış olmalı.
  const gateOpen = (j, r) => r === 0 || regionStars(j, r - 1) >= NEXT_GATE;
  const unlocked = (j, n) => n === 1 || (n > 1 && n <= LEVELS.length && j.medals[n - 2] > 0 && ((n - 1) % REGION !== 0 || gateOpen(j, (n - 1) / REGION)));

  // Sıradaki bölüm; hepsi bittiyse sonuncusu.
  function current(j) {
    const i = j.medals.findIndex((m) => !m);
    if (i < 0) return LEVELS.length;
    return unlocked(j, i + 1) ? i + 1 : i; // kapı kapalıysa önceki bölgede kalır
  }

  const starsFor = (def, perfects, helped) => (perfects >= def.goldAt && !helped ? 3 : perfects >= def.silver ? 2 : 1);
  const total = (j) => j.medals.reduce((sum, m) => sum + m, 0);

  // Dereceyi işler; kazanılan yoncayı döndürür: yalnızca bölümde ilk kez 3 yıldız alınca 1.
  function finish(j, n, stars) {
    const before = j.medals[n - 1];
    j.medals[n - 1] = Math.max(before, stars);
    return stars === 3 && before < 3 ? 1 : 0;
  }

  const api = { NEW_KINDS, LEVELS, REGION, REGIONS: REGIONS.map(([name]) => name), HELPER_FROM, NEXT_GATE, regionStars, gateOpen, parse, unlocked, current, starsFor, total, finish };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Journey = api;
})();
