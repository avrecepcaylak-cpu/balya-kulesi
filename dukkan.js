// Dükkân ekonomisi: ekrandan bağımsız, hem tarayıcıda hem Node'da çalışır.
(function () {
  const SAAT = 3600000, CAN_SAYISI = 3;
  const CAN_FIYAT = { 1: 5, 3: 12 }; // yonca

  const KOYUN = [
    { id: 'pamuk', ad: 'Pamuk', oz: 'Başlangıç koyunu, özelliği yok', fiyat: 0 },
    { id: 'kuzu', ad: 'Kuzu', oz: 'İlk 5 balya yavaş gelir', fiyat: 15 },
    { id: 'kara', ad: 'Kara koyun', oz: 'Karga balyayı itemez', fiyat: 25 },
    { id: 'suffolk', ad: 'Kara yüzlü', oz: 'Tam isabet payı daha geniş', fiyat: 35 },
    { id: 'merinos', ad: 'Merinos', oz: 'Buzda balya kaymaz', fiyat: 50 },
    { id: 'koc', ad: 'Dağ koçu', oz: 'Rüzgâr etkisi yarıya iner', fiyat: 70 },
    { id: 'gul', ad: 'Gül koyunu', oz: 'Bölümü ilk bitirişte +1 yonca', fiyat: 90 },
    { id: 'altin', ad: 'Altın koyun', oz: 'Bölüm başına 1 ıska affedilir', fiyat: 150 },
  ];

  const SUS = {
    bas: ['Başlık', [['hasir', 'Hasır şapka', 14], ['kovboy', 'Kovboy şapkası', 36], ['ciftci', 'Çiftçi kepi', 16], ['bere', 'Kış beresi', 18], ['parti', 'Parti külahı', 12], ['toka', 'Fiyonk toka', 8], ['cicek', 'Çiçek tacı', 24], ['silindir', 'Silindir şapka', 45], ['tac', 'Taç', 60], ['korsanS', 'Korsan şapkası', 42]]],
    goz: ['Gözlük', [['yuvarlak', 'Yuvarlak gözlük', 18], ['gunes', 'Güneş gözlüğü', 22], ['kalp', 'Kalp gözlük', 26], ['yildizg', 'Yıldız gözlük', 30], ['korsan', 'Korsan bandı', 20]]],
    boyun: ['Boyun', [['can', 'Çan', 8], ['atki', 'Atkı', 12], ['bandana', 'Bandana', 10], ['papyon', 'Papyon', 14], ['kolye', 'Çiçek kolye', 16], ['madalya', 'Madalya', 40]]],
    sirt: ['Sırt', [['battaniye', 'Ekose örtü', 20], ['heybe', 'Saman heybesi', 28], ['sutgugu', 'Süt güğümü', 32], ['pelerin', 'Kahraman pelerini', 48], ['kanat', 'Kelebek kanadı', 55], ['balonsus', 'Balon demeti', 38]]],
  };

  const YARDIMCI = [
    { id: 'keci', simge: '🐐', ad: 'Keçi', oz: 'Bir ıskayı kurtarır', fiyat: 5 },
    { id: 'genis', simge: '🌾', ad: 'Geniş balya', oz: 'Bölüme geniş başlar', fiyat: 6 },
    { id: 'yavas', simge: '🐢', ad: 'Ağır çekim', oz: 'İlk 10 balya yavaş', fiyat: 6 },
    { id: 'devam', simge: '↩️', ad: 'Devam et', oz: 'Kaybettiğin yerden', fiyat: 8 },
    { id: 'bayrak', simge: '🚩', ad: 'Ara kayıt', oz: '20 balyada bir kayıttan sürdür', fiyat: 5 },
    { id: 'merdiven', simge: '🪜', ad: 'Merdiven', oz: 'Kuleye 2 balya hazır', fiyat: 10 },
    { id: 'kalkan', simge: '🛡️', ad: 'Rüzgâr kalkanı', oz: 'Balya sürüklenmez', fiyat: 6 },
    { id: 'korkuluk', simge: '🎃', ad: 'Korkuluk', oz: 'Karga balyayı itemez', fiyat: 6 },
    { id: 'tuz', simge: '🧂', ad: 'Buz tuzu', oz: 'Balya kaymaz', fiyat: 4 },
    { id: 'bal', simge: '🍯', ad: 'Bal yapıştırıcı', oz: 'Bir kez kesilmeyi önler', fiyat: 9 },
    { id: 'sandik', simge: '🎁', ad: 'Sürpriz sandık', oz: 'Rastgele 2 yardımcı', fiyat: 14 },
  ];
  const CEPTE = YARDIMCI.map((y) => y.id).filter((id) => id !== 'sandik');

  // Gerçek para paketleri: ödeme bağlanana kadar yalnızca gösterilir.
  const PAKET = [
    { id: 'baslangic', ad: 'Başlangıç: 40 yonca + 3 keçi', yonca: 40, tl: 29.99, oz: 'Yalnızca bir kez', keci: 3, bir: true },
    { id: 'y30', ad: '30 yonca', yonca: 30, tl: 39.99, oz: 'Küçük kese' },
    { id: 'y100', ad: '100 yonca', yonca: 100, tl: 99.99, oz: '%25 daha avantajlı' },
    { id: 'y300', ad: '300 yonca', yonca: 300, tl: 249.99, oz: '%37 daha avantajlı' },
    { id: 'y750', ad: '750 yonca', yonca: 750, tl: 499.99, oz: '%50 daha avantajlı' },
  ];

  const susBul = (id) => {
    for (const [yuva, [, liste]] of Object.entries(SUS)) {
      const s = liste.find((x) => x[0] === id);
      if (s) return { yuva, id, ad: s[1], fiyat: s[2] };
    }
    return null;
  };

  const yeni = () => ({
    yonca: 10, can: CAN_SAYISI, bekle: 0,
    secili: 'pamuk', koyunlar: ['pamuk'], susler: [],
    takili: { bas: null, goz: null, boyun: null, sirt: null },
    cep: Object.fromEntries(CEPTE.map((id) => [id, 0])),
    sandikGunu: '', gift: false, alinan: [], aktarildi: false,
  });

  // Yıldızlar harcanmaz (yalnızca diyar kapısını açar); her şey yoncayla alınır.
  function ode(d, tutar) {
    if (d.yonca < tutar) return false;
    d.yonca -= tutar;
    return true;
  }

  // Sahip olunmayan koyunu satın alır; olanı seçer.
  function koyun(d, id) {
    const k = KOYUN.find((x) => x.id === id);
    if (!k) return false;
    if (!d.koyunlar.includes(id)) {
      if (!ode(d, k.fiyat)) return false;
      d.koyunlar.push(id);
    }
    d.secili = id;
    return true;
  }

  // Sahip olunmayanı alıp takar; takılıyı çıkarır.
  function sus(d, id) {
    const s = susBul(id);
    if (!s) return false;
    if (!d.susler.includes(id)) {
      if (!ode(d, s.fiyat)) return false;
      d.susler.push(id);
    } else if (d.takili[s.yuva] === id) {
      d.takili[s.yuva] = null;
      return true;
    }
    d.takili[s.yuva] = id;
    return true;
  }

  function yardimci(d, id, rng = Math.random) {
    const y = YARDIMCI.find((x) => x.id === id);
    if (!y || !ode(d, y.fiyat)) return false;
    if (id === 'sandik') for (let i = 0; i < 2; i++) d.cep[CEPTE[Math.floor(rng() * CEPTE.length)]] += 1;
    else d.cep[id] += 1;
    return true;
  }

  function kullan(d, id) {
    if (!d.cep[id]) return false;
    d.cep[id] -= 1;
    return true;
  }

  function canGuncelle(d, simdi) {
    if (d.bekle > simdi + SAAT) d.bekle = simdi + SAAT; // saat geri alınmış
    while (d.bekle && simdi >= d.bekle && d.can < CAN_SAYISI) {
      d.can += 1;
      d.bekle = d.can < CAN_SAYISI ? d.bekle + SAAT : 0;
    }
  }

  function canHarca(d, simdi) {
    canGuncelle(d, simdi);
    if (!d.can) return false;
    d.can -= 1;
    if (!d.bekle) d.bekle = simdi + SAAT;
    return true;
  }

  function canVer(d, adet) {
    d.can = Math.min(CAN_SAYISI, d.can + adet);
    if (d.can === CAN_SAYISI) d.bekle = 0;
  }

  function canAl(d, adet, simdi) {
    canGuncelle(d, simdi);
    const fiyat = CAN_FIYAT[adet];
    if (!fiyat || d.can + adet > CAN_SAYISI || !ode(d, fiyat)) return false;
    canVer(d, adet);
    return true;
  }

  // Bedava günlük sandık: 2 yonca. gun: 'YYYY-AA-GG'.
  function gunluk(d, gun) {
    if (gun <= d.sandikGunu) return null;
    d.sandikGunu = gun;
    d.yonca += 2;
    return { yonca: 2 };
  }

  function coz(ham) {
    let p;
    try { p = JSON.parse(ham); } catch (e) { p = null; }
    const d = yeni();
    if (!p || typeof p !== 'object') return d;
    const sayi = (n, yoksa) => (Number.isInteger(n) && n >= 0 ? n : yoksa);
    for (const k of ['yonca', 'bekle']) d[k] = sayi(p[k], k === 'yonca' && p[k] !== undefined ? 0 : d[k]);
    d.can = Math.min(sayi(p.can, CAN_SAYISI), CAN_SAYISI);
    if (Array.isArray(p.koyunlar)) d.koyunlar = KOYUN.map((k) => k.id).filter((id) => id === 'pamuk' || p.koyunlar.includes(id));
    if (d.koyunlar.includes(p.secili)) d.secili = p.secili;
    if (Array.isArray(p.susler)) d.susler = p.susler.filter(susBul);
    for (const yuva of Object.keys(d.takili)) {
      const id = p.takili && p.takili[yuva];
      if (d.susler.includes(id) && susBul(id).yuva === yuva) d.takili[yuva] = id;
    }
    for (const id of CEPTE) d.cep[id] = sayi(p.cep && p.cep[id], 0);
    if (p.items) for (const id of CEPTE) d.cep[id] += sayi(p.items[id], 0); // eski dükkân kaydı
    d.gift = p.gift === true;
    d.aktarildi = p.aktarildi === true;
    const alinan = p.items ? p.bought : p.alinan;
    if (Array.isArray(alinan)) d.alinan = alinan.filter((x) => typeof x === 'string');
    if (typeof p.sandikGunu === 'string') d.sandikGunu = p.sandikGunu;
    return d;
  }

  // Deneme satın alması: ödeme bağlanınca mağaza onayından sonra çağrılır.
  function paketAl(d, id) {
    const p = PAKET.find((x) => x.id === id);
    if (!p || (p.bir && d.alinan.includes(id))) return false;
    d.yonca += p.yonca;
    d.cep.keci += p.keci || 0;
    d.alinan.push(id);
    return true;
  }

  // Eski sürümde açılan hayvanlar ve alınan aksesuarlar yenilerine dönüşür (bir kez).
  const ESKI_KOYUN = { lamb: [10, 'kuzu'], black: [24, 'kara'], hat: [44, null], gold: [70, 'altin'] };
  const ESKI_SUS = { ribbon: 'papyon', bell: 'can', scarf: 'atki', glasses: 'yuvarlak', flowers: 'cicek', cowboy: 'kovboy', crown: 'tac' };
  function aktar(d, eski) {
    if (d.aktarildi) return;
    d.aktarildi = true;
    for (const [id, [esik, yeniId]] of Object.entries(ESKI_KOYUN)) {
      if (eski.stars < esik) continue;
      if (!yeniId) d.susler.push('hasir'); // şapkalı koyunun karşılığı
      else if (!d.koyunlar.includes(yeniId)) d.koyunlar.push(yeniId);
      if (eski.sheep === id && yeniId) d.secili = yeniId;
    }
    for (const id of eski.owned || []) if (ESKI_SUS[id] && !d.susler.includes(ESKI_SUS[id])) d.susler.push(ESKI_SUS[id]);
    for (const id of Object.values(eski.worn || {})) if (ESKI_SUS[id]) d.takili[susBul(ESKI_SUS[id]).yuva] = ESKI_SUS[id];
  }

  const api = { SAAT, CAN_SAYISI, CAN_FIYAT, KOYUN, SUS, YARDIMCI, PAKET, susBul, yeni, coz, koyun, sus, yardimci, kullan, canGuncelle, canHarca, canVer, canAl, gunluk, paketAl, aktar };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Dukkan = api;
})();
