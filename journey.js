// Kurtarma Yolculuğu: bölümler, madalyalar ve kayıt. Ekrandan bağımsız.
(function () {
  // gold: kaçıncı balyaların altın olacağı. time: saniye. Şans yok: her deneme aynı.
  const level = (n, height, goal, name, gold, extra) => ({
    n, height, goal, name, gold, kind: 'normal', width: 150, speed: 130, tol: 7, time: 0,
    silver: Math.ceil(height * 0.4), goldAt: Math.ceil(height * 0.6), ...extra,
  });
  const LEVELS = [
    level(1, 15, 'apple', 'Elma', [], { speed: 115, tol: 8 }),
    level(2, 16, 'cherry', 'Kiraz', [], { speed: 120, tol: 8 }),
    level(3, 17, 'hive', 'Arı kovanı', [6, 12], { speed: 125, tol: 8 }),
    level(4, 18, 'pear', 'Armut', [5, 10, 15], { kind: 'time', time: 45 }),
    level(5, 20, 'apple', 'Kızıl elma', [4, 9, 14, 19]),
    level(6, 20, 'cherry', 'Dal kirazı', [7, 14], { kind: 'narrow', width: 110 }),
    level(7, 22, 'pear', 'Sarı armut', [5, 11, 17]),
    level(8, 24, 'hive', 'Büyük kovan', [6, 12, 18], { kind: 'time', time: 55 }),
    level(9, 27, 'apple', 'Tepe elması', [5, 10, 15, 20, 25]),
    level(10, 30, 'kitten', 'Yavru kedi', [4, 8, 12, 16, 20, 24, 28], { kind: 'final' }),
  ];
  const HELPER_FROM = 3, REGION_REWARD = 3, NEXT_GATE = 20;

  function parse(raw) {
    let p;
    try { p = JSON.parse(raw); } catch (e) { p = null; }
    const medals = LEVELS.map((_, i) => {
      const m = p && Array.isArray(p.medals) ? p.medals[i] : 0;
      return [1, 2, 3].includes(m) ? m : 0;
    });
    return { medals, paid: !!p && p.paid === true };
  }

  const unlocked = (j, n) => n === 1 || (n > 1 && n <= LEVELS.length && j.medals[n - 2] > 0);

  // Sıradaki bölüm; hepsi bittiyse sonuncusu.
  function current(j) {
    const i = j.medals.findIndex((m) => !m);
    return i < 0 ? LEVELS.length : i + 1;
  }

  const starsFor = (def, perfects, helped) => (perfects >= def.goldAt && !helped ? 3 : perfects >= def.silver ? 2 : 1);
  const total = (j) => j.medals.reduce((sum, m) => sum + m, 0);

  // Dereceyi işler; kazanılan yoncayı döndürür: ilk bitirme 1, ilk 3 yıldız 1, bölge 3.
  function finish(j, n, stars) {
    const before = j.medals[n - 1];
    let reward = (before ? 0 : 1) + (stars === 3 && before < 3 ? 1 : 0);
    j.medals[n - 1] = Math.max(before, stars);
    if (!j.paid && j.medals.every((m) => m)) { j.paid = true; reward += REGION_REWARD; }
    return reward;
  }

  const api = { LEVELS, HELPER_FROM, NEXT_GATE, parse, unlocked, current, starsFor, total, finish };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Journey = api;
})();
