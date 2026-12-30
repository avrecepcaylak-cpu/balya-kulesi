// Oyun kuralları: ekrandan bağımsız, hem tarayıcıda hem Node'da çalışır.
(function () {
  const WORLD = 360, START_WIDTH = 180, PERFECT = 8, GROW_EVERY = 3, GROW = 20, MAX_DT = 0.05, RESTART_MS = 600;

  const MASTER_WIDTH = 130, TIME_LIMIT = 60, TIME_PENALTY = 5, TIME_BONUS = 1;
  const speed = (count, mode) => (mode === 'master' ? Math.min(140 + count * 5, 440) : Math.min(105 + count * 4, 380));

  // Sıradaki balyanın sürprizi: her tür kendi seviyesinden sonra ara sıra çıkar.
  function pickSpecial(count, r) {
    if (count >= 3 && r < 0.18) return 'gold';
    if (count >= 8 && r >= 0.18 && r < 0.32) return 'wind';
    if (count >= 12 && r >= 0.32 && r < 0.46) return 'crow';
    return null;
  }

  // Denge: tabanın üstündeki balyaların ortalama kayması. Sınırı aşan kule devrilir.
  const BALANCE_FROM = 8;
  const CHECK_EVERY = 20; // ara kayıt noktaları
  const HEAVY_WEIGHT = 4; // ağır balya dengede 4 balya gibi sayılır
  function lean(state) {
    const [base, ...rest] = state.stack;
    if (!rest.length) return 0;
    const mid = (b) => b.x + b.w / 2;
    let sum = 0, weight = 0;
    for (const b of rest) { const k = b.heavy ? HEAVY_WEIGHT : 1; sum += (mid(b) - mid(base)) * k; weight += k; }
    return sum / weight;
  }

  // Kulenin bütün balyalarını tabanın ortasına doğru verilen oranda çeker.
  function straighten(state, ratio) {
    const [base, ...rest] = state.stack;
    for (const b of rest) b.x += (base.x + base.w / 2 - b.x - b.w / 2) * ratio;
  }

  // Kule tepesinin o anki sallanma kayması: yükseldikçe ve eğrildikçe büyür.
  function sway(state) {
    const lv = state.level;
    const master = state.mode === 'master';
    const max = lv ? lv.sway || 0 : master ? 18 : 10, from = lv ? 4 : master ? 5 : 12;
    const rise = Math.max(0, Math.min((state.count - from) / 20, 1));
    const bent = lv && lv.balance ? 1 + Math.min(Math.abs(lean(state)) / lv.balance, 1) * 0.5 : 1;
    return max * rise * bent * Math.sin(state.clock * 2.2);
  }

  // Usta modunda yolculuk zorluklarından birkaçı sabit sırayla gelir.
  const masterKind = (n) => (n % 7 === 0 ? 'fast' : n % 9 === 0 ? 'balloon' : n % 11 === 0 ? 'zig' : n % 13 === 0 ? 'heavy' : null);

  // mode: 'classic', 'daily', 'time', 'master' ya da 'journey' (level: { height, gold, helper, width, speed, tol, time, slow })
  function newGame(rng = Math.random, mode = 'classic', level = null) {
    const width = (level && level.width) || (mode === 'master' ? MASTER_WIDTH : START_WIDTH);
    const ladder = (level && level.ladder) || 0;
    const state = {
      mode, level, perfects: 0, won: false, helper: !!level && level.helper, helped: false, revived: false,
      started: false, misses: 0, timeLeft: (level && level.time) || TIME_LIMIT,
      stack: Array.from({ length: 1 + ladder }, () => ({ x: (WORLD - width) / 2, w: width })),
      moving: { x: 0, w: width, dir: 1 },
      count: ladder, bonus: 0, streak: 0, over: false,
      special: null, windTime: 0, saved: null, shield: false, glide: 0, clock: 0, toppled: false, rng,
      drift: 0, flipped: false, honey: !!level && !!level.honey, forgive: !!level && !!level.forgive, clovers: 0,
    };
    if (level) dress(state);
    return state;
  }

  const KINDS = ['gold', 'heavy', 'balloon', 'clover', 'fast', 'zig', 'icy', 'karga'];

  // Bölümlerde şans yok: sıradaki balyanın türü ve rüzgârı sırasından belli.
  function dress(state) {
    const lv = state.level, n = state.count + 1;
    const found = KINDS.find((kind) => lv[kind] && lv[kind].includes(n));
    state.special = found === 'icy' ? 'ice' : found === 'karga' ? 'crow' : found || null;
    state.flipped = false;
    const windy = lv.wind && state.special !== 'heavy' ? lv.wind * [0.7, 1, 0.85][n % 3] : 0;
    const push = state.special === 'balloon' ? windy * 1.4 || lv.float || 0 : windy;
    state.drift = Math.round(push) * (n % 2 ? 1 : -1) || 0;
  }

  const timed = (state) => state.mode === 'time' || !!(state.level && state.level.time);

  // Zamana karşı saati ilk balyayla işlemeye başlar; balya düşerken de işler.
  function tick(state, dt) {
    if (timed(state) && state.started && !state.over) state.timeLeft = Math.max(0, state.timeLeft - dt);
  }

  // Havadaki balya yerine oturduktan sonra çağrılır.
  function expire(state) {
    if (timed(state) && !state.timeLeft && !state.won) state.over = true;
  }

  // Balyayı kaydırır, kenara gelince yön değiştirir.
  function step(state, dt) {
    if (state.over) return;
    const m = state.moving, max = WORLD - m.w;
    const d = Math.min(dt, MAX_DT);
    const lv = state.level;
    state.clock += d;
    let v = lv && lv.speed ? Math.min(lv.speed + state.count * (lv.ramp || 5), 380) : speed(state.count, state.mode);
    if (lv && lv.slow && state.count < (lv.slow === true ? 10 : lv.slow)) v *= 0.6; // ağır çekim
    if (state.special === 'heavy') v *= 1.15;
    if (state.special === 'fast') v *= 1.6;
    if (state.special === 'balloon') v *= 0.8;
    if (state.special === 'zig') { // ileri atılıp geri çekilir
      state.windTime += d;
      v *= 0.35 + 2 * Math.sin(state.windTime * 5); // yalpalar: geri geri de gider
    }
    if (state.special === 'wind') { // hız dalgalanır ama hiç tersine dönmez
      state.windTime += d;
      v *= 1 + 0.6 * Math.sin(state.windTime * 6);
    }
    const before = m.x + m.w / 2;
    m.x += m.dir * v * d;
    // karga her 3. balyada, ortadan geçerken yönü bir kez çevirir
    if (lv && lv.crow && (state.count + 1) % 3 === 0 && !state.flipped && (before - WORLD / 2) * (m.x + m.w / 2 - WORLD / 2) <= 0) {
      state.flipped = true;
      m.dir *= -1;
    }
    if (m.x >= max) { m.x = max; m.dir = -1; }
    else if (m.x <= 0) { m.x = 0; m.dir = 1; }
  }

  function drop(state) {
    if (state.over) return 'miss';
    const m = state.moving, top = state.stack[state.stack.length - 1];
    let block, result;
    state.started = true;
    // buzlu balya konduktan sonra geldiği yöne doğru kayar: erken bırakmak gerekir
    state.glide = state.level && state.special === 'ice' ? m.dir * Math.round(state.level.ice * 2.2) : 0;
    const at = m.x + state.drift - sway(state) + state.glide; // rüzgâr sürükler; kule o an neredeyse ona göre
    let exact = Math.abs(at - top.x) <= ((state.level && state.level.tol) || PERFECT);
    if (!exact && state.honey && Math.min(at + m.w, top.x + top.w) > Math.max(at, top.x)) { exact = true; state.honey = false; }
    if (exact) {
      result = 'perfect';
      state.streak += 1;
      // Her 3 üst üste tam isabette balya biraz büyür, başlangıç genişliğini aşmaz.
      const w = state.mode !== 'master' && state.streak % GROW_EVERY === 0 ? Math.min(m.w + GROW, (state.level && state.level.width) || START_WIDTH) : m.w;
      const x = Math.max(0, Math.min(top.x - (w - m.w) / 2, WORLD - w));
      block = { x, w };
      if (state.streak >= 2) state.bonus += 1;
      state.perfects += state.special === 'gold' || (state.level && state.special === 'crow') ? 2 : 1; // altın ve kargalı: tam isabet 2
      if (state.mode === 'master') state.bonus += 1;          // ustalık puanı
      if (state.mode === 'time') state.timeLeft += TIME_BONUS; // süre kazandırır
    } else {
      const left = Math.max(at, top.x);
      const w = Math.min(at + m.w, top.x + top.w) - left;
      if (w <= 0) return miss(state);
      block = { x: left, w };
      result = 'cut';
      state.streak = 0;
    }
    if (state.special === 'gold') { block.gold = true; state.bonus += result === 'perfect' ? 8 : 3; } // tam isabet +5 daha
    if (state.special === 'crow' && result === 'perfect') state.bonus += 2;
    if (state.special === 'clover') { // tam isabet: bir ıskayı affeden kalkan
      block.clover = true;
      state.clovers += 1;
      if (result === 'perfect') state.shield = true;
    }
    if (state.level && state.special === 'gold' && result === 'perfect') { // altın: kule yeniden eski genişliğine döner
      const full = state.level.width || START_WIDTH;
      block.x = Math.max(0, Math.min(block.x - (full - block.w) / 2, WORLD - full));
      block.w = full;
    }
    if (state.special === 'heavy') block.heavy = true;
    state.stack.push(block);
    // ağır balya tam otursa altındaki kuleyi bastırıp doğrultur
    if (state.level && block.heavy && result === 'perfect') straighten(state, 0.5);
    state.count += 1;
    const keep = state.level && state.count % CHECK_EVERY === 0 && state.count < state.level.height;
    if (state.level && state.level.balance && state.count >= BALANCE_FROM && Math.abs(lean(state)) > state.level.balance) {
      state.toppled = state.over = true;
      return 'topple';
    }
    if (keep) state.saved = { count: state.count, perfects: state.perfects, clovers: state.clovers, stack: state.stack.map((b) => ({ ...b })) };
    if (state.level && state.count >= state.level.height) { state.won = true; state.over = true; return result; }
    nextBale(state);
    return result;
  }

  // Sonraki balya sırayla soldan ve sağdan gelir.
  function nextBale(state) {
    const w = state.stack[state.stack.length - 1].w;
    const fromLeft = (state.count + state.misses) % 2 === 0;
    state.moving = { x: fromLeft ? 0 : WORLD - w, w, dir: fromLeft ? 1 : -1 };
    if (state.level) dress(state);
    else {
      state.special = (state.mode === 'master' && masterKind(state.count + 1)) || pickSpecial(state.count, state.rng());
      state.drift = state.mode === 'master' && state.special === 'balloon' ? (state.count % 2 ? -18 : 18) : 0;
    }
    state.windTime = 0;
  }

  // Zamana karşı modunda ıskalamak oyunu bitirmez, süreden götürür.
  function miss(state) {
    state.streak = 0;
    if (state.helper) { // keçi balyayı yakalar, aynı balya yeniden gelir
      state.helper = false;
      state.helped = true;
      state.misses += 1;
      nextBale(state);
      return 'saved';
    }
    if (state.shield) { // yonca kalkanı
      state.shield = false;
      state.misses += 1;
      nextBale(state);
      return 'shield';
    }
    if (state.forgive) { // altın koyun: yardım sayılmaz
      state.forgive = false;
      state.misses += 1;
      nextBale(state);
      return 'forgiven';
    }
    if (state.mode === 'time') state.timeLeft = Math.max(0, state.timeLeft - TIME_PENALTY);
    if (state.mode !== 'time' || !state.timeLeft) state.over = true;
    else { state.misses += 1; nextBale(state); }
    return 'miss';
  }

  // "Devam et": kaybedilen bölüm aynı yerden bir kez sürer.
  function revive(state) {
    if (!state.level || !state.over || state.won || state.revived) return false;
    state.over = false;
    state.revived = state.helped = true;
    state.misses += 1;
    if (state.toppled) { // devrilen kule dörtte üç oranında doğrultulur
      straighten(state, 0.75);
      state.toppled = false;
    }
    if (state.level.time) state.timeLeft = Math.max(state.timeLeft, 15);
    nextBale(state);
    return true;
  }

  // Ara kayıt: kaybedilen bölüm son kayıt noktasından sürer.
  function resume(state) {
    if (!state.level || !state.over || state.won || !state.saved) return false;
    const { count, perfects, clovers, stack } = state.saved;
    Object.assign(state, { count, perfects, clovers, stack: stack.map((b) => ({ ...b })), over: false, toppled: false, shield: false, streak: 0, helped: true });
    state.misses += 1;
    if (state.level.time) state.timeLeft = Math.max(state.timeLeft, Math.ceil(state.level.time * (1 - count / state.level.height)) + 5);
    nextBale(state);
    return true;
  }

  const score = (state) => state.count + state.bonus;

  function parseBest(raw) {
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : 0;
  }

  const api = { WORLD, START_WIDTH, PERFECT, GROW_EVERY, GROW, MAX_DT, RESTART_MS, MASTER_WIDTH, TIME_LIMIT, TIME_PENALTY, TIME_BONUS, speed, lean, sway, newGame, tick, expire, step, drop, revive, resume, CHECK_EVERY, score, parseBest };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Logic = api;
})();
