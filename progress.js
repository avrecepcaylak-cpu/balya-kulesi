// Görevler, yıldızlar ve koyun koleksiyonu: ekrandan bağımsız, cihazda saklanır.
(function () {
  // Hayvanlar toplam kazanılan yıldızla sırayla açılır; keçiler koyunlardan sonra gelir.
  const ANIMALS = [
    { id: 'white', kind: 'sheep', name: 'Beyaz', stars: 0 },
    { id: 'lamb', kind: 'sheep', name: 'Kuzu', stars: 10 },
    { id: 'black', kind: 'sheep', name: 'Kara koyun', stars: 24 },
    { id: 'hat', kind: 'sheep', name: 'Şapkalı koyun', stars: 44 },
    { id: 'gold', kind: 'sheep', name: 'Altın koyun', stars: 70 },
    { id: 'goat', kind: 'goat', name: 'Keçi', stars: 100 },
    { id: 'goatBlack', kind: 'goat', name: 'Kara keçi', stars: 140 },
    { id: 'goatSpot', kind: 'goat', name: 'Benekli keçi', stars: 190 },
    { id: 'goatGold', kind: 'goat', name: 'Altın keçi', stars: 250 },
  ];

  // Aksesuarlar yıldız harcanarak alınır; her bölgede (boyun, göz, baş) biri takılır.
  const ACCESSORIES = [
    { id: 'ribbon', slot: 'neck', name: 'Kurdele', price: 4 },
    { id: 'bell', slot: 'neck', name: 'Çan', price: 8 },
    { id: 'scarf', slot: 'neck', name: 'Atkı', price: 12 },
    { id: 'glasses', slot: 'eyes', name: 'Gözlük', price: 18 },
    { id: 'flowers', slot: 'head', name: 'Çiçek tacı', price: 24 },
    { id: 'cowboy', slot: 'head', name: 'Kovboy şapkası', price: 36 },
    { id: 'crown', slot: 'head', name: 'Taç', price: 60 },
  ];
  const item = (id) => ACCESSORIES.find((a) => a.id === id);
  const bare = () => ({ neck: null, eyes: null, head: null });

  const newProgress = () => ({
    stars: 0, sheep: 'white',
    daily: { day: '', have: 0, done: false }, login: { day: '', run: 0 },
    spent: 0, bought: 0, owned: [], worn: bare(),
  });

  // ---- günün görevi: her gün tek görev ----
  const GOALS = {
    bales: { key: 'runBales', target: (n) => 20 + (n % 4) * 5, text: (t) => `Tek turda ${t} balya diz` },
    score: { key: 'score', target: (n) => 25 + (n % 4) * 5, text: (t) => `Tek turda ${t} puan yap` },
    perfects: { key: 'runPerfects', target: (n) => 5 + (n % 4), text: (t) => `Tek turda ${t} tam isabet yap` },
    gold: { key: 'runGold', target: (n) => 1 + (n % 3), text: (t) => `Tek turda ${t} altın balya yerleştir` },
  };
  const dayNumber = (day) => Math.round(Date.parse(day + 'T00:00:00Z') / 864e5);

  function goal(day) {
    const n = dayNumber(day), type = Object.keys(GOALS)[n % 4], target = GOALS[type].target(Math.floor(n / 4));
    return { type, target, text: GOALS[type].text(target) };
  }

  function today(p, day) {
    if (p.daily.day !== day) p.daily = { day, have: 0, done: false };
    return p.daily;
  }

  // Görev ilk kez tamamlandığında true döner ve 1 yıldız verir.
  function recordDaily(p, day, run) {
    const state = today(p, day), g = goal(day);
    state.have = Math.max(state.have, run[GOALS[g.type].key]);
    if (state.done || state.have < g.target) return false;
    state.done = true;
    p.stars += 1;
    return true;
  }

  // Günün ilk girişi 1 yıldız, üst üste her 7. gün 3 yıldız daha verir. Kazanılanı döndürür.
  function visit(p, day) {
    const last = p.login.day;
    if (last && dayNumber(day) <= dayNumber(last)) return 0; // aynı gün ya da geri alınmış saat
    const run = last && dayNumber(day) - dayNumber(last) === 1 ? p.login.run + 1 : 1;
    const gain = run % 7 === 0 ? 4 : 1;
    p.login = { day, run };
    p.stars += gain;
    return gain;
  }

  const unlocked = (p, id) => ANIMALS.some((s) => s.id === id && p.stars >= s.stars);

  function choose(p, id) {
    if (!unlocked(p, id)) return false;
    p.sheep = id;
    return true;
  }

  // stars: kazanılan yonca (hayvanları açar). bought: satın alınan yonca (yalnızca harcanır).
  const balance = (p) => p.stars + (p.bought || 0) - p.spent;

  // Sahip olunmayanı satın alır; olanı takar ya da çıkarır.
  function tapAccessory(p, id) {
    const a = item(id);
    if (!a) return false;
    if (!p.owned.includes(id)) {
      if (balance(p) < a.price) return false;
      p.spent += a.price;
      p.owned.push(id);
    } else if (p.worn[a.slot] === id) {
      p.worn[a.slot] = null;
      return true;
    }
    p.worn[a.slot] = id;
    return true;
  }

  function parse(raw) {
    const count = (n) => Number.isInteger(n) && n >= 0;
    try {
      const p = JSON.parse(raw);
      const ok = count(p.stars);
      if (!ok) return newProgress();
      delete p.missions; delete p.levels; // eski üçlü görevler
      if (!unlocked(p, p.sheep)) p.sheep = 'white'; // eşik yükselmiş olabilir
      // Eski kayıtlarda günlük alanlar yoktur.
      const d = p.daily;
      if (!d || typeof d.day !== 'string' || !count(d.have) || typeof d.done !== 'boolean') p.daily = newProgress().daily;
      delete p.streak; delete p.lastDone; // eski görev serisi
      if (!p.login || typeof p.login.day !== 'string' || !count(p.login.run)) p.login = newProgress().login;
      p.owned = Array.isArray(p.owned) ? p.owned.filter(item) : [];
      if (!count(p.bought)) p.bought = 0;
      if (!count(p.spent) || p.spent > p.stars + p.bought) p.spent = 0;
      const worn = bare();
      for (const slot of Object.keys(worn)) {
        const id = p.worn && p.worn[slot];
        if (p.owned.includes(id) && item(id).slot === slot) worn[slot] = id;
      }
      p.worn = worn;
      return p;
    } catch (e) {
      return newProgress();
    }
  }

  const api = { ANIMALS, ACCESSORIES, balance, tapAccessory, goal, today, recordDaily, visit, newProgress, unlocked, choose, parse };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Progress = api;
})();
