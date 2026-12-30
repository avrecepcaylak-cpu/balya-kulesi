// Oyun modları: günlük diziliş, deneme hakları ve mod rekorları. Ekrandan bağımsız.
(function () {
  const TRIES = 3;
  const LIST = [
    { id: 'classic', name: 'Klasik', about: 'Iskalayana kadar diz, rekorunu kır.' },
    { id: 'daily', name: 'Günün kulesi', about: 'Herkese aynı sürprizler. Günde 3 hak, skorunu paylaş.' },
    { id: 'time', name: 'Zamana karşı', about: '60 saniye. Tam isabet +1\u00a0sn, ıskalama -5\u00a0sn.' },
    { id: 'master', name: 'Usta', about: 'Dar, sallanan kule; hızlı, sarhoş ve balonlu balyalar.' },
  ];

  // Her modun bronz, gümüş ve altın puan hedefleri.
  const MEDALS = { classic: [20, 40, 70], daily: [20, 40, 70], time: [25, 45, 70], master: [10, 20, 35] };
  const medal = (mode, score) => MEDALS[mode].filter((need) => score >= need).length;

  function medalText(mode, score) {
    const level = medal(mode, score), left = MEDALS[mode][level] - score;
    if (level === 3) return 'Altın madalya!';
    if (level === 0) return `Bronza ${left} puan kaldı`;
    return level === 1 ? `Bronz madalya · Gümüşe ${left} puan` : `Gümüş madalya · Altına ${left} puan`;
  }

  // Aynı gün herkeste aynı sayı dizisi (mulberry32).
  function seeded(day) {
    let a = 2166136261;
    for (const c of day) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parse(raw) {
    const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
    let p;
    try { p = JSON.parse(raw); } catch (e) { p = null; }
    const d = (p && p.daily) || {};
    return {
      time: count(p && p.time), master: count(p && p.master),
      daily: { day: typeof d.day === 'string' ? d.day : '', used: count(d.used), best: count(d.best) },
    };
  }

  function today(m, day) {
    if (m.daily.day !== day) m.daily = { day, used: 0, best: 0 };
    return m.daily;
  }

  // Kayıtlı günden eski bir tarih (geri alınmış saat) yeni hak vermez.
  const triesLeft = (m, day) => (day < m.daily.day ? 0 : Math.max(0, TRIES - (m.daily.day === day ? m.daily.used : 0)));

  function useTry(m, day) {
    if (!triesLeft(m, day)) return false;
    today(m, day).used += 1;
    return true;
  }

  const bestOf = (m, mode, day) => (mode === 'daily' ? (m.daily.day === day ? m.daily.best : 0) : m[mode]);

  function record(m, mode, day, score) {
    if (mode === 'daily') today(m, day).best = Math.max(m.daily.best, score);
    else m[mode] = Math.max(m[mode], score);
  }

  // Paylaşım linkindeki meydan okuma: yalnızca mod ve puan taşınır, kişisel bilgi taşınmaz.
  const RIVAL_MODES = ['classic', 'time'];
  const challengeQuery = (mode, score) => (RIVAL_MODES.includes(mode) && score > 0 ? `meydan=${Math.floor(score)}&mod=${mode}` : '');
  function readChallenge(link) {
    const get = (key) => (String(link).match(new RegExp(`[?&]${key}=([^&#]*)`)) || [])[1];
    const score = get('meydan'), mode = get('mod');
    return /^[1-9]\d{0,3}$/.test(score) && RIVAL_MODES.includes(mode) ? { mode, score: Number(score) } : null;
  }

  const api = { challengeQuery, readChallenge, TRIES, LIST, MEDALS, medal, medalText, seeded, parse, triesLeft, useTry, bestOf, record };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Modes = api;
})();
