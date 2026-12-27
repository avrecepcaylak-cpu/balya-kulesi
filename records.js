// Dönemlik rekorlar: her günün en iyi skoru cihazda tutulur.
(function () {
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  function add(days, day, score) {
    if (score > (days[day] || 0)) days[day] = score;
  }

  // legacy: tarih tutulmadan önceki rekor, yalnızca tüm zamanlara sayılır.
  function summary(days, today, legacy) {
    const best = (prefix) => Math.max(0, ...Object.keys(days).filter((d) => d.startsWith(prefix)).map((d) => days[d]));
    return { day: best(today), month: best(today.slice(0, 7)), year: best(today.slice(0, 4)), all: Math.max(best(''), legacy) };
  }

  function parse(raw) {
    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
      return Object.fromEntries(Object.entries(data).filter(([d, n]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isInteger(n) && n > 0));
    } catch (e) {
      return {};
    }
  }

  const api = { dayKey, add, summary, parse };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Records = api;
})();
