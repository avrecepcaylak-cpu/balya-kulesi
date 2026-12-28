// Ekran, dokunma, ses ve rekor kaydı. Kurallar logic.js içinde.
(function () {
  const L = window.Logic, P = window.Progress, R = window.Records, M = window.Modes, J = window.Journey, G = window.Gelir;
  const $ = (id) => document.getElementById(id);
  const mapPanel = $('haritaPanel'), choicePanel = $('secimPanel'), levelPanel = $('bolumPanel'), resultPanel = $('sonucPanel'), shopPanel = $('dukkanPanel');
  const modePanel = document.getElementById('modPanel');
  const shareButton = document.getElementById('paylas');
  const shareDailyButton = document.getElementById('paylasMod');
  const settingsPanel = document.getElementById('ayarPanel');
  const resetButton = document.getElementById('sifirla');
  const panel = document.getElementById('panel');
  const sheepButton = document.getElementById('koyunlar');
  const home = document.getElementById('ana');
  const homeButton = document.getElementById('anasayfa');
  const canvas = document.getElementById('oyun');
  let ctx = canvas.getContext('2d'); // koyun önizlemesi için geçici değişir
  const soundButton = document.getElementById('ses');
  const BH = 34;          // balya yüksekliği
  const HOVER = 82;       // kayan balyanın kuleden yüksekliği
  const FALL = 0.12;      // düşme süresi (sn)
  const HOP_MS = 800;     // bölüm sonunda hedefe zıplama
  const LOSE_MS = 900;
  const CATCH_S = 1.1;    // keçinin balyayı yakalama gösterisi (sn)
  const GOAL_X = 326;
  const GUARD_MS = 300;   // yeni turda ilk dokunuş için bekleme
  const VIEW_W = 440, VIEW_H = 780; // oyun dünyasından geniş: kamera uzaktan bakar

  let state, pieces, flyaway, falling, overAt, cam, message, messageLeft;
  let viewH = 640, scale = 1, offsetX = 0, clock = 0, last = null, sky = 0;
  let audio = null, runGold = 0, startedAt = 0, runDay = '', safeTop = 0, startBest = 0, startDayBest = 0, loginGain = 0, modesAt = 0;
  let best = 0;
  try { best = L.parseBest(localStorage.getItem('balyaRekor')); } catch (e) { /* depolama kapalı */ }

  let progress, runPerfects = 0, toast = '', toastLeft = 0;
  try { progress = P.parse(localStorage.getItem('balyaIlerleme')); } catch (e) { progress = P.newProgress(); }

  // ---- ayarlar ve dönemlik rekorlar ----
  let settings = { sound: true, vibrate: true }, days = {};
  try { settings = { ...settings, ...JSON.parse(localStorage.getItem('balyaAyar')) }; } catch (e) { /* bozuk ya da kapalı */ }
  try { days = R.parse(localStorage.getItem('balyaGunler')); } catch (e) { /* depolama kapalı */ }
  const todayKey = () => R.dayKey(new Date());

  let mode = 'classic', counted = false, modes = M.parse(null);
  try { modes = M.parse(localStorage.getItem('balyaModlar')); } catch (e) { /* depolama kapalı */ }

  let trip = J.parse(null), levelNo = 1, reward = 0, medal = 0;
  try { trip = J.parse(localStorage.getItem('balyaYolculuk')); } catch (e) { /* depolama kapalı */ }
  const level = () => J.LEVELS[levelNo - 1];
  let wallet = G.parse(null), picked = { keci: true, genis: false, yavas: false, devam: false };
  try { wallet = G.parse(localStorage.getItem('balyaGelir')); } catch (e) { /* depolama kapalı */ }
  let shown = false, caught = null, shopBack = null;
  const testShop = !!(window.location && window.location.port === '8799'); // sahte satın alma yalnızca deneme adresinde

  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* depolama kapalı */ }
  }

  // Sekme kapanırsa kaybolmasın diye her balyada çağrılır.
  function saveRecords() {
    if (mode === 'journey') return;
    if (mode !== 'classic') { // her modun rekoru ayrı
      M.record(modes, mode, runDay, L.score(state));
      store('balyaModlar', modes);
      return;
    }
    R.add(days, todayKey(), L.score(state));
    store('balyaGunler', days);
    if (L.score(state) > best) {
      best = L.score(state);
      store('balyaRekor', best);
    }
  }

  function buzz(pattern) {
    if (settings.vibrate && navigator.vibrate) navigator.vibrate(pattern);
  }

  const CONFIRM_MS = 800;
  let armed = null; // onay bekleyen işlem

  // İlk dokunuş sorar; hızlı ikinci dokunuş yok sayılır.
  function confirmed(key) {
    if (!armed || armed.key !== key) { armed = { key, at: performance.now() }; return false; }
    if (performance.now() - armed.at < CONFIRM_MS) return false;
    armed = null;
    return true;
  }

  function showSettings() {
    const soundLabel = settings.sound ? 'Ses: açık' : 'Ses: kapalı';
    soundButton.textContent = soundLabel;
    document.getElementById('sesAyar').textContent = soundLabel;
    const vibration = document.getElementById('titresimAyar');
    vibration.hidden = !navigator.vibrate; // iPhone tarayıcısı titreşimi desteklemez
    vibration.textContent = settings.vibrate ? 'Titreşim: açık' : 'Titreşim: kapalı';
  }

  function save() {
    try { localStorage.setItem('balyaIlerleme', JSON.stringify(progress)); } catch (e) { /* depolama kapalı */ }
  }

  const modeBest = () => (mode === 'classic' ? best : mode === 'journey' ? 0 : M.bestOf(modes, mode, runDay));
  const outOfTries = () => mode === 'daily' && !M.triesLeft(modes, runDay);

  // Günün ilk girişi: ana sayfada ya da tur başında bir kez.
  function claimLogin() {
    const gain = P.visit(progress, todayKey());
    if (gain) { loginGain = gain; save(); }
    return gain;
  }

  function reset() {
    runPerfects = 0; runGold = 0; toastLeft = 0;
    startedAt = performance.now();
    runDay = todayKey(); // görev, turun başladığı güne sayılır
    startBest = modeBest();
    startDayBest = R.summary(days, todayKey(), 0).day;
    counted = false;
    const gain = claimLogin();
    if (gain) { toast = `Günlük giriş 🍀 +${gain}`; toastLeft = 2; }
    shareButton.textContent = 'Skoru paylaş';
    let def = null;
    if (mode === 'journey') {
      const wide = picked.genis && G.use(wallet, 'genis'), slow = picked.yavas && G.use(wallet, 'yavas');
      if (wide || slow) store('balyaGelir', wallet);
      const base = level();
      def = { ...base, width: base.width + (wide ? 30 : 0), slow, helper: levelNo >= J.HELPER_FROM && picked.keci && wallet.items.keci > 0, boosted: wide || slow };
    }
    reward = 0; medal = 0; shown = false; caught = null;
    state = L.newGame(mode === 'daily' ? M.seeded(runDay) : Math.random, mode, def);
    if (def && def.boosted) state.helped = true;
    pieces = []; flyaway = null; falling = null; overAt = 0; cam = 0; message = ''; messageLeft = 0;
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight, ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * ratio; canvas.height = h * ratio;
    scale = Math.min(w / VIEW_W, h / VIEW_H);
    viewH = h / scale;
    const inset = window.getComputedStyle ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ust')) : 0;
    safeTop = (inset || 0) / scale;
    offsetX = (w - L.WORLD * scale) / 2;
    cam = camTarget();
  }

  const ground = () => viewH - 120;
  const camTarget = () => state ? Math.max(0, state.stack.length * BH + HOVER + BH - (ground() - 170 - safeTop)) : 0;
  const toY = (height) => ground() - height + cam;

  // ---- ses (Web Audio ile üretilir) ----
  function tone(freq, duration, type, delay = 0) {
    if (!settings.sound || !audio) return;
    const at = audio.currentTime + delay;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + duration);
  }

  function wakeAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!audio && Ctx) audio = new Ctx();
    if (audio && audio.state !== 'running') Promise.resolve(audio.resume()).catch(() => {});
  }

  // ---- dokunma ----
  function tap() {
    if (!home.hidden) return;
    wakeAudio();
    if (state.over) {
      if (mode !== 'journey' && performance.now() - overAt >= L.RESTART_MS && !outOfTries()) reset();
      return; // yolculukta seçim sonuç ekranından yapılır
    }
    if (performance.now() - startedAt < GUARD_MS) return; // "Yeni oyun"a çift dokunuş
    if (mode === 'daily' && !counted) { // hak ilk balya bırakılırken düşer
      if (!M.useTry(modes, runDay)) return;
      counted = true;
      store('balyaModlar', modes);
    }
    if (!falling) { falling = { t: 0 }; tone(330, 0.08, 'triangle'); }
  }

  function finish() {
    overAt = performance.now();
    message = ''; // önceki "Tam isabet!" bitiş ekranında kalmasın
    if (mode === 'journey') {
      if (state.won) winLevel();
      return;
    }
    if (L.score(state) > startBest) message = 'Yeni rekor!';
    else if (mode === 'classic' && L.score(state) > startDayBest) message = 'Bugünün rekoru!';
  }

  function winLevel() {
    medal = J.starsFor(level(), state.perfects, state.helped);
    reward = J.finish(trip, levelNo, medal);
    store('balyaYolculuk', trip);
    if (reward) { progress.stars += reward; save(); }
  }

  function land() {
    falling = null;
    const moving = { ...state.moving };
    const height = state.stack.length * BH;
    const special = state.special;
    const result = L.drop(state);
    if (result === 'saved') {
      pieces.push({ x: moving.x, w: moving.w, h: height + BH, v: 0, seed: state.stack.length, gold: special === 'gold' });
      G.use(wallet, 'keci'); store('balyaGelir', wallet);
      caught = { t: 0, x: Math.max(60, Math.min(moving.x + moving.w / 2, L.WORLD - 60)), h: height + BH };
      pieces.pop(); // balyayı keçi tutar
      tone(440, 0.12, 'triangle'); tone(330, 0.18, 'triangle', 0.1);
      buzz(40);
      return;
    }
    if (result === 'miss') {
      pieces.push({ x: moving.x, w: moving.w, h: height + BH, v: 0, seed: state.stack.length, gold: special === 'gold' });
      tone(160, 0.35, 'sawtooth'); tone(110, 0.5, 'sawtooth', 0.15);
      buzz([60, 40, 90]);
      if (state.over) finish();
      else { message = `Iskaladın! -${L.TIME_PENALTY} sn`; messageLeft = 1; }
      return;
    }
    if (result === 'perfect') runPerfects += 1;
    saveRecords();
    if (special === 'gold') runGold += 1;
    const dailyDone = P.recordDaily(progress, runDay, { score: L.score(state), runBales: state.count, runPerfects, runGold });
    save();
    if (result === 'perfect') buzz(20);
    if (dailyDone) {
      toast = 'Günün görevi tamam! 🍀 +1';
      toastLeft = 2;
      tone(523, 0.15, 'sine', 0.2); tone(1046, 0.3, 'sine', 0.34);
    }
    let surprise = '';
    if (special === 'gold') surprise = result !== 'perfect' ? 'Altın balya! +3' : mode === 'journey' ? 'Altın isabet: 2 sayılır!' : 'Altın tam isabet! +8';
    if (special === 'crow') {
      flyaway = { x: moving.x + moving.w / 2, h: height + BH };
      if (result === 'perfect') surprise = 'Karga kaçtı! +2';
    }
    if (surprise) { message = surprise; messageLeft = 1; tone(1040, 0.2, 'sine', 0.12); }
    if (result === 'perfect') {
      const grew = state.stack[state.stack.length - 1].w > moving.w;
      if (!surprise) {
        message = mode === 'journey' ? (grew ? 'Balya büyüdü!' : 'Tam isabet!') : grew ? 'Balya büyüdü! +1' : state.streak >= 2 ? 'Tam isabet! +1' : 'Tam isabet!';
        messageLeft = 0.8;
      }
      tone(660, 0.12, 'sine'); tone(880, 0.18, 'sine', 0.08);
      return;
    }
    const block = state.stack[state.stack.length - 1];
    const leftCut = block.x - moving.x;
    const rightCut = moving.x + moving.w - (block.x + block.w);
    if (leftCut > 0) pieces.push({ x: moving.x, w: leftCut, h: height + BH, v: 0, seed: state.count });
    if (rightCut > 0) pieces.push({ x: block.x + block.w, w: rightCut, h: height + BH, v: 0, seed: state.count });
    tone(220, 0.1, 'square');
  }

  function update(dt, elapsed) {
    if (!home.hidden && panel.hidden && !anyPanel() && runDay !== todayKey()) showHome();
    clock += dt;
    if (home.hidden) L.tick(state, elapsed);
    if (falling) {
      falling.t += dt;
      if (falling.t >= FALL) land();
    } else if (home.hidden) {
      L.step(state, dt);
    }
    if (home.hidden && !falling) L.expire(state);
    if (state.over && !overAt) finish(); // süre doldu: aynı karede, dokunuştan önce
    const ended = mode !== 'journey' && home.hidden && state.over && performance.now() - overAt >= L.RESTART_MS;
    homeButton.hidden = !ended;
    shareButton.hidden = !ended;
    if (mode === 'journey' && home.hidden && state.over && !shown && !anyPanel() && performance.now() - overAt >= (state.won ? HOP_MS : LOSE_MS)) showResult();
    if (caught) { caught.t += dt; if (caught.t > CATCH_S) caught = null; }
    for (const p of pieces) { p.v += 1400 * dt; p.h -= p.v * dt; }
    pieces = pieces.filter((p) => toY(p.h) < viewH + BH);
    cam += (camTarget() - cam) * Math.min(1, dt * 6);
    sky += (state.count - sky) * Math.min(1, dt * 2); // renk geçişi yumuşak
    if (messageLeft > 0) messageLeft -= dt;
    if (toastLeft > 0) toastLeft -= dt;
    if (flyaway) {
      flyaway.x += 220 * dt; flyaway.h += 190 * dt;
      if (flyaway.x > L.WORLD + 80) flyaway = null;
    }
  }

  // ---- çizim ----
  function rect(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(r, w / 2)); else ctx.rect(x, y, w, h);
    ctx.fill();
  }

  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const TONES = [
    ['#e0a92e', '#f2c753', '#b9821c'],
    ['#d99a26', '#ebb944', '#a96f14'],
    ['#e8bb3f', '#f8d668', '#bd8d22'],
    ['#cf9a35', '#e4b753', '#9c6c1c'],
  ];

  // seed balyanın sırasıdır: aynı balya her karede aynı görünür.
  function bale(x, height, w, seed, gold) {
    const y = toY(height), h = BH - 1;
    const [body, light, dark] = gold ? ['#ffc814', '#fff3a0', '#c98a00'] : TONES[(seed * 7 + (seed >> 2)) % TONES.length];
    const rand = (n) => { const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };

    if (gold) rect(x - 3, y - 3, w + 6, h + 6, 10, '#7a4a00'); // koyu çerçeve

    const fill = ctx.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, light);
    fill.addColorStop(0.35, body);
    fill.addColorStop(1, dark);
    rect(x, y, w, h, 8, fill);

    // açık ve koyu saman telleri
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(8, w / 2)); else ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.lineCap = 'round';
    for (const [color, width, offset] of [[dark, 1.4, 0], [light, 1.2, 500], ['#fff6c8aa', 0.8, 900]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let n = 0; n < w / 7; n++) {
        const sx = x + rand(n + offset) * w, sy = y + 3 + rand(n + offset + 1000) * (h - 6);
        const len = 6 + rand(n + offset + 2000) * 9, slope = (rand(n + offset + 3000) - 0.5) * 7;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + len, sy + slope);
      }
      ctx.stroke();
    }
    if (w > 40) { // ipler
      for (const at of [x + w * 0.22, x + w * 0.78 - 5]) {
        rect(at - 1, y, 7, h, 0, '#00000022');
        rect(at, y, 5, h, 0, '#9a6226');
        rect(at + 1, y, 1.5, h, 0, '#d59a55');
      }
    }
    rect(x, y + h - 4, w, 4, 0, '#4a2a0033');
    rect(x + 4, y + 2, Math.max(0, w - 8), 2, 1, '#ffffff55');
    ctx.restore();

    // uçlardan sarkan çöpler
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let n = 0; n < 3; n++) {
      const left = y + 5 + rand(n + 40) * (h - 10), right = y + 5 + rand(n + 60) * (h - 10);
      ctx.moveTo(x + 2, left); ctx.lineTo(x - 3 - rand(n + 70) * 4, left - 3 + rand(n + 80) * 6);
      ctx.moveTo(x + w - 2, right); ctx.lineTo(x + w + 3 + rand(n + 90) * 4, right - 3 + rand(n + 95) * 6);
    }
    ctx.stroke();
    ctx.lineCap = 'butt';
    if (gold) { // açık renk çerçeve ve ortada yıldız
      rect(x, y, w, 3, 1, '#fffbe0');
      rect(x, y + h - 3, w, 3, 1, '#fffbe0');
      rect(x, y, 3, h, 1, '#fffbe0');
      rect(x + w - 3, y, 3, h, 1, '#fffbe0');
      if (w >= 30) star(x + w / 2, y + h / 2, h * 0.42);
    }
  }

  function star(x, y, r) {
    const points = Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
      return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    });
    shape(points.map(([px, py]) => [x + (px - x) * 1.3, y + (py - y) * 1.3]), '#7a4a00');
    shape(points, '#fffbe0');
  }

  // Sallanan altın balyanın arkasında yanıp sönen ışık.
  function glow(x, y, w) {
    const pulse = 0.5 + 0.5 * Math.sin(clock * 6);
    for (const [grow, alpha] of [[18, '22'], [11, '44'], [6, '77']]) {
      const g = grow + pulse * 5;
      rect(x - g, y - g, w + g * 2, BH - 1 + g * 2, 14 + g / 2, '#ffe14d' + alpha);
    }
  }

  function sparkle(x, y, w) {
    for (let i = 0; i < 4; i++) {
      const size = 2 + Math.abs(Math.sin(clock * 5 + i * 1.7)) * 3;
      const sx = x + ((i + 0.5) * w) / 4, sy = y - 8 - (i % 2) * 8;
      rect(sx - size, sy - 1, size * 2, 2, 1, '#fff');
      rect(sx - 1, sy - size, 2, size * 2, 1, '#fff');
    }
  }

  function crow(x, y) {
    const flap = flyaway ? Math.sin(clock * 22) * 8 : 0;
    rect(x - 5, y - 6, 2, 7, 1, '#d98b1f');
    rect(x + 3, y - 6, 2, 7, 1, '#d98b1f');
    oval(x, y - 13, 13, 9, '#26243a');
    oval(x - 4, y - 14 - flap, 9, 4, '#413d60', -0.3); // kanat
    circle(x + 10, y - 21, 7, '#26243a');
    shape([[x + 16, y - 23], [x + 25, y - 20], [x + 16, y - 18]], '#f0a52c');
    circle(x + 12, y - 22, 2, '#fff');
    circle(x + 12.6, y - 22, 1, '#000');
  }

  function wind() {
    ctx.strokeStyle = '#ffffffcc';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const x = ((clock * 260 + i * 97) % (L.WORLD + 80)) - 60, y = 190 + i * 62;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 22, y - 6, x + 46, y);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    text('Rüzgâr!', L.WORLD / 2, 156, 18, '#fff');
  }

  // Koyun yalnızca görseldir: en üstteki balyada dengede durmaya çalışır.
  function oval(x, y, rx, ry, color, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  const COATS = {
    white: ['#fffdf8', '#e6dccb'], lamb: ['#fff1df', '#ead6bb'], black: ['#5a5260', '#3b3541'],
    hat: ['#fffdf8', '#e6dccb'], gold: ['#ffd54a', '#d9a520'],
    goat: ['#efe6d6', '#cbbca3'], goatBlack: ['#534a50', '#342d33'], goatSpot: ['#fbf7f0', '#d9cfc0'], goatGold: ['#ffd54a', '#d9a520'],
  };
  const NOTHING = { neck: null, eyes: null, head: null };

  // Keçi gövdesi: kısa tüy, boynuz, sakal, dik kuyruk.
  function goatBody(kind, wool, shade, still) {
    for (const legX of [-13, -6, 4, 11]) { rect(legX, -15, 3.5, 15, 1.5, shade); rect(legX - 0.5, -3, 4.5, 3, 1, '#3a2c25'); }
    shape([[-17, -24], [-24, -35], [-13, -29]], wool); // kuyruk
    oval(-2, -19, 18, 10.5, shade);
    oval(-2, -20.5, 18, 10, wool);
    if (kind === 'goatSpot') { oval(-9, -23, 5, 3.5, '#9a6a45', 0.4); oval(4, -17, 4, 3, '#9a6a45'); }
    shape([[6, -22], [12, -36], [23, -32], [15, -16]], wool); // boyun
  }

  function goatHead(kind, wool, shade, blink, still) {
    ctx.strokeStyle = kind === 'goatGold' ? '#b98500' : '#8a7a66';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(13, -40); ctx.quadraticCurveTo(7, -55, -1, -48);
    ctx.moveTo(21, -40); ctx.quadraticCurveTo(19, -57, 9, -54);
    ctx.stroke();
    ctx.lineCap = 'butt';
    oval(6, -31, 8, 3.2, shade, -0.5); // kulaklar
    oval(29, -31, 8, 3.2, shade, 0.5);
    oval(17, -30, 9.5, 12.5, wool);
    oval(17.5, -23, 7, 5.5, '#f0d3bd'); // burun
    shape([[12, -19], [22, -19], [17, -7]], shade); // sakal
    circle(15, -24, 0.9, '#6b4a3c'); circle(20, -24, 0.9, '#6b4a3c');
    for (const eyeX of [12.8, 21.2]) {
      if (blink) { rect(eyeX - 3, -33, 6, 1.6, 1, '#2b1d17'); continue; }
      circle(eyeX, -32.5, !still && state.over ? 3.5 : 3, '#2b1d17');
      circle(eyeX + 1, -33.6, 1.1, '#fff');
    }
    if (!still && state.over) circle(17, -20.5, 2, '#7a3b34');
  }

  function accessories(worn) {
    if (worn.neck === 'ribbon') {
      shape([[13, -17], [5, -22], [5, -12]], '#e4475f'); shape([[13, -17], [21, -22], [21, -12]], '#e4475f');
      circle(13, -17, 2.5, '#b92f46');
    } else if (worn.neck === 'bell') {
      rect(7, -20, 17, 3.5, 2, '#8c4a32');
      circle(16, -13, 5, '#f4b824'); rect(12, -12, 8, 1.4, 0, '#a87708'); circle(16, -8.5, 1.6, '#a87708');
    } else if (worn.neck === 'scarf') {
      rect(5, -21, 21, 7, 3.5, '#d8433b');
      rect(7, -17, 6, 15, 2, '#d8433b');
      for (const y of [-12, -7]) rect(7, y, 6, 2, 0, '#fff0e0');
    }
    if (worn.eyes === 'glasses') {
      ctx.strokeStyle = '#2b1d17';
      ctx.lineWidth = 1.5;
      for (const x of [12.3, 21.7]) { ctx.beginPath(); ctx.arc(x, -31.5, 4.6, 0, Math.PI * 2); ctx.stroke(); }
      rect(16.4, -33, 1.6, 1.4, 0, '#2b1d17');
    }
    if (worn.head === 'flowers') {
      [[7, -41], [12, -45], [17.5, -46.5], [23, -45], [28, -41]].forEach(([x, y], i) => {
        circle(x, y, 3.6, ['#ff8fab', '#fff', '#c79bff', '#fff', '#ff8fab'][i]); circle(x, y, 1.3, '#ffd23f');
      });
    } else if (worn.head === 'cowboy') {
      oval(17, -43, 20, 4.5, '#7a4a26');
      rect(9, -57, 16, 14, 6, '#8f5a30');
      rect(9, -47, 16, 3.5, 0, '#4a2a14');
    } else if (worn.head === 'crown') {
      shape([[7, -41], [6, -56], [12, -48], [17, -59], [22, -48], [28, -56], [27, -41]], '#ffcc1f');
      rect(7, -44, 20, 4, 1, '#e3a400');
      circle(17, -47, 2.2, '#e4475f'); circle(11, -45, 1.5, '#4ab3e8'); circle(23, -45, 1.5, '#4ab3e8');
    }
  }

  // y ekran konumudur; still önizlemede sallanmayı ve göz kırpmayı kapatır.
  function sheep(x, y, kind, still, worn = progress.worn) {
    const [wool, shade] = COATS[kind];
    const sway = still || state.over ? 0 : Math.sin(clock * 4) * Math.min(0.05 + state.count * 0.008, 0.25);
    const blink = !still && !state.over && clock % 3.2 < 0.13;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    const size = kind === 'lamb' ? 0.92 : 1.15;
    ctx.scale(size, size);
    if (kind.startsWith('goat')) {
      goatBody(kind, wool, shade, still);
      goatHead(kind, wool, shade, blink, still);
      accessories(worn);
      ctx.restore();
      return;
    }
    for (const legX of [-12, -5, 3, 10]) rect(legX, -11, 4, 11, 2, '#4a372f');
    circle(-19, -21, 5, wool); // kuyruk
    for (const [cx, cy, r] of [[-12, -19, 10], [-7, -28, 10], [3, -30, 10], [12, -21, 10], [3, -15, 10], [-7, -15, 10]]) {
      circle(cx, cy + 1.5, r, shade); // gölge
      circle(cx, cy, r, wool);
    }
    circle(-1, -22, 11, wool);
    oval(5, -35, 7, 3.5, '#4a372f', 0.5);   // kulaklar
    oval(28, -35, 7, 3.5, '#4a372f', -0.5);
    oval(17, -30, 11, 12, '#f6d7bd');       // yüz
    for (const [cx, cy, r] of [[11, -41, 5], [17, -43, 6], [23, -41, 5]]) circle(cx, cy, r, wool); // perçem
    for (const eyeX of [12.5, 21.5]) {
      if (blink) { rect(eyeX - 3, -32, 6, 1.6, 1, '#2b1d17'); continue; }
      const r = !still && state.over ? 3.8 : 3.2;     // oyun bitince şaşırır
      circle(eyeX, -31.5, r, '#2b1d17');
      circle(eyeX + 1, -32.8, 1.2, '#fff');
    }
    oval(9.5, -25, 2.8, 1.8, '#f29a9a');    // yanaklar
    oval(24.5, -25, 2.8, 1.8, '#f29a9a');
    if (!still && state.over) circle(17, -22.5, 2.4, '#7a3b34');
    else {
      ctx.strokeStyle = '#7a3b34';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(17, -25, 3, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
    if (kind === 'hat' && !worn.head) {
      oval(17, -44, 17, 4, '#d9a54a');
      rect(9, -55, 16, 12, 6, '#e8bb5c');
      rect(9, -47, 16, 4, 1, '#c4473a');
    }
    accessories(worn);
    ctx.restore();
  }

  // Kule yükseldikçe gündüz → gün batımı → gece.
  const SKY = [
    { at: 0, top: '#6cbcf0', bottom: '#cdeefb' },
    { at: 12, top: '#5f93e6', bottom: '#ffd27a' },
    { at: 24, top: '#7b3fa8', bottom: '#ff6f3c' },
    { at: 32, top: '#3d2a78', bottom: '#f25c7a' },
    { at: 40, top: '#141c42', bottom: '#4a4a86' },
  ];

  function mix(a, b, t) {
    const part = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    return `rgb(${[0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t)).join(',')})`;
  }

  // Yalnızca yükseklerde görünür; kulenin arkasında, kenarlarda süzülür.
  function flyers(level, sideways, night) {
    const fade = (from) => Math.max(0, Math.min((level - from) / 3, 1));
    const span = L.WORLD + sideways * 2 + 80;

    ctx.globalAlpha = fade(5) * (1 - night);
    ctx.strokeStyle = '#3f3a55';
    ctx.lineWidth = 3;
    for (const [lead, y] of [[0, 230], [-42, 258], [-70, 218]]) {
      const x = ((clock * 26 + lead + 200) % span) - sideways - 40;
      const flap = Math.sin(clock * 8 + lead) * 4;
      ctx.beginPath();
      ctx.moveTo(x - 14, y - flap * 1.6); ctx.quadraticCurveTo(x - 5, y - 7, x, y);
      ctx.quadraticCurveTo(x + 5, y - 7, x + 14, y - flap * 1.6);
      ctx.stroke();
    }

    ctx.globalAlpha = fade(10);
    const bx = 318 + Math.sin(clock * 0.4) * 8, by = 250 + Math.sin(clock * 0.9) * 10;
    ctx.strokeStyle = '#6b4a2c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx - 14, by + 18); ctx.lineTo(bx - 6, by + 40);
    ctx.moveTo(bx + 14, by + 18); ctx.lineTo(bx + 6, by + 40);
    ctx.stroke();
    oval(bx, by, 24, 28, '#e4574c');
    oval(bx, by, 13, 28, '#ffd25e');
    oval(bx, by, 4, 28, '#e4574c');
    rect(bx - 7, by + 38, 14, 11, 3, '#8c5a32');

    ctx.globalAlpha = fade(16) * (1 - night);
    const kx = 46 + Math.sin(clock * 1.3) * 10, ky = 490 + Math.cos(clock * 1.7) * 8;
    ctx.strokeStyle = '#ffffffaa';
    ctx.beginPath();
    ctx.moveTo(kx, ky + 20); ctx.quadraticCurveTo(kx - 8, ky + 48, kx + 4, ky + 70);
    ctx.stroke();
    shape([[kx, ky - 20], [kx + 15, ky], [kx, ky + 20], [kx - 15, ky]], '#3fb6a8');
    shape([[kx, ky - 20], [kx + 15, ky], [kx, ky]], '#f2845c');
    shape([[kx - 15, ky], [kx, ky], [kx, ky + 20]], '#f2845c');
    ctx.globalAlpha = 1;
  }

  function scenery(sideways) {
    const level = Math.min(sky, SKY[SKY.length - 1].at);
    let i = 0;
    while (i < SKY.length - 2 && level > SKY[i + 1].at) i += 1;
    const a = SKY[i], b = SKY[i + 1], t = (level - a.at) / (b.at - a.at);
    const gradient = ctx.createLinearGradient(0, 0, 0, viewH);
    gradient.addColorStop(0, mix(a.top, b.top, t));
    gradient.addColorStop(1, mix(a.bottom, b.bottom, t));
    ctx.fillStyle = gradient;
    ctx.fillRect(-sideways, 0, L.WORLD + sideways * 2, viewH);

    // yıldızlar
    const night = Math.max(0, Math.min((level - 26) / 12, 1));
    ctx.globalAlpha = night;
    for (let n = 0; n < 40; n++) circle((n * 97) % L.WORLD, (n * 53) % Math.round(viewH * 0.65), n % 3 ? 1 : 1.8, '#fff');

    // güneş alçalır, gece yerini aya bırakır
    ctx.globalAlpha = 1 - night;
    const sunY = 100 + Math.min(level / 30, 1) * viewH * 0.4;
    circle(34 - sideways * 0.5, sunY, 32, '#fff3b055');
    circle(34 - sideways * 0.5, sunY, 23, level > 18 ? '#ffb14a' : '#ffe27a');
    ctx.globalAlpha = night;
    circle(38, 140, 20, '#f4f1d8');
    circle(47, 134, 17, mix(a.top, b.top, t));

    // bulutlar
    ctx.globalAlpha = 0.85 - night * 0.65;
    const span = L.WORLD + sideways * 2 + 140;
    for (const [start, y, size, v] of [[40, 190, 1, 8], [230, 120, 0.7, 5], [330, 300, 0.85, 11]]) {
      const x = ((start + clock * v) % span) - sideways - 70;
      const cy = y + cam * 0.15;
      for (const [dx, dy, r] of [[-24, 4, 15], [-6, -5, 21], [17, 0, 17], [33, 6, 11]]) circle(x + dx * size, cy + dy * size, r * size, '#fff');
      rect(x - 38 * size, cy + 4 * size, 80 * size, 15 * size, 8 * size, '#fff');
    }
    ctx.globalAlpha = 1;
    flyers(level, sideways, night);

    landscape(sideways, night);
  }

  // Dalgalı tepe: base çevresinde iki sinüsün toplamı.
  const crest = (x, base, amp, period, phase) =>
    base - amp * Math.sin(x / period + phase) - amp * 0.4 * Math.sin(x / (period * 0.43) + phase * 2);

  function hill(sideways, base, amp, period, phase, top, bottom) {
    const fill = ctx.createLinearGradient(0, base - amp * 1.4, 0, base + 90);
    fill.addColorStop(0, top);
    fill.addColorStop(1, bottom);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-sideways, viewH);
    for (let x = -sideways; x <= L.WORLD + sideways + 6; x += 6) ctx.lineTo(x, crest(x, base, amp, period, phase));
    ctx.lineTo(L.WORLD + sideways + 6, viewH);
    ctx.fill();
  }

  function tree(x, y, size) {
    rect(x - 2.5 * size, y - 16 * size, 5 * size, 18 * size, 2, '#7a5134');
    circle(x, y - 26 * size, 13 * size, '#4f8f3f');
    circle(x - 9 * size, y - 19 * size, 9 * size, '#5a9c46');
    circle(x + 9 * size, y - 20 * size, 9 * size, '#478238');
    circle(x - 4 * size, y - 30 * size, 6 * size, '#72b355');
  }

  function windmill(x, y) {
    shape([[x - 11, y + 4], [x - 6, y - 46], [x + 6, y - 46], [x + 11, y + 4]], '#f3ead8');
    shape([[x - 9, y - 45], [x, y - 58], [x + 9, y - 45]], '#b5574a');
    rect(x - 3, y - 10, 6, 14, 3, '#8c6a4a');
    ctx.save();
    ctx.translate(x, y - 45);
    ctx.rotate(clock * 0.7);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      rect(-1, -34, 2, 34, 0, '#8c6a4a');
      rect(1, -33, 8, 24, 1, '#fffaf0');
    }
    ctx.restore();
    circle(x, y - 45, 3, '#6b4a2c');
  }

  function landscape(sideways, night) {
    const g = toY(0);
    const left = -sideways, right = L.WORLD + sideways;
    // uzak katmanlar kuleden daha yavaş kayar
    const far = ground() + cam * 0.35, mid = ground() + cam * 0.65;

    hill(sideways, far - 118, 24, 62, 1.2, '#a9c6d8', '#c4dcc8');
    hill(sideways, far - 80, 17, 47, 4.1, '#96bfa0', '#b3d59a');

    hill(sideways, mid - 58, 14, 58, 2.6, '#93c862', '#76b04c');
    // tarla şeritleri
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left, mid + 40);
    for (let x = left; x <= right + 6; x += 6) ctx.lineTo(x, crest(x, mid - 58, 14, 58, 2.6) + 14);
    ctx.lineTo(right + 6, mid + 40);
    ctx.clip();
    for (let i = -6; i < 16; i++) {
      shape([[180 + i * 16, mid - 90], [180 + i * 16 + 7, mid - 90], [180 + i * 52 + 24, mid + 40], [180 + i * 52, mid + 40]],
        i % 2 ? '#e8c65a99' : '#d9ad3f66');
    }
    ctx.restore();
    windmill(298, crest(298, mid - 58, 14, 58, 2.6) + 4);
    for (const [x, size] of [[118, 0.55], [134, 0.42], [232, 0.5], [right - 14, 0.62]]) tree(x, crest(x, mid - 58, 14, 58, 2.6) + 5, size);

    hill(sideways, mid - 18, 9, 71, 0.3, '#7fbb4f', '#6aa843');

    // ön plan: ağaç, silo, ahır, çit
    tree(left + 16, g - 2, 1.5);
    silo(left + 112, g);
    barn(left + 30, g);
    fence(246, g, sideways);

    const grass = ctx.createLinearGradient(0, g, 0, g + 120);
    grass.addColorStop(0, '#7cbd49');
    grass.addColorStop(1, '#4f8c32');
    rect(left, g, right - left, viewH, 0, grass);
    rect(left, g, right - left, 5, 0, '#9bd463');
    oval(L.WORLD / 2, g + 3, 112, 9, '#00000026'); // kulenin gölgesi

    // çim tutamları ve çiçekler
    ctx.strokeStyle = '#3f7a28';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let n = 0; n < 26; n++) {
      const x = left + ((n * 83) % (right - left)), y = g + 14 + ((n * 37) % 92);
      ctx.moveTo(x - 4, y - 5); ctx.lineTo(x, y); ctx.lineTo(x, y - 8); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 5);
    }
    ctx.stroke();
    for (let n = 0; n < 14; n++) {
      const x = left + ((n * 131 + 27) % (right - left)), y = g + 18 + ((n * 53) % 80);
      for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) circle(x + dx, y + dy, 2.4, n % 3 ? '#fff' : '#ffb3c1');
      circle(x, y, 2, '#ffd23f');
    }

    // gece manzara da kararır, ahır penceresi yanar
    if (night > 0) {
      ctx.globalAlpha = night * 0.45;
      const dusk = ctx.createLinearGradient(0, far - 230, 0, far - 110);
      dusk.addColorStop(0, '#0b123800');
      dusk.addColorStop(1, '#0b1238');
      rect(left, far - 230, right - left, viewH, 0, dusk);
      ctx.globalAlpha = night;
      circle(left + 30 + 32, g - 64, 5, '#ffd66b');
      ctx.globalAlpha = 1;
    }
  }

  function shape(points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  }

  function silo(x, g) {
    const fill = ctx.createLinearGradient(x, 0, x + 30, 0);
    fill.addColorStop(0, '#dfe6ea');
    fill.addColorStop(1, '#9fadb8');
    rect(x, g - 94, 30, 96, 3, fill);
    oval(x + 15, g - 94, 15, 11, '#b5574a');
    for (let y = g - 76; y < g - 4; y += 20) rect(x, y, 30, 2, 0, '#7f8d99');
  }

  function barn(x, g) {
    rect(x, g - 56, 76, 58, 2, '#c4473a');
    for (let px = x + 8; px < x + 76; px += 10) rect(px, g - 56, 1.5, 58, 0, '#a93a30');
    shape([[x - 7, g - 54], [x + 10, g - 82], [x + 38, g - 95], [x + 66, g - 82], [x + 83, g - 54]], '#6f332e');
    shape([[x, g - 55], [x + 15, g - 77], [x + 38, g - 88], [x + 61, g - 77], [x + 76, g - 55]], '#c4473a');
    circle(x + 32, g - 64, 8, '#fff6e6');
    circle(x + 32, g - 64, 5, '#5a3524');
    rect(x + 20, g - 38, 36, 40, 2, '#fff6e6');
    rect(x + 23, g - 35, 30, 37, 1, '#8c4a32');
    ctx.strokeStyle = '#fff6e6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 23, g - 35); ctx.lineTo(x + 53, g);
    ctx.moveTo(x + 53, g - 35); ctx.lineTo(x + 23, g);
    ctx.stroke();
  }

  function fence(x, g, sideways) {
    const end = L.WORLD + sideways;
    rect(x, g - 24, end - x, 4, 2, '#d8bd8c');
    rect(x, g - 12, end - x, 4, 2, '#d8bd8c');
    for (let px = x; px < end; px += 22) {
      rect(px, g - 30, 6, 32, 2, '#f1dcb2');
      rect(px + 4, g - 30, 2, 32, 1, '#c9a870');
    }
  }

  function text(value, x, y, size, color = '#4a3414') {
    ctx.font = `800 ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    if (color === '#fff') {
      ctx.strokeStyle = '#3a2a1acc';
      ctx.lineWidth = Math.max(3, size / 9);
      ctx.lineJoin = 'round';
      ctx.strokeText(value, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  // ---- ana sayfa ve koyun paneli ----
  function preview(kind, hidden, worn) {
    const small = document.createElement('canvas');
    small.width = 160; small.height = 144;
    const game = ctx;
    ctx = small.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    sheep(38, 70, kind, true, hidden ? NOTHING : worn);
    if (hidden) { // kilitli hayvan yalnızca gölge olarak görünür
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = '#3b2f4f';
      ctx.fillRect(0, 0, 80, 72);
      ctx.globalCompositeOperation = 'source-over';
      text('?', 40, 52, 24, '#fff');
    }
    ctx = game;
    return small;
  }

  // ---- yolculuk hedefleri ----
  function leaf(x, y) { oval(x, y, 7, 4, '#5da23a', -0.5); }
  const GOAL_ART = {
    apple(x, y) { circle(x - 5, y, 11, '#d8362f'); circle(x + 5, y, 11, '#e8483f'); rect(x - 1, y - 17, 3, 8, 1, '#6b4423'); leaf(x + 7, y - 14); circle(x + 6, y - 4, 3, '#ffffff88'); },
    pear(x, y) { oval(x, y + 3, 13, 12, '#c6cf3e'); oval(x, y - 8, 8, 10, '#c6cf3e'); rect(x - 1, y - 24, 3, 8, 1, '#6b4423'); leaf(x + 7, y - 21); circle(x + 4, y, 3, '#ffffff77'); },
    cherry(x, y) { rect(x - 7, y - 16, 2, 14, 1, '#4c7a2a'); rect(x + 5, y - 16, 2, 14, 1, '#4c7a2a'); circle(x - 7, y + 1, 9, '#b81f3a'); circle(x + 7, y + 3, 9, '#d12c48'); circle(x + 4, y, 2.5, '#ffffff99'); leaf(x, y - 17); },
    hive(x, y) { for (const [dy, rx] of [[-12, 9], [-4, 13], [4, 14], [12, 10]]) oval(x, y + dy, rx, 6, dy % 8 ? '#e9ab2c' : '#f4c14a'); circle(x, y + 6, 4, '#5a3a10'); oval(x + 19, y - 8, 4, 3, '#2b2b2b'); oval(x + 19, y - 12, 3, 2, '#ffffffcc'); },
    kitten(x, y) {
      shape([[x - 13, y - 6], [x - 11, y - 20], [x - 3, y - 11]], '#e8913c');
      shape([[x + 13, y - 6], [x + 11, y - 20], [x + 3, y - 11]], '#e8913c');
      circle(x, y - 2, 13, '#f2a24a');
      oval(x, y + 3, 7, 5, '#fff1dc');
      circle(x - 5, y - 4, 3, '#2b1d17'); circle(x + 5, y - 4, 3, '#2b1d17');
      circle(x - 4, y - 5, 1, '#fff'); circle(x + 6, y - 5, 1, '#fff');
      circle(x, y + 1, 2, '#e06b7a');
    },
  };

  // Hedef boşta durmaz: yerden yükselen ağacın dalındadır (meyve dala asılı, yavru kedi dalda oturur).
  function tree(gx, gy, sits) {
    const trunk = 352, branch = sits ? gy + 15 : gy - 24;
    shape([[trunk - 9, ground() + cam + 6], [trunk - 5, gy - 50], [trunk + 9, gy - 50], [trunk + 14, ground() + cam + 6]], '#7a5230');
    for (const [dx, dy, r] of [[2, -62, 30], [-24, -50, 22], [24, -46, 24], [-44, -38, 14]]) circle(trunk + dx, branch + dy + 14, r, dx % 4 ? '#5c9a3a' : '#6fae45');
    shape([[trunk, branch - 7], [gx - 16, branch - 2], [gx - 16, branch + 3], [trunk, branch + 9]], '#7a5230');
    leaf(gx - 18, branch - 4);
  }

  // Hedef ekranda kalır: uzaktayken üst yazıların altında durur.
  const goalY = () => Math.max(toY((level().height + 1) * BH + 14), 215 + safeTop);

  function smallCanvas(paint) {
    const small = document.createElement('canvas');
    small.width = 96; small.height = 96;
    const game = ctx;
    ctx = small.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    paint();
    ctx = game;
    return small;
  }

  // ---- yolculuk ekranları ----
  const anyPanel = () => [panel, settingsPanel, modePanel, mapPanel, choicePanel, levelPanel, resultPanel, shopPanel].some((p) => !p.hidden);
  const STARS = (n) => '★'.repeat(n).padEnd(3, '☆');
  const element = (tag, text, className) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (className) e.className = className;
    return e;
  };
  const tapped = () => performance.now() - modesAt >= GUARD_MS; // ekran açılır açılmaz gelen ikinci dokunuş sayılmaz

  function show(screen) {
    for (const p of [modePanel, mapPanel, choicePanel, levelPanel, resultPanel, shopPanel, panel, settingsPanel]) p.hidden = p !== screen;
    modesAt = performance.now();
    home.inert = true;
  }

  function openChoice() {
    show(choicePanel);
    $('yolculukYazi').textContent = `Bölüm ${J.current(trip)} · ★ ${J.total(trip)}/${J.LEVELS.length * 3}`;
  }

  // Durakların haritadaki yeri (yüzde, piksel): aşağıdan yukarı kıvrılan yol.
  const SPOT = (i) => ({ x: [50, 76, 62, 30, 24, 50, 76, 64, 34, 50][i], y: 1110 - i * 116 });

  function openMap(walkFrom) {
    show(mapPanel);
    const next = J.current(trip), got = J.total(trip);
    $('haritaDurum').textContent = `★ ${got}/${J.LEVELS.length * 3} · 🍀 ${P.balance(progress)}`;
    const done = trip.medals.every((m) => m);
    $('kapi').textContent = done && got >= J.NEXT_GATE ? '🔓 Rüzgârlı Tepe kapısı açıldı! Yeni bölümler yakında.'
      : `🔒 Rüzgârlı Tepe (yakında) · Kapı için 10 bölüm ve ★ ${J.NEXT_GATE} gerekir. Sende ★ ${got}`;
    const points = J.LEVELS.map((_, i) => SPOT(i));
    $('yolCizgi').innerHTML = `<svg viewBox="0 0 100 1180" preserveAspectRatio="none"><polyline points="${points.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="#e8cf8f" stroke-width="26" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/><polyline points="${points.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="#fff8" stroke-width="3" stroke-dasharray="8 10" vector-effect="non-scaling-stroke"/></svg>`;
    $('duraklar').replaceChildren(...J.LEVELS.map((def, i) => {
      const button = element('button');
      button.type = 'button';
      button.disabled = !J.unlocked(trip, def.n);
      button.className = def.n === next && !trip.medals[i] ? 'sirada' : '';
      button.style.left = points[i].x + '%';
      button.style.top = points[i].y + 'px';
      const kind = def.kind === 'time' ? '⏱ ' : def.kind === 'final' ? '🐾 ' : def.kind === 'narrow' ? '↔ ' : '';
      button.append(element('b', button.disabled ? '🔒' : def.n), element('span', trip.medals[i] ? STARS(trip.medals[i]) : ''), element('small', kind + def.name));
      button.addEventListener('click', () => { if (tapped()) openLevel(def.n); });
      return button;
    }));
    const walker = $('gezgin');
    walker.replaceChildren(preview(progress.sheep, false, progress.worn));
    const place = (n) => { walker.style.left = points[n - 1].x + '%'; walker.style.top = points[n - 1].y + 'px'; };
    const focus = () => { const node = $('duraklar').children[next - 1]; if (node && node.scrollIntoView) node.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    if (walkFrom && walkFrom !== next) { // koyun yeni durağa yürür
      place(walkFrom);
      walker.className = 'yuruyor';
      setTimeout(() => { place(next); focus(); }, 350);
      setTimeout(() => { walker.className = ''; }, 2000);
      [0, 0.3, 0.6, 0.9, 1.2, 1.5].forEach((d) => tone(420, 0.06, 'triangle', 0.35 + d));
    } else {
      walker.className = '';
      place(next);
      setTimeout(focus, 0);
    }
  }

  function openLevel(n) {
    if (!J.unlocked(trip, n)) return;
    levelNo = n;
    const def = level();
    if (n >= J.HELPER_FROM && G.gift(wallet)) store('balyaGelir', wallet);
    show(levelPanel);
    $('bolumBaslik').textContent = `Bölüm ${n}` + (def.kind === 'time' ? ' · Süreli' : def.kind === 'narrow' ? ' · Dar balya' : def.kind === 'final' ? ' · Final' : '');
    $('bolumResim').replaceChildren(smallCanvas(() => GOAL_ART[def.goal](24, 26)));
    $('bolumHedef').textContent = `${def.height} balya diz: ${def.name}` + (def.time ? ` · ${def.time} saniye` : '');
    $('bolumKosul').replaceChildren(
      element('li', '★☆☆  Bölümü bitir'),
      element('li', `★★☆  ${def.silver} tam isabet`),
      element('li', `★★★  ${def.goldAt} tam isabet, yardımcısız`));
    $('bolumNot').textContent = n === J.HELPER_FROM ? 'Yeni: Keçi yardımı! Balyayı ıskalarsan keçi yakalar, bölüm baştan başlamaz. Sana 3 tane hediye.' : def.gold.length ? 'Altın balyaya tam isabet 2 isabet sayılır.' : '';
    showHelpers();
  }

  function showHelpers() {
    const usable = G.ITEMS.filter((i) => i.id !== 'devam' && (i.id !== 'keci' || levelNo >= J.HELPER_FROM));
    $('yardimcilar').replaceChildren(...usable.map((item) => {
      const have = wallet.items[item.id], on = picked[item.id] && have > 0;
      const button = element('button');
      button.type = 'button';
      button.disabled = !have;
      button.setAttribute('aria-pressed', String(on));
      button.append(element('span', `${item.name}: ${item.about}`), element('b', !have ? 'Yok' : on ? `✓ ${have}` : `${have} adet`));
      button.addEventListener('click', () => { picked[item.id] = !picked[item.id]; showHelpers(); });
      return button;
    }));
  }

  function playLevel(n) {
    if (!J.unlocked(trip, n)) return;
    mode = 'journey';
    levelNo = n;
    wakeAudio();
    reset();
    show(null);
    home.inert = false;
    home.hidden = true;
    soundButton.hidden = false;
  }

  function showResult() {
    shown = true;
    const def = level(), won = state.won;
    show(resultPanel);
    $('sonucBaslik').textContent = won ? (def.kind === 'final' ? `${def.name} kurtuldu!` : `Bölüm ${levelNo} tamam!`)
      : def.time && !state.timeLeft ? 'Süre doldu!' : 'Kule yıkıldı!';
    $('yildizlar').replaceChildren(...[1, 2, 3].map((i) => {
      const star = element('span', '★', won && medal >= i ? 'dolu' : '');
      star.style.animationDelay = `${0.3 + i * 0.45}s`;
      if (won && medal >= i) { tone(440 + i * 220, 0.3, 'sine', 0.3 + i * 0.45); }
      return star;
    }));
    const missing = medal === 1 ? def.silver - state.perfects : def.goldAt - state.perfects;
    $('sonucNot').textContent = !won ? `${state.count}/${def.height} balya · ${def.height - state.count} balya kalmıştı`
      : medal === 3 ? `Kusursuz! ${state.perfects} tam isabet`
      : missing > 0 ? `${medal + 1} yıldız için ${missing} tam isabet daha gerekiyordu` : '3 yıldız için yardımcısız bitir';
    $('sonucOdul').textContent = reward ? `🍀 +${reward}` : '';
    const next = $('sonraki'), go = $('devam');
    next.hidden = !won;
    $('paylasSonuc').hidden = !won;
    $('paylasSonuc').textContent = 'Paylaş';
    go.hidden = won || state.revived;
    go.textContent = wallet.items.devam ? `Devam et (${wallet.items.devam} hakkın var)` : `Devam et · 🍀 ${G.ITEMS.find((i) => i.id === 'devam').price}`;
    go.disabled = !wallet.items.devam && P.balance(progress) < G.ITEMS.find((i) => i.id === 'devam').price;
    const colors = ['#ffc814', '#e8483f', '#6fae3f', '#4f9bd9', '#ff8fb0'];
    $('konfeti').replaceChildren(...(won ? Array.from({ length: 16 + medal * 14 }, (_, i) => {
      const bit = element('i');
      bit.style.left = `${(i * 37) % 100}%`;
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = `${(i % 12) * 0.12}s`;
      return bit;
    }) : []));
    if (won) buzz([30, 60, 30, 60, 80]);
  }

  function carryOn() {
    if (!tapped()) return;
    if (!wallet.items.devam && !G.buy(wallet, progress, 'devam')) return;
    if (!L.revive(state)) return;
    G.use(wallet, 'devam');
    store('balyaGelir', wallet); save();
    shown = false; overAt = 0;
    show(null);
    home.inert = false;
    startedAt = performance.now();
  }

  // ---- dükkân ----
  function openShop(from) {
    shopBack = from;
    show(shopPanel);
    fillShop();
  }

  function fillShop() {
    $('kasa').textContent = `Kasanda 🍀 ${P.balance(progress)}`;
    const row = (label, price, disabled, onTap) => {
      const button = element('button');
      button.type = 'button';
      button.disabled = disabled;
      button.append(element('span', label), element('b', price));
      button.addEventListener('click', () => { if (tapped()) { onTap(); store('balyaGelir', wallet); save(); fillShop(); } });
      return button;
    };
    $('urunler').replaceChildren(...G.ITEMS.map((i) =>
      row(`${i.name}: ${i.about} (sende ${wallet.items[i.id]})`, `🍀 ${i.price}`, P.balance(progress) < i.price, () => G.buy(wallet, progress, i.id))));
    $('paketler').replaceChildren(...G.PACKS.map((p) => {
      const taken = p.once && wallet.bought.includes(p.id);
      return row(p.name, taken ? 'Alındı' : testShop ? 'Dene' : 'Yakında', taken || !testShop, () => G.purchase(wallet, progress, p.id));
    }), row('Koleksiyon paketi: özel koyun ve aksesuarlar', 'Yakında', true, () => {}));
  }

  function closeShop() {
    if (shopBack === 'level') openLevel(levelNo);
    else if (shopBack === 'map') openMap();
    else showHome();
  }

  // Yedi günlük seri: dolu kutular girilen günler, 7. gün +3.
  function showLogin() {
    const run = progress.login.run, filled = ((run - 1) % 7) + 1;
    const title = document.createElement('b');
    title.textContent = `Giriş serisi: ${run} gün` + (loginGain ? ` · bugün 🍀 +${loginGain}` : '');
    const row = document.createElement('div');
    row.className = 'gunler';
    row.append(...Array.from({ length: 7 }, (_, i) => {
      const day = document.createElement('span');
      day.className = i < filled ? 'dolu' : '';
      day.textContent = i === 6 ? '+3' : String(i + 1);
      return day;
    }));
    document.getElementById('seri').replaceChildren(title, row);
  }

  const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const ICONS = {
    classic: svg('<rect x="4" y="15" width="16" height="6" rx="2"/><rect x="6" y="9" width="12" height="6" rx="2"/><rect x="8" y="3" width="8" height="6" rx="2"/>'),
    daily: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>'),
    time: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'),
    master: svg('<path d="M3 18h18M4 15 3 6l5 4 4-6 4 6 5-4-1 9z"/>'),
  };

  function openModes() {
    const today = todayKey();
    document.getElementById('modlar').replaceChildren(...M.LIST.map((m) => {
      const button = document.createElement('button');
      button.type = 'button';
      const name = document.createElement('b');
      name.textContent = m.name;
      const about = document.createElement('span');
      about.textContent = m.about;
      const info = document.createElement('small');
      const record = m.id === 'classic' ? best : M.bestOf(modes, m.id, today);
      const stars = '●'.repeat(M.medal(m.id, record)).padEnd(3, '○');
      info.textContent = `${m.id === 'daily' ? `Kalan hak ${M.triesLeft(modes, today)} · Bugün ${record}` : `Rekor ${record}`} · Madalya ${stars}`;
      const icon = document.createElement('i');
      icon.className = 'simge ' + m.id;
      icon.innerHTML = ICONS[m.id];
      button.disabled = m.id === 'daily' && !M.triesLeft(modes, today);
      button.append(icon, name, about, info);
      button.addEventListener('click', () => { if (performance.now() - modesAt >= GUARD_MS) play(m.id); }); // çift dokunuş
      return button;
    }));
    shareDailyButton.hidden = !M.bestOf(modes, 'daily', today);
    shareDailyButton.textContent = 'Bugünün en iyisini paylaş';
    modesAt = performance.now();
    modePanel.hidden = false;
    home.inert = true;
  }

  function play(id) {
    if (id === 'daily' && !M.triesLeft(modes, todayKey())) return;
    mode = id;
    wakeAudio();
    reset();
    modePanel.hidden = true;
    home.hidden = true;
    soundButton.hidden = false;
  }

  // Android paketinde sistemin paylaşma penceresi, tarayıcıda navigator.share; ikisi de yoksa kopyalanır.
  function send(label, message) {
    const text = window.OYUN_LINKI ? `${message}\n${window.OYUN_LINKI}` : message;
    const native = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Paylas;
    if (native) { native.paylas({ text }).catch(() => {}); return; }
    if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }
    Promise.resolve().then(() => navigator.clipboard.writeText(text))
      .then(() => { label.textContent = 'Kopyalandı ✓'; }, () => { label.textContent = 'Kopyalanamadı'; });
  }

  // Günün kulesinde günün en iyisi, diğer modlarda biten turun skoru paylaşılır.
  function shareScore(label, id, day) {
    if (id === 'journey') {
      send(label, `🌾 Balya Kulesi · Yolculukta ${levelNo}. bölümü ${medal} yıldızla geçtim. Sen geçebilir misin?`);
      return;
    }
    const [y, m, d] = day.split('-');
    const name = M.LIST.find((x) => x.id === id).name;
    const what = id === 'daily' ? `${name} ${d}.${m}.${y}: ${M.bestOf(modes, 'daily', day)} puan` : `${name}: ${L.score(state)} puan`;
    send(label, `🌾 Balya Kulesi · ${what}. Sen kaç yaparsın?`);
  }

  function showHome() {
    mode = 'classic';
    reset();
    modePanel.hidden = true;
    mapPanel.hidden = choicePanel.hidden = levelPanel.hidden = resultPanel.hidden = shopPanel.hidden = true;
    shareButton.hidden = true;
    panel.hidden = true;
    home.hidden = false;
    home.inert = false;
    homeButton.hidden = true;
    settingsPanel.hidden = true;
    soundButton.hidden = true;
    const today = todayKey(), goal = P.goal(today), daily = P.today(progress, today);
    showLogin();
    document.getElementById('paylasYazi').textContent = 'Paylaş';
    document.getElementById('yildiz').textContent = `★ ${J.total(trip)}/${J.LEVELS.length * 3} · 🍀 ${P.balance(progress)}`;
    const card = document.getElementById('hedef');
    card.className = daily.done ? 'tamam' : '';
    const title = document.createElement('b');
    title.textContent = daily.done ? 'Günün görevi tamamlandı ✓' : 'Günün görevi · 🍀 +1';
    const detail = daily.done ? 'Yarın yeni görev gelir.' : `${goal.text} (${Math.min(daily.have, goal.target)}/${goal.target})`;
    const bar = document.createElement('div'), fill = document.createElement('i');
    bar.className = 'cubuk';
    fill.style.width = `${daily.done ? 100 : Math.min(100, (daily.have / goal.target) * 100)}%`;
    bar.append(fill);
    card.replaceChildren(title, document.createElement('br'), detail, bar);
    const records = R.summary(days, today, best);
    document.getElementById('rekorlar').replaceChildren(...[['Bugün', records.day], ['Bu ay', records.month], ['Bu yıl', records.year], ['Tümü', records.all]].map(([name, value]) => {
      const box = document.createElement('div');
      const number = document.createElement('b');
      number.textContent = value;
      box.append(number, name);
      return box;
    }));
    document.getElementById('secili').replaceChildren(preview(progress.sheep, false, progress.worn));
  }

  function card(picture, label, pressed, disabled, onTap) {
    const button = document.createElement('button');
    button.type = 'button';
    button.disabled = disabled;
    button.setAttribute('aria-pressed', String(pressed));
    button.append(picture, label);
    button.addEventListener('click', () => { onTap(); save(); openPanel(); });
    return button;
  }

  function openPanel() {
    const next = P.ANIMALS.find((a) => !P.unlocked(progress, a.id));
    const animal = (a) => {
      const locked = !P.unlocked(progress, a.id);
      // Yalnızca sıradaki hayvanın kaç yıldız istediği görünür.
      const label = !locked ? a.name : a === next ? `??? · 🍀 ${progress.stars}/${a.stars}` : '???';
      return card(preview(a.id, locked, progress.worn), label, progress.sheep === a.id, locked, () => P.choose(progress, a.id));
    };
    for (const [id, kind] of [['liste', 'sheep'], ['keciler', 'goat']]) {
      document.getElementById(id).replaceChildren(...P.ANIMALS.filter((a) => a.kind === kind).map(animal));
    }
    document.getElementById('bakiye').textContent = `Harcanabilir: 🍀 ${P.balance(progress)}`;
    document.getElementById('aksesuarlar').replaceChildren(...P.ACCESSORIES.map((a) => {
      const owned = progress.owned.includes(a.id), worn = progress.worn[a.slot] === a.id;
      const asking = !owned && armed && armed.key === a.id;
      const label = asking ? `Emin misin? 🍀 ${a.price}` : `${a.name} · ${worn ? 'Takılı ✓' : owned ? 'Tak' : '🍀 ' + a.price}`;
      const picture = preview(progress.sheep, false, { ...NOTHING, [a.slot]: a.id });
      return card(picture, label, worn, !owned && P.balance(progress) < a.price, () => {
        if (owned || confirmed(a.id)) P.tapAccessory(progress, a.id);
      });
    }));
    panel.hidden = false;
    home.inert = true;
  }

  function hud() {
    text(String(L.score(state)), L.WORLD / 2, 70, 58, '#fff');
    const clockText = mode === 'time' ? `Süre ${Math.ceil(state.timeLeft)} · ` : '';
    text(`${clockText}Rekor: ${modeBest()}`, L.WORLD / 2, 100, 18, '#fff');
    if (messageLeft > 0 && !state.over) text(message, L.WORLD / 2, 134, 24, '#fff');
    if (toastLeft > 0 && !state.over) text(toast, L.WORLD / 2, 162, 22, '#fff');
    if (state.over) {
      rect(50, 150, 260, 215, 18, '#fffaf0');
      text(mode === 'time' && !state.timeLeft ? 'Süre doldu' : 'Oyun bitti', 180, 195, 28);
      text('Skor: ' + L.score(state), 180, 235, 22);
      text(message || 'Rekor: ' + modeBest(), 180, 263, 16);
      text(M.medalText(mode, L.score(state)), 180, 288, 15);
      if (outOfTries()) text('Yarın yeni kule', 180, 335, 18);
      else if (performance.now() - overAt >= L.RESTART_MS) {
        rect(95, 307, 170, 40, 20, '#6fae3f');
        text(mode === 'daily' ? `Tekrar (${M.triesLeft(modes, runDay)} hak)` : 'Tekrar oyna', 180, 334, 18, '#fff');
      }
    }
  }

  function journeyHud() {
    const def = level();
    text(`${state.count}/${def.height}`, L.WORLD / 2, 70, 52, '#fff');
    text(`Bölüm ${levelNo} · ${def.name}` + (def.time ? ` · ${Math.ceil(state.timeLeft)} sn` : ''), L.WORLD / 2, 99, 18, '#fff');
    text(`İsabet ${state.perfects} · ★★ ${def.silver} · ★★★ ${def.goldAt}`, L.WORLD / 2, 121, 15, '#fff');
    if (messageLeft > 0 && !state.over) text(message, L.WORLD / 2, 150, 22, '#fff');
    if (toastLeft > 0 && !state.over) text(toast, L.WORLD / 2, 176, 18, '#fff');
    if (caught) text('Keçi kurtardı!', L.WORLD / 2, 215, 34, '#fff');
    if (levelNo >= J.HELPER_FROM && !state.over) { // büyük keçi rozeti, sol altta
      const y = viewH - safeTop - 78, ready = state.helper;
      rect(6, y, 168, 68, 18, ready ? '#fffaf0' : '#d8d2c4');
      ctx.save();
      ctx.globalAlpha = ready ? 1 : 0.35;
      ctx.translate(38, y + 56);
      ctx.scale(0.95, 0.95);
      sheep(0, 0, 'goat', true, NOTHING);
      ctx.restore();
      text(ready ? 'Keçi hazır' : state.helped ? 'Kullanıldı' : 'Keçi yok', 120, y + 30, 16);
      text(ready ? '1 ıskayı kurtarır' : '', 120, y + 48, 11);
    }
  }

  function draw() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * offsetX, 0);
    scenery(offsetX / scale);
    state.stack.forEach((b, i) => {
      const y = toY((i + 1) * BH);
      if (y < viewH && y + BH > 0) bale(b.x, (i + 1) * BH, b.w, i, b.gold);
    });
    for (const p of pieces) bale(p.x, p.h, p.w, p.seed, p.gold);

    const top = state.stack[state.stack.length - 1];
    const topHeight = state.stack.length * BH;
    let sx = top.x + top.w / 2, sy = toY(topHeight);
    if (mode === 'journey') {
      tree(GOAL_X, goalY(), level().goal === 'kitten');
      GOAL_ART[level().goal](GOAL_X, goalY());
      if (state.won) { // koyun hedefe zıplar
        const p = Math.min((performance.now() - overAt) / HOP_MS, 1);
        sx += (GOAL_X - 48 - sx) * p;
        sy += (goalY() + 24 - sy) * p - Math.sin(p * Math.PI) * 60;
      }
    }
    sheep(sx, sy, progress.sheep);
    if (caught) { // keçi koşup balyayı yakalar, sonra götürür
      const p = caught.t / CATCH_S, run = Math.min(p / 0.35, 1), leave = Math.max(0, (p - 0.65) / 0.35);
      const gx = -50 + (caught.x + 50) * run - leave * 260, gy = toY(caught.h) + 40 - Math.sin(run * Math.PI) * 30;
      bale(gx - 45, caught.h - 6 + (toY(caught.h) - gy), 90, 3, false);
      ctx.save(); ctx.translate(gx, gy); ctx.scale(1.3, 1.3); sheep(0, 0, 'goat', true, NOTHING); ctx.restore();
    }

    if (!home.hidden) return; // ana sayfada yalnızca manzara ve koyun

    if (!state.over) {
      const t = falling ? Math.min(falling.t / FALL, 1) : 0;
      const height = topHeight + BH + HOVER * (1 - t * t);
      if (state.special === 'gold') glow(state.moving.x, toY(height), state.moving.w);
      bale(state.moving.x, height, state.moving.w, state.stack.length, state.special === 'gold');
      if (state.special === 'gold') sparkle(state.moving.x, toY(height), state.moving.w);
      if (state.special === 'crow') crow(state.moving.x + state.moving.w / 2, toY(height));
      if (state.special === 'wind') wind();
    }

    if (flyaway) crow(flyaway.x, toY(flyaway.h));

    if (state.count === 0 && !state.over && !falling) text('Bırakmak için dokun', L.WORLD / 2, toY(-48), 21, '#fff');
    ctx.save();
    ctx.translate(0, safeTop); // üst yazılar çentiğin altında kalır
    if (mode === 'journey') journeyHud();
    else hud();
    ctx.restore();
  }

  function frame(now) {
    const elapsed = last === null ? 0 : (now - last) / 1000;
    const dt = Math.min(elapsed, L.MAX_DT);
    last = now;
    update(dt, Math.min(elapsed, 0.25)); // saat yavaş telefonda da gerçek zamanla gider
    draw();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.isPrimary) tap(); });
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.target.tagName === 'BUTTON' || !home.hidden || anyPanel()) return;
    e.preventDefault();
    if (!e.repeat) tap();
  });
  function toggle(key) {
    settings[key] = !settings[key];
    store('balyaAyar', settings);
    showSettings();
  }
  soundButton.addEventListener('click', () => { toggle('sound'); soundButton.blur(); });
  document.getElementById('sesAyar').addEventListener('click', () => toggle('sound'));
  document.getElementById('titresimAyar').addEventListener('click', () => { toggle('vibrate'); buzz(30); });
  document.getElementById('ayarlar').addEventListener('click', () => { armed = null; resetButton.textContent = 'İlerlemeyi sıfırla'; showSettings(); settingsPanel.hidden = false; home.inert = true; });
  document.getElementById('ayarKapat').addEventListener('click', () => { showHome(); });
  resetButton.addEventListener('click', () => {
    if (!confirmed('reset')) { // yanlışlıkla silmeyi önler
      resetButton.textContent = 'Emin misin? Her şey silinecek';
      return;
    }
    const tries = modes.daily; // harcanan günlük haklar sıfırlamayla geri gelmez
    best = 0; days = {}; progress = P.newProgress(); modes = M.parse(null); trip = J.parse(null); wallet = G.parse(null);
    try { for (const key of ['balyaRekor', 'balyaGunler', 'balyaIlerleme', 'balyaModlar', 'balyaYolculuk', 'balyaGelir']) localStorage.removeItem(key); } catch (e) { /* depolama kapalı */ }
    if (tries.used) { modes.daily = { ...tries, best: 0 }; store('balyaModlar', modes); }
    showHome();
  });
  sheepButton.addEventListener('click', () => { armed = null; sheepButton.blur(); openPanel(); });
  document.getElementById('kapat').addEventListener('click', () => { showHome(); });
  $('oyna').addEventListener('click', (e) => { e.currentTarget.blur(); openChoice(); });
  $('yolculukSec').addEventListener('click', () => { if (tapped()) openMap(); });
  $('secimKapat').addEventListener('click', () => { showHome(); });
  $('basla').addEventListener('click', () => { if (tapped()) playLevel(levelNo); });
  $('bolumGeri').addEventListener('click', () => openMap());
  $('bolumDukkan').addEventListener('click', () => openShop('level'));
  $('haritaDukkan').addEventListener('click', () => openShop('map'));
  $('dukkan').addEventListener('click', () => openShop('home'));
  $('dukkanKapat').addEventListener('click', closeShop);
  $('sonraki').addEventListener('click', () => { if (tapped()) { const from = levelNo; showHome(); openMap(from); } });
  $('tekrar').addEventListener('click', () => { if (tapped()) { showHome(); openLevel(levelNo); } });
  $('sonucHarita').addEventListener('click', () => { if (tapped()) { showHome(); openMap(); } });
  $('devam').addEventListener('click', carryOn);
  $('paylasSonuc').addEventListener('click', () => shareScore($('paylasSonuc'), 'journey', runDay));
  $('digerModlar').addEventListener('click', (e) => { e.currentTarget.blur(); choicePanel.hidden = true; openModes(); });
  $('haritaKapat').addEventListener('click', () => { showHome(); });
  document.getElementById('modKapat').addEventListener('click', () => { showHome(); });
  shareButton.addEventListener('click', () => { shareButton.blur(); shareScore(shareButton, mode, runDay); });
  document.getElementById('paylasOyun').addEventListener('click', () => {
    send(document.getElementById('paylasYazi'), '🌾 Balya Kulesi: balyaları diz, koyunu yükselt. Sen de dene!');
  });
  shareDailyButton.addEventListener('click', () => shareScore(shareDailyButton, 'daily', todayKey()));
  homeButton.addEventListener('click', () => { homeButton.blur(); showHome(); });
  // Android geri tuşu (MainActivity çağırır): false dönerse uygulama arka plana alınır.
  window.oyunGeri = () => {
    if (!shopPanel.hidden) { closeShop(); return true; }
    if (!levelPanel.hidden || !resultPanel.hidden) { showHome(); openMap(); return true; }
    if (home.hidden && mode === 'journey') { showHome(); openMap(); return true; }
    if (home.hidden || anyPanel()) { showHome(); return true; }
    return false;
  };
  window.addEventListener('resize', resize);
  window.addEventListener('pointerup', () => { if (audio) wakeAudio(); }); // iOS dokunuşu burada sayar

  showSettings();
  showHome();
  resize();
  requestAnimationFrame(frame);
})();
