// Dükkân: yonca ile alınan yardımcılar ve ileride parayla satılacak paketler. Ekrandan bağımsız.
// Ödeme kitaplığı bağlı değildir; bağlanınca yalnızca purchase() çağrısının önüne eklenir.
(function () {
  const ITEMS = [
    { id: 'keci', name: 'Keçi yardımı', about: 'Bir ıskayı kurtarır', price: 5 },
    { id: 'genis', name: 'Geniş balya', about: 'Bölüme daha geniş başlar', price: 6 },
    { id: 'yavas', name: 'Ağır çekim', about: 'İlk 10 atışta balya yavaş', price: 6 },
    { id: 'devam', name: 'Devam et', about: 'Kaybettiğin yerden sürdürür', price: 8 },
  ];
  const PACKS = [
    { id: 'y30', name: '30 yonca', yonca: 30 },
    { id: 'y100', name: '100 yonca', yonca: 100 },
    { id: 'y300', name: '300 yonca', yonca: 300 },
    { id: 'baslangic', name: 'Başlangıç paketi: 30 yonca + 3 keçi', yonca: 30, keci: 3, once: true },
  ];

  function parse(raw) {
    let p;
    try { p = JSON.parse(raw); } catch (e) { p = null; }
    const items = {};
    for (const { id } of ITEMS) {
      const n = p && p.items && p.items[id];
      items[id] = Number.isInteger(n) && n > 0 ? n : 0;
    }
    return { items, gift: !!p && p.gift === true, bought: p && Array.isArray(p.bought) ? p.bought : [] };
  }

  function buy(wallet, progress, id) {
    const item = ITEMS.find((i) => i.id === id);
    if (!item || progress.stars + (progress.bought || 0) - progress.spent < item.price) return false;
    progress.spent += item.price;
    wallet.items[id] += 1;
    return true;
  }

  function use(wallet, id) {
    if (!wallet.items[id]) return false;
    wallet.items[id] -= 1;
    return true;
  }

  // 3. bölüme ilk gelişte 3 keçi.
  function gift(wallet) {
    if (wallet.gift) return false;
    wallet.gift = true;
    wallet.items.keci += 3;
    return true;
  }

  function purchase(wallet, progress, id) {
    const pack = PACKS.find((p) => p.id === id);
    if (!pack || (pack.once && wallet.bought.includes(id))) return false;
    progress.bought = (progress.bought || 0) + pack.yonca;
    wallet.items.keci += pack.keci || 0;
    wallet.bought.push(id);
    return true;
  }

  const api = { ITEMS, PACKS, parse, buy, use, gift, purchase };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Gelir = api;
})();
