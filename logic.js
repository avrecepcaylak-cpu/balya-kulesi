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

  // mode: 'classic', 'daily', 'time', 'master' ya da 'journey' (level: { height, gold, helper, width, speed, tol, time, slow })
  function newGame(rng = Math.random, mode = 'classic', level = null) {
    const width = (level && level.width) || (mode === 'master' ? MASTER_WIDTH : START_WIDTH);
    return {
      mode, level, perfects: 0, won: false, helper: !!level && level.helper, helped: false, revived: false,
      started: false, misses: 0, timeLeft: (level && level.time) || TIME_LIMIT,
      stack: [{ x: (WORLD - width) / 2, w: width }],
      moving: { x: 0, w: width, dir: 1 },
      count: 0, bonus: 0, streak: 0, over: false,
      special: level && level.gold.includes(1) ? 'gold' : null, windTime: 0, rng,
    };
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
    let v = lv && lv.speed ? Math.min(lv.speed + state.count * 5, 380) : speed(state.count, state.mode);
    if (lv && lv.slow && state.count < 10) v *= 0.6; // ağır çekim
    if (state.special === 'wind') { // hız dalgalanır ama hiç tersine dönmez
      state.windTime += d;
      v *= 1 + 0.6 * Math.sin(state.windTime * 6);
    }
    m.x += m.dir * v * d;
    if (m.x >= max) { m.x = max; m.dir = -1; }
    else if (m.x <= 0) { m.x = 0; m.dir = 1; }
  }

  function drop(state) {
    if (state.over) return 'miss';
    const m = state.moving, top = state.stack[state.stack.length - 1];
    let block, result;
    state.started = true;
    if (Math.abs(m.x - top.x) <= ((state.level && state.level.tol) || PERFECT)) {
      result = 'perfect';
      state.streak += 1;
      // Her 3 üst üste tam isabette balya biraz büyür, başlangıç genişliğini aşmaz.
      const w = state.mode !== 'master' && state.streak % GROW_EVERY === 0 ? Math.min(m.w + GROW, (state.level && state.level.width) || START_WIDTH) : m.w;
      const x = Math.max(0, Math.min(top.x - (w - m.w) / 2, WORLD - w));
      block = { x, w };
      if (state.streak >= 2) state.bonus += 1;
      state.perfects += state.special === 'gold' ? 2 : 1;     // altına tam isabet 2 sayılır
      if (state.mode === 'master') state.bonus += 1;          // ustalık puanı
      if (state.mode === 'time') state.timeLeft += TIME_BONUS; // süre kazandırır
    } else {
      const left = Math.max(m.x, top.x);
      const w = Math.min(m.x + m.w, top.x + top.w) - left;
      if (w <= 0) return miss(state);
      block = { x: left, w };
      result = 'cut';
      state.streak = 0;
    }
    if (state.special === 'gold') { block.gold = true; state.bonus += result === 'perfect' ? 8 : 3; } // tam isabet +5 daha
    if (state.special === 'crow' && result === 'perfect') state.bonus += 2;
    state.stack.push(block);
    state.count += 1;
    if (state.level && state.count >= state.level.height) { state.won = true; state.over = true; return result; }
    nextBale(state);
    return result;
  }

  // Sonraki balya sırayla soldan ve sağdan gelir.
  function nextBale(state) {
    const w = state.stack[state.stack.length - 1].w;
    const fromLeft = (state.count + state.misses) % 2 === 0;
    state.moving = { x: fromLeft ? 0 : WORLD - w, w, dir: fromLeft ? 1 : -1 };
    state.special = state.level
      ? (state.level.gold.includes(state.count + 1) ? 'gold' : null) // bölümlerde şans yok
      : pickSpecial(state.count, state.rng());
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
    if (state.level.time) state.timeLeft = Math.max(state.timeLeft, 15);
    nextBale(state);
    return true;
  }

  const score = (state) => state.count + state.bonus;

  function parseBest(raw) {
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : 0;
  }

  const api = { WORLD, START_WIDTH, PERFECT, GROW_EVERY, GROW, MAX_DT, RESTART_MS, MASTER_WIDTH, TIME_LIMIT, TIME_PENALTY, TIME_BONUS, speed, newGame, tick, expire, step, drop, revive, score, parseBest };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Logic = api;
})();
