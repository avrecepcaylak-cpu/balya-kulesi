// Ekran, dokunma, ses ve rekor kaydı. Kurallar logic.js içinde.
(function () {
  const L = window.Logic, P = window.Progress, R = window.Records, M = window.Modes, J = window.Journey, D = window.Dukkan;
  const C = window.Cizim, Mz = window.Manzara, U = window.Ufuk;
  const $ = (id) => document.getElementById(id);
  const mapPanel = $('haritaPanel'), choicePanel = $('secimPanel'), rivalPanel = $('meydanPanel'), levelPanel = $('bolumPanel'), resultPanel = $('sonucPanel'), shopPanel = $('dukkanPanel'), livesPanel = $('canPanel'), aboutPanel = $('hakkindaPanel'), splash = $('acilis');
  const shareButton = document.getElementById('paylas');
  const settingsPanel = document.getElementById('ayarPanel');
  const resetButton = document.getElementById('sifirla');
  const home = document.getElementById('ana');
  const homeButton = document.getElementById('anasayfa');
  const canvas = document.getElementById('oyun');
  let ctx = canvas.getContext('2d'); // koyun önizlemesi için geçici değişir
  const soundButton = document.getElementById('ses');
  const BH = 34;          // balya yüksekliği
  const HOVER = 114;      // kayan balyanın kuleden yüksekliği
  const FALL = 0.16;      // düşme süresi (sn)
  const BALLOON_FALL = 0.75, SLIDE_S = 0.6;
  const VERSION = '3.0';
  const HOP_MS = 800;     // bölüm sonunda hedefe zıplama
  const LOSE_MS = 900;
  const CATCH_S = 1.1;    // keçinin balyayı yakalama gösterisi (sn)
  const START_YONCA = 10;
  const GUARD_MS = 300;   // yeni turda ilk dokunuş için bekleme
  const VIEW_W = 470, VIEW_H = 870; // oyun dünyasından geniş: kamera uzaktan bakar

  let state, pieces, flyaway, falling, overAt, cam, message, messageLeft;
  let viewH = 640, scale = 1, offsetX = 0, clock = 0, last = null, sky = 0;
  let audio = null, runGold = 0, startedAt = 0, runDay = '', safeTop = 0, startBest = 0, startDayBest = 0, loginGain = 0, modesAt = 0;
  let best = 0;
  try { best = L.parseBest(localStorage.getItem('balyaRekor')); } catch (e) { /* depolama kapalı */ }

  let progress, runPerfects = 0, toast = '', toastLeft = 0, newPlayer = false;
  try { newPlayer = !localStorage.getItem('balyaIlerleme') && !localStorage.getItem('balyaGelir'); } catch (e) { /* depolama kapalı */ }
  try { progress = P.parse(localStorage.getItem('balyaIlerleme')); } catch (e) { progress = P.newProgress(); }

  // ---- ayarlar ve dönemlik rekorlar ----
  let settings = { sound: true, vibrate: true }, days = {};
  try { settings = { ...settings, ...JSON.parse(localStorage.getItem('balyaAyar')) }; } catch (e) { /* bozuk ya da kapalı */ }
  try { days = R.parse(localStorage.getItem('balyaGunler')); } catch (e) { /* depolama kapalı */ }
  const todayKey = () => R.dayKey(new Date());

  let mode = 'classic', modes = M.parse(null);
  try { modes = M.parse(localStorage.getItem('balyaModlar')); } catch (e) { /* depolama kapalı */ }

  let trip = J.parse(null), levelNo = 1, reward = 0, medal = 0;
  try { trip = J.parse(localStorage.getItem('balyaYolculuk')); } catch (e) { /* depolama kapalı */ }
  const level = () => J.LEVELS[levelNo - 1];
  let dk = D.yeni();
  try { dk = D.coz(localStorage.getItem('balyaGelir')); } catch (e) { /* depolama kapalı */ }
  const picked = { keci: true };
  let shake = 0, landing = null, bursts = [], shown = false, collapsed = false, slide = null, wonAt = 0, caught = null, shopBack = null, tab = 'yardim', tryOn = { sheep: null, items: {} }, note = '', used = [], landedAt = -9;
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

  // Yonca kasası ilerleme kaydında durur; dükkân kuralları onun üstünde çalışır.
  function spend(fn) {
    dk.yonca = P.balance(progress);
    const before = dk.yonca, result = fn(dk), diff = dk.yonca - before;
    if (diff > 0) progress.stars += diff; else progress.spent -= diff;
    save();
    store('balyaGelir', dk);
    return result;
  }
  const clockText = (ms) => { const sec = Math.max(0, Math.ceil(ms / 1000)); return [sec / 3600, (sec / 60) % 60, sec % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); };
  // Deneme: yalnızca kendi bilgisayarında, adrese ?sinirsiz yazınca canlar azalmaz; kayda işlenmez.
  const endless = !!(window.location && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) && /[?&]sinirsiz/.test(window.location.search));
  const lives = () => { D.canGuncelle(dk, Date.now()); return endless ? D.CAN_SAYISI : dk.can; };
  const statusLine = () => `🍀 ${P.balance(progress)} · ❤ ${lives()}/3` + (dk.can < 3 ? ` (${clockText(dk.bekle - Date.now())})` : '');
  const sheepLook = (id) => C.KOYUNLAR.find((k) => k.id === id) || C.KOYUNLAR[0];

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

  // Günün ilk girişi: ana sayfada ya da tur başında bir kez.
  function claimLogin() {
    const gain = P.visit(progress, todayKey());
    if (gain) { loginGain = gain; save(); }
    return gain;
  }

  function reset() {
    runPerfects = 0; runGold = 0; toastLeft = 0; visitor = null; visited = false;
    startedAt = performance.now();
    runDay = todayKey(); // görev, turun başladığı güne sayılır
    startBest = modeBest();
    startDayBest = R.summary(days, todayKey(), 0).day;
    const gain = claimLogin();
    if (gain) { toast = `Günlük giriş 🍀 +${gain}`; toastLeft = 2; }
    shareButton.textContent = 'Skoru paylaş';
    let def = null;
    used = [];
    if (mode === 'journey') def = buildLevel();
    reward = 0; medal = 0; shown = false; caught = null; collapsed = false; slide = null; wonAt = 0; shake = 0; bursts = []; landing = null;
    state = L.newGame(Math.random, mode, def);
    if (used.length) state.helped = true;
    landedAt = -9;
    pieces = []; flyaway = null; falling = null; overAt = 0; cam = 0; message = ''; messageLeft = 0;
  }

  const usable = (id, def) => ({ keci: def.n >= J.HELPER_FROM, kalkan: def.wind > 0, korkuluk: def.crow, tuz: def.ice > 0, devam: false, bayrak: false, sandik: false })[id] ?? true;

  // Seçili koyunun özelliği ve seçilen yardımcılar bölümün kurallarını değiştirir.
  function buildLevel() {
    const base = level(), def = { ...base }, me = dk.secili;
    const on = (id) => picked[id] && dk.cep[id] > 0 && usable(id, base);
    if (me === 'kuzu') def.slow = 5;
    if (me === 'kara') def.crow = false;
    if (me === 'suffolk') def.tol = base.tol + 4;
    if (me === 'merinos') def.ice = 0;
    if (me === 'koc') def.wind = base.wind / 2;
    if (me === 'altin') def.forgive = true;
    if (on('genis')) def.width = base.width + 30;
    if (on('yavas')) def.slow = 10;
    if (on('merdiven')) def.ladder = 2;
    if (on('kalkan')) def.wind = 0;
    if (on('korkuluk')) def.crow = false;
    if (on('tuz')) def.ice = 0;
    if (on('bal')) def.honey = true;
    def.helper = on('keci');
    used = ['genis', 'yavas', 'merdiven', 'kalkan', 'korkuluk', 'tuz', 'bal'].filter(on); // ilk balyada harcanır
    return def;
  }

  // Telefonda kasmasın diye tuval en çok 1,5 kat çözünürlükte çizilir.
  const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight, ratio = dpr();
    canvas.width = w * ratio; canvas.height = h * ratio;
    scale = Math.min(w / VIEW_W, h / VIEW_H);
    viewH = h / scale;
    const inset = window.getComputedStyle ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ust')) : 0;
    safeTop = (inset || 0) / scale;
    offsetX = (w - L.WORLD * scale) / 2;
    cam = camTarget();
  }

  const ground = () => viewH - 120;
  const camTarget = () => state ? Math.max(0, state.stack.length * BH + HOVER + BH - (ground() - 300 - safeTop)) : 0;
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
      if (mode !== 'journey' && performance.now() - overAt >= L.RESTART_MS) reset();
      return; // yolculukta seçim sonuç ekranından yapılır
    }
    if (performance.now() - startedAt < GUARD_MS) return; // "Yeni oyun"a çift dokunuş
    if (!falling) {
      if (mode === 'journey' && !state.started && used.length) spend((d) => used.forEach((id) => D.kullan(d, id)));
      falling = { t: 0, time: state.special === 'balloon' ? BALLOON_FALL : state.special === 'heavy' ? FALL * 0.6 : FALL };
      tone(330, 0.08, 'triangle');
    }
  }

  function finish() {
    overAt = performance.now();
    message = ''; // önceki "Tam isabet!" bitiş ekranında kalmasın
    if (mode === 'journey') {
      if (state.won) winLevel();
      else if (!endless) spend((d) => D.canHarca(d, Date.now()));
      return;
    }
    if (L.score(state) > startBest) message = 'Yeni rekor!';
    else if (mode === 'classic' && L.score(state) > startDayBest) message = 'Bugünün rekoru!';
  }

  function winLevel() {
    medal = J.starsFor(level(), state.perfects, state.helped);
    wonAt = clock;
    reward = J.finish(trip, levelNo, medal);
    if (reward) reward += dk.secili === 'gul' ? 1 : 0; // yalnızca ilk 3 yıldızda
    store('balyaYolculuk', trip);
    if (reward) { progress.stars += reward; save(); }
  }

  function land() {
    falling = null;
    const off = L.sway(state);
    const moving = { ...state.moving, x: state.moving.x + state.drift - off }; // kule koordinatında
    const loose = (x, w, seed, more) => ({ x: x + off, w, h: height + BH, v: 0, seed, ...more }); // kopan parça ekran koordinatında
    const below = state.stack[state.stack.length - 1];
    const height = state.stack.length * BH;
    const special = state.special;
    const result = L.drop(state);
    if (result === 'saved') {
      spend((d) => D.kullan(d, 'keci'));
      caught = { t: 0, x: Math.max(60, Math.min(moving.x + moving.w / 2, L.WORLD - 60)), h: height + BH };
      tone(440, 0.12, 'triangle'); tone(330, 0.18, 'triangle', 0.1);
      buzz(40);
      return;
    }
    if (result === 'topple') {
      collapsed = true;
      state.stack.forEach((b, i) => { if (i) pieces.push({ x: b.x + off, w: b.w, h: (i + 1) * BH, v: -60 - (i % 5) * 40, vx: Math.sign(L.lean(state)) * (30 + i * 9), seed: i, gold: b.gold }); });
      tone(150, 0.5, 'sawtooth'); tone(90, 0.7, 'sawtooth', 0.2);
      buzz([80, 40, 120]);
      finish();
      return;
    }
    if (result === 'shield') {
      pieces.push(loose(moving.x, moving.w, state.stack.length));
      message = '🍀 Kalkan seni kurtardı!'; messageLeft = 1.2;
      tone(523, 0.2, 'sine'); tone(659, 0.25, 'sine', 0.1);
      return;
    }
    if (result === 'forgiven') {
      pieces.push(loose(moving.x, moving.w, state.stack.length));
      message = 'Altın koyun affetti!'; messageLeft = 1;
      tone(523, 0.2, 'sine');
      return;
    }
    if (result === 'miss') {
      pieces.push(loose(moving.x, moving.w, state.stack.length, { gold: special === 'gold' }));
      tone(160, 0.35, 'sawtooth'); tone(110, 0.5, 'sawtooth', 0.15);
      buzz([60, 40, 90]);
      if (state.over) finish();
      else { message = `Iskaladın! -${L.TIME_PENALTY} sn`; messageLeft = 1; }
      return;
    }
    landedAt = clock;
    const placed = state.stack[state.stack.length - 1];
    if (state.glide) { slide = { dx: state.glide, t: 0 }; tone(1200, 0.35, 'sine', 0.05); }
    const burst = (color, count) => { bursts.push({ x: placed.x + off, w: placed.w, h: height + BH / 2, t: 0, color, count }); };
    if (special === 'heavy') { // yere vuruş: sarsıntı ve toz
      shake = 0.45;
      burst('#c9a877', 14);
      tone(80, 0.35, 'square'); buzz(80);
    }
    if (special === 'gold' && result === 'perfect') burst('#ffd23f', 18);
    if (special === 'clover' && result === 'perfect') burst('#6fdc5a', 12);
    if (special === 'ice') burst('#e6f7ff', 10);
    landing = { t: 0, perfect: result === 'perfect' };
    if (state.saved && state.saved.count === state.count) { toast = `🚩 Ara kayıt: ${state.count}. balya`; toastLeft = 2; tone(784, 0.2, 'sine', 0.15); }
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
    if (special === 'gold') surprise = result !== 'perfect' ? 'Altın balya! +3' : mode === 'journey' ? 'Altın! Balya eski genişliğinde' : 'Altın tam isabet! +8';
    if (special === 'heavy' && mode === 'journey') surprise = result === 'perfect' ? 'Güm! Kule doğruldu' : 'Güm! Ağırlık dengeyi bozdu';
    if (special === 'clover' && result === 'perfect') surprise = '🍀 Kalkan kazandın!';
    if (special === 'ice') surprise = result === 'perfect' ? 'Buzda tam isabet!' : 'Vıjj, kaydı!';
    if (special === 'crow') {
      flyaway = { x: moving.x + moving.w / 2, h: height + BH };
      if (result === 'perfect') surprise = mode === 'journey' ? 'Karga kaçtı! 2 sayıldı' : 'Karga kaçtı! +2';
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
    moving.x += state.glide; // buzlu balya kaydığı yerden kırpılır
    const from = Math.max(moving.x, below.x), to = Math.min(moving.x + moving.w, below.x + below.w);
    if (from > moving.x) pieces.push(loose(moving.x, from - moving.x, state.count));
    if (moving.x + moving.w > to) pieces.push(loose(to, moving.x + moving.w - to, state.count));
    tone(220, 0.1, 'square');
  }

  function update(dt, elapsed) {
    if (!home.hidden && !anyPanel() && runDay !== todayKey()) showHome();
    if (!livesPanel.hidden) $('canSure').textContent = lives() ? `Canın: ${dk.can}/3` : `Sıradaki can: ${clockText(dk.bekle - Date.now())}`;
    clock += dt;
    if (home.hidden) L.tick(state, elapsed);
    if (falling) {
      falling.t += dt;
      if (falling.t >= falling.time) land();
    } else if (home.hidden) {
      L.step(state, dt);
    }
    if (home.hidden && !falling) L.expire(state);
    if (state.over && !overAt) finish(); // süre doldu: aynı karede, dokunuştan önce
    const ended = mode !== 'journey' && home.hidden && state.over && performance.now() - overAt >= L.RESTART_MS;
    homeButton.hidden = !ended;
    shareButton.hidden = !ended;
    if (ended) placeOverButtons();
    if (mode === 'journey' && home.hidden && state.over && !shown && !anyPanel() && performance.now() - overAt >= (state.won ? HOP_MS : LOSE_MS)) showResult();
    if (caught) { caught.t += dt; if (caught.t > CATCH_S) caught = null; }
    for (const p of pieces) { p.v += 1400 * dt; p.h -= p.v * dt; p.x += (p.vx || 0) * dt; }
    if (slide) { slide.t += dt; if (slide.t > SLIDE_S) slide = null; }
    shake = Math.max(0, shake - dt);
    if (landing) { landing.t += dt; if (landing.t > 0.5) landing = null; }
    for (const b of bursts) b.t += dt;
    bursts = bursts.filter((b) => b.t < 0.7);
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
  const KIND_TONES = { heavy: ['#7d808a', '#b9bcc6', '#474a54'], clover: ['#97c244', '#d6ee8a', '#5c8a22'], ice: ['#9fd4ee', '#e6f7ff', '#5f9fc4'], fast: ['#e8743a', '#ffb070', '#a84a18'], zig: ['#c48ae0', '#e8c4f8', '#80509e'] };
  const ROPE = { heavy: '#565a60', fast: '#8a1c1c', zig: '#4a2470', ice: '#2f6f94' };
  function bale(x, height, w, seed, gold, kind) {
    const y = toY(height), h = BH - 1;
    const [body, light, dark] = gold ? ['#ffc814', '#fff3a0', '#c98a00'] : KIND_TONES[kind] || TONES[(seed * 7 + (seed >> 2)) % TONES.length];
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
        rect(at, y, 5, h, 0, ROPE[kind] || '#9a6226');
        rect(at + 1, y, 1.5, h, 0, '#d59a55');
      }
    }
    rect(x, y + h - 4, w, 4, 0, '#4a2a0033');
    rect(x + 4, y + 2, Math.max(0, w - 8), 2, 1, '#ffffff55');
    if (w > 26) { // yan kesitte saman sarmalı ve üstte ışık: hacim
      rect(x + w - 11, y, 11, h, 0, '#00000024');
      rect(x, y, 5, h, 0, '#ffffff30');
      ctx.strokeStyle = dark; ctx.lineWidth = 1.2;
      for (const r of [3, 7]) { ctx.beginPath(); ctx.ellipse(x + w - 7, y + h / 2, r * 0.55, r * 1.5, 0, 0, Math.PI * 2); ctx.stroke(); }
      rect(x, y, w, h * 0.3, 0, '#ffffff1f');
    }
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

  function mark(x, y, w, kind) {
    const mid = x + w / 2, cy = y + BH / 2;
    if (kind === 'fast') for (let i = 0; i < 3; i++) { rect(x - 30 - i * 5, y + 4 + i * 10, 24, 3, 2, '#ffffffcc'); rect(x + w + 6 + i * 5, y + 4 + i * 10, 24, 3, 2, '#ffffffcc'); }
    if (kind === 'fast') text('»»', mid, cy + 7, 20, '#fff');
    if (kind === 'zig') text('〰', mid, cy + 7, 24, '#fff');
    if (kind === 'ice') { text('❄', mid, cy + 8, 22, '#fff'); for (let i = 0; i < 4; i++) shape([[x + 12 + i * (w - 24) / 3 - 4, y + BH - 2], [x + 12 + i * (w - 24) / 3 + 4, y + BH - 2], [x + 12 + i * (w - 24) / 3, y + BH + 9 + (i % 2) * 4]], '#cdeeff'); }
    if (kind === 'heavy') text('50 kg', mid, cy + 5, 13, '#fff');
    if (kind === 'clover') C.yonca(ctx, mid, cy, 11);
  }

  // Kurtarılacak olan, hedef yükseklikte ağaçta, direkte ya da platformda bekler.
  function perch(def) {
    const left = def.n % 2 === 1, x = left ? 40 : L.WORLD - 40, side = left ? 1 : -1;
    const top = toY(def.height * BH) , base = toY(0) + 6, emoji = def.prize.split(' ')[0];
    const saved = state.won ? Math.min((clock - wonAt) / 0.7, 1) : 0;
    const ahead = top < safeTop + 300; // kurtarılacak henüz ekranın üstünde
    if (top < viewH + 40) {
      if (def.perch === 'agac') {
        shape([[x - 12, base], [x - 6, top + 8], [x + 6, top + 8], [x + 12, base]], '#7a5134');
        rect(x - 3, top + 8, 3, base - top, 1, '#9a6a44');
        for (let y = base - 90; y > top + 70; y -= 130) { rect(x - 26 * side, y, 30, 5, 3, '#7a5134'); oval(x - 28 * side, y - 4, 16, 11, '#4f8f3f'); }
        for (const [dx, dy, r, color] of [[-26, 26, 22, '#3f7a34'], [20, 30, 24, '#4f8f3f'], [-6, 44, 26, '#5a9c46']]) circle(x + dx, top + dy, r, color);
        rect(x - 34, top + 2, 68, 9, 4, '#8d5c30');
      } else if (def.perch === 'direk') {
        rect(x - 5, top, 10, base - top, 3, '#8d5c30');
        for (let y = top + 24; y < base; y += 58) rect(x - 7, y, 14, 7, 2, '#d8bd8c');
        rect(x - 32, top + 1, 64, 10, 4, '#a9754a');
        shape([[x - 26, top + 11], [x, top + 34], [x + 26, top + 11], [x + 19, top + 11], [x, top + 27], [x - 19, top + 11]], '#6d4423');
      } else {
        for (const dx of [-26, 22]) rect(x + dx, top, 6, base - top, 2, '#8d5c30');
        for (let y = top + 20; y < base - 40; y += 64) { ctx.strokeStyle = '#a9754a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 23, y); ctx.lineTo(x + 25, y + 46); ctx.moveTo(x + 25, y); ctx.lineTo(x - 23, y + 46); ctx.stroke(); }
        rect(x - 38, top, 76, 12, 4, '#c4915a');
        for (let dx = -34; dx <= 30; dx += 16) rect(x + dx, top - 20, 4, 22, 2, '#d8bd8c');
      }
      if (!saved && !ahead) {
        const bob = Math.sin(clock * 3) * 3;
        circle(x, top - 24 + bob, 25 + Math.sin(clock * 5) * 2, '#fff8d8cc');
        text(emoji, x, top - 12 + bob, 36, '#4a3414');
        rect(x - 30, top - 74 + bob, 60, 22, 11, '#fff');
        text('İmdat!', x, top - 58 + bob, 13, '#c0281e');
      }
    }
    if (ahead && !saved && !state.over) { // kenarda ok: ne kadar kaldı
      const y = viewH - 74, ax = L.WORLD - 40; // alt köşede: düşen balyayı kapatmasın
      rect(ax - 34, y, 68, 58, 16, '#fffaf0e6');
      text(emoji, ax, y + 30, 24);
      text(`▲ ${Math.max(0, def.height - state.count)} balya`, ax, y + 49, 11);
    }
    if (saved) { // kule boyu tamam: kurtarılan koyunun yanına atlar
      const t = state.stack[state.stack.length - 1];
      const tx = t.x + t.w / 2 + side * -46, ty = toY(state.stack.length * BH) - 8;
      text(emoji, x + (tx - x) * saved, top - 12 + (ty - top + 12) * saved - Math.sin(saved * Math.PI) * 70, 36);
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

  const COATS = { goat: ['#efe6d6', '#cbbca3'] };

  // Keçi gövdesi: kısa tüy, boynuz, sakal, dik kuyruk.
  function goatBody(wool, shade) {
    for (const legX of [-13, -6, 4, 11]) { rect(legX, -15, 3.5, 15, 1.5, shade); rect(legX - 0.5, -3, 4.5, 3, 1, '#3a2c25'); }
    shape([[-17, -24], [-24, -35], [-13, -29]], wool); // kuyruk
    oval(-2, -19, 18, 10.5, shade);
    oval(-2, -20.5, 18, 10, wool);
    shape([[6, -22], [12, -36], [23, -32], [15, -16]], wool); // boyun
  }

  function goatHead(wool, shade, blink) {
    ctx.strokeStyle = '#8a7a66';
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
      circle(eyeX, -32.5, 3, '#2b1d17');
      circle(eyeX + 1, -33.6, 1.1, '#fff');
    }
  }

  // Keçi yardımcısı (rozet ve kurtarma gösterisi).
  function goat(x, y) {
    const [wool, shade] = COATS.goat;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.15, 1.15);
    goatBody(wool, shade);
    goatHead(wool, shade, false);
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

  // ---- küçük koyun resmi ----
  function sheepPicture(id, worn, x = 62) {
    const small = document.createElement('canvas');
    small.width = 260; small.height = 220;
    const g = small.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    C.koyun(g, x, 103, 1, 0.8, { tur: sheepLook(id), tak: worn });
    return small;
  }

  // ---- yolculuk ekranları ----
  const anyPanel = () => [aboutPanel, settingsPanel, mapPanel, choicePanel, levelPanel, resultPanel, shopPanel, livesPanel, rivalPanel].some((p) => !p.hidden);
  const STARS = (n) => '★'.repeat(n).padEnd(3, '☆');
  const element = (tag, text, className) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (className) e.className = className;
    return e;
  };
  const tapped = () => performance.now() - modesAt >= GUARD_MS; // ekran açılır açılmaz gelen ikinci dokunuş sayılmaz

  function show(screen) {
    for (const p of [mapPanel, choicePanel, levelPanel, resultPanel, shopPanel, livesPanel, settingsPanel, aboutPanel, rivalPanel]) p.hidden = p !== screen;
    modesAt = performance.now();
    home.inert = true;
  }

  function openChoice() {
    show(choicePanel);
    $('yolculukYazi').textContent = `Bölüm ${J.current(trip)} · ${J.REGIONS[Math.floor((J.current(trip) - 1) / J.REGION)]}`;
    $('klasikYazi').textContent = `Iskalayana kadar diz · Rekor ${best}`;
    $('zamanYazi').textContent = `60 saniye · Rekor ${M.bestOf(modes, 'time', todayKey())}`;
  }

  // Durakların haritadaki yeri (yüzde).
  const SPOT = (i, cut) => ({ x: (Mz.DURAK[i][0] / 360) * 100, y: ((Mz.DURAK[i][1] - cut) / (Mz.MH - cut)) * 100 });
  let ground_ = null; // harita zemini bir kez çizilir

  function openMap(walkFrom) {
    show(mapPanel);
    const next = J.current(trip);
    $('haritaDurum').textContent = statusLine();
    const r = Math.floor((next - 1) / J.REGION), mine = J.regionStars(trip, r), full = J.REGION * 3, after = J.REGIONS[r + 1];
    $('kapi').textContent = !after ? `${J.REGIONS[r]} · ★ ${mine}/${full}`
      : J.gateOpen(trip, r + 1) ? '🔓 Sonraki diyarın kapısı açık' : `🔒 Sonraki diyar: bu diyarı bitir ve ★ ${J.NEXT_GATE} topla · Sende ★ ${mine}/${full}`;
    // oyuncu yalnızca geçtiği ve içinde bulunduğu kısmı görür; ilerisi sisli ve gizlidir
    const cut = r < J.REGIONS.length - 1 ? Math.round(Mz.sinir(r + 1) - 230) : 0, shownCount = (r + 1) * J.REGION;
    // harita ekranı boydan boya kaplar; duraklar ortadaki sütunda kalır
    const wide = window.innerWidth || 360, column = Math.min(wide, 480), side = Math.ceil(((wide - column) / 2) * (360 / column));
    const key = `${side}/${r}`;
    if (!ground_ || ground_.key !== key) {
      ground_ = document.createElement('canvas');
      ground_.key = key;
      const ratio = side ? 1 : 1.5;
      ground_.width = (360 + side * 2) * ratio; ground_.height = (Mz.MH - cut) * ratio;
      ground_.style.left = `${(-side / 360) * 100}%`;
      ground_.style.width = `${((360 + side * 2) / 360) * 100}%`;
      const g = ground_.getContext('2d');
      g.setTransform(ratio, 0, 0, ratio, side * ratio, -cut * ratio);
      Mz.harita(g, side);
      if (cut) Mz.sis(g, cut, Mz.sinir(r + 1) + 8, side);
    }
    $('yol').style.aspectRatio = `360 / ${Mz.MH - cut}`;
    $('yolCizgi').replaceChildren(ground_);
    const points = J.LEVELS.slice(0, shownCount).map((_, i) => SPOT(i, cut));
    $('duraklar').replaceChildren(...J.LEVELS.slice(0, shownCount).map((def, i) => {
      const button = element('button');
      button.type = 'button';
      button.disabled = !J.unlocked(trip, def.n);
      button.className = def.n === next && !trip.medals[i] ? 'sirada' : '';
      button.style.left = points[i].x + '%';
      button.style.top = points[i].y + '%';
      const kind = def.kind === 'time' ? '⏱ ' : def.kind === 'final' ? '🐾 ' : def.kind === 'narrow' ? '↔ ' : '';
      button.append(element('b', button.disabled ? '🔒' : def.n), element('span', trip.medals[i] ? STARS(trip.medals[i]) : ''), element('small', kind + def.name));
      button.addEventListener('click', () => { if (tapped()) openLevel(def.n); });
      return button;
    }));
    const walker = $('gezgin');
    walker.replaceChildren(sheepPicture(dk.secili, dk.takili));
    const place = (n) => { walker.style.left = points[n - 1].x + '%'; walker.style.top = points[n - 1].y + '%'; };
    const focus = () => { const node = $('duraklar').children[next - 1]; if (node && node.scrollIntoView) node.scrollIntoView({ block: 'center', behavior: walkFrom ? 'smooth' : 'auto' }); };
    if (walkFrom && walkFrom !== next && points[walkFrom - 1]) { // koyun yeni durağa yürür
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

  const has = (list) => list && list.length;
  const OBSTACLE = (def) => [def.wind && 'Rüzgâr', def.crow && 'Karga', def.ice && 'Buz', has(def.balloon) && 'Balon', has(def.zig) && 'Sarhoş balya', has(def.fast) && 'Hızlı balya', has(def.heavy) && 'Ağır balya'].filter(Boolean).join(' · ');

  function openLevel(n) {
    if (!J.unlocked(trip, n)) return;
    levelNo = n;
    const def = level();
    if (n >= J.HELPER_FROM && !dk.gift) spend((d) => { d.gift = true; d.cep.keci += 1; });
    show(levelPanel);
    $('bolumBaslik').textContent = `${n}. ${def.name}` + (def.kind === 'time' ? ' · Süreli' : def.kind === 'narrow' ? ' · Dar balya' : def.kind === 'final' ? ' · Final' : '');
    $('bolumResim').replaceChildren(element('div', def.prize.split(' ')[0]));
    $('bolumHedef').textContent = `${def.height} balya diz, kurtar: ${def.prize.slice(def.prize.indexOf(' ') + 1)}` + (def.time ? ` · ${def.time} saniye` : '');
    $('bolumKosul').replaceChildren(
      element('li', '★☆☆  Bölümü bitir'),
      element('li', `★★☆  ${def.silver} tam isabet`),
      element('li', `★★★  ${def.goldAt} tam isabet, yardımcısız` + (trip.medals[n - 1] === 3 ? '' : ' → 🍀 +1')),
      element('li', '⚖ Kule sallanır; çok eğrilirse devrilir'),
      ...(OBSTACLE(def) ? [element('li', '⚠ ' + OBSTACLE(def))] : []),
      ...((n - 1) % J.REGION === 0 || n === 3 ? J.NEW_KINDS[def.region].filter((k) => def[k].length).map((k) => element('li', `🆕 ${noteOf(k)[0]}: ${noteOf(k)[1]}`)) : []));
    const own = dk.secili === 'pamuk' ? '' : `Koyunun: ${D.KOYUN.find((k) => k.id === dk.secili).oz}. `;
    $('bolumNot').textContent = `💡 ${n === J.HELPER_FROM ? 'Keçi balyayı ıskalarsan yakalar. Sana 1 tane hediye.' : own + shopTip(def)} Dükkâna git ›`;
    showHelpers();
  }

  function showHelpers() {
    const def = level();
    $('yardimcilar').replaceChildren(...D.YARDIMCI.filter((y) => dk.cep[y.id] && usable(y.id, def)).map((y) => {
      const on = !!picked[y.id];
      const button = element('button');
      button.type = 'button';
      button.kod = y.id;
      button.setAttribute('aria-pressed', String(on));
      button.append(element('span', `${y.simge} ${y.ad}: ${y.oz}`), element('b', on ? `✓ ${dk.cep[y.id]}` : `${dk.cep[y.id]} adet`));
      button.addEventListener('click', () => { picked[y.id] = !picked[y.id]; showHelpers(); });
      return button;
    }));
  }

  function playLevel(n) {
    if (!J.unlocked(trip, n)) return;
    levelNo = n;
    if (!lives()) { openLives(); return; }
    mode = 'journey';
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
    $('sonucBaslik').textContent = won ? `${def.prize} kurtuldu!`
      : state.toppled ? 'Kule devrildi!' : def.time && !state.timeLeft ? 'Süre doldu!' : 'Balya boşa gitti!';
    $('yildizlar').replaceChildren(...[1, 2, 3].map((i) => {
      const star = element('span', '★', won && medal >= i ? 'dolu' : '');
      star.style.animationDelay = `${0.3 + i * 0.45}s`;
      if (won && medal >= i) { tone(440 + i * 220, 0.3, 'sine', 0.3 + i * 0.45); }
      return star;
    }));
    $('tekrar').textContent = won || lives() ? 'Tekrar dene' : 'Canların bitti';
    const missing = medal === 1 ? def.silver - state.perfects : def.goldAt - state.perfects;
    $('sonucNot').textContent = !won ? `${state.count}/${def.height} balya · 1 can gitti, kalan ${lives()}`
      : medal === 3 ? `Kusursuz! ${state.perfects} tam isabet`
      : missing > 0 ? `${medal + 1} yıldız için ${missing} tam isabet daha gerekiyordu` : '3 yıldız için yardımcısız bitir';
    $('sonucOdul').textContent = reward ? `🍀 +${reward}` : won && trip.medals[levelNo - 1] < 3 ? '🍀 Yonca için 3 yıldız gerekir: tekrar dene!' : '';
    const next = $('sonraki'), go = $('devam');
    next.hidden = !won;
    $('paylasSonuc').hidden = !won;
    $('paylasSonuc').textContent = 'Paylaş';
    go.hidden = won || state.revived;
    const price = D.YARDIMCI.find((y) => y.id === 'devam').fiyat;
    go.textContent = dk.cep.devam ? `Devam et (${dk.cep.devam} hakkın var)` : `Devam et · 🍀 ${price}`;
    go.disabled = !dk.cep.devam && P.balance(progress) < price;
    const back = $('araKayit'), cost = D.YARDIMCI.find((y) => y.id === 'bayrak').fiyat;
    back.hidden = won || !state.saved;
    if (!back.hidden) {
      back.textContent = `🚩 ${state.saved.count}. balyadan sürdür` + (dk.cep.bayrak ? ` (${dk.cep.bayrak} hakkın var)` : ` · 🍀 ${cost}`);
      back.disabled = !dk.cep.bayrak && P.balance(progress) < cost;
    }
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

  // id: 'devam' (düştüğün yerden) ya da 'bayrak' (son ara kayıttan)
  function carryOn(id) {
    if (!tapped()) return;
    const price = D.YARDIMCI.find((y) => y.id === id).fiyat;
    if (!dk.cep[id] && P.balance(progress) < price) return;
    if (!(id === 'bayrak' ? L.resume : L.revive)(state)) return;
    spend((d) => { if (!d.cep[id]) D.yardimci(d, id); D.kullan(d, id); if (!endless) D.canVer(d, 1); }); // can geri gelir
    shown = false; overAt = 0; collapsed = false; pieces = [];
    show(null);
    home.inert = false;
    startedAt = performance.now();
  }

  // ---- dükkân ----
  // Parayla satış bağlanana kadar paket sekmesi gizlidir (yalnızca deneme adresinde görünür).
  const packs = testShop || !!window.SATIS_ACIK;
  const TABS = [['koyun', 'sekmeKoyun'], ['sus', 'sekmeSus'], ['yardim', 'sekmeYardim'], ['yonca', 'sekmeYonca']].filter(([id]) => id !== 'yonca' || packs);
  $('sekmeYonca').hidden = !packs;

  function openShop(from, which = 'yardim') {
    shopBack = from;
    tab = which;
    note = '';
    tryOn = { sheep: null, items: {} };
    armed = null;
    show(shopPanel);
    fillShop();
  }

  function setTab(id) {
    tab = id; note = ''; armed = null;
    fillShop();
    shopPanel.scrollTop = 0;
  }

  // Sağa sola kaydırınca komşu sekmeye geçilir.
  let swipe = null;
  function swiped(dx, dy) {
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const i = TABS.findIndex(([id]) => id === tab) + (dx < 0 ? 1 : -1);
    if (TABS[i]) setTab(TABS[i][0]);
  }

  function productPicture(id, count) {
    const small = document.createElement('canvas');
    small.width = 260; small.height = 220;
    const c = small.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    C.urun(c, id, count);
    return small;
  }

  const shortfall = (price) => `${price - P.balance(progress)} yonca eksik`;

  function shopCard({ code, picture, name, about, label, disabled, selected, onTap, onTry }) {
    const box = element('div', undefined, selected ? 'urun secili' : 'urun');
    box.kod = code;
    if (picture) {
      if (onTry) picture.addEventListener('click', () => { onTry(); note = 'Denemedesin: satın almazsan kalmaz'; fillShop(); });
      box.append(picture);
    }
    box.append(element('b', name), element('small', about || ''));
    const button = element('button', label);
    button.type = 'button';
    button.disabled = !!disabled;
    button.addEventListener('click', () => { if (tapped()) { onTap(); fillShop(); } });
    box.append(button);
    box.dugme = button;
    return box;
  }

  // Kalıcı ürünlerde ikinci dokunuş onaylar.
  function buyKept(key, owned, price, action) {
    note = '';
    if (!owned && P.balance(progress) < price) { note = shortfall(price); return; }
    if (!owned && !confirmed(key)) { note = 'Satın almak için bir daha dokun'; return; }
    spend(action);
  }

  function fillShop() {
    $('kasa').textContent = `🍀 ${P.balance(progress)}   ❤ ${lives()}/3`;
    for (const [id, button] of TABS) $(button).setAttribute('aria-pressed', String(id === tab));
    const out = [];
    const grid = (title, cards) => {
      if (title) out.push(element('h3', title));
      const g = element('div', undefined, 'raf');
      g.append(...cards);
      out.push(g);
    };
    const shownSheep = tryOn.sheep || dk.secili;
    if (tab === 'koyun') {
      grid('', D.KOYUN.map((k) => {
        const owned = dk.koyunlar.includes(k.id), selected = dk.secili === k.id;
        const asking = !owned && armed && armed.key === k.id;
        return shopCard({ code: k.id, picture: sheepPicture(k.id, dk.takili), name: k.ad, about: k.oz, selected,
          label: selected ? 'Seçili ✓' : owned ? 'Seç' : asking ? `Emin misin? 🍀 ${k.fiyat}` : `🍀 ${k.fiyat} · Satın al`,
          disabled: selected, onTap: () => buyKept(k.id, owned, k.fiyat, (d) => D.koyun(d, k.id)) });
      }));
    } else if (tab === 'sus') {
      for (const [slot, [title, list]] of Object.entries(D.SUS)) {
        grid(title, list.map(([id, name, price]) => {
          const owned = dk.susler.includes(id), worn = dk.takili[slot] === id, asking = !owned && armed && armed.key === id;
          const trying = tryOn.items[slot] === id;
          return shopCard({ code: id, picture: sheepPicture(shownSheep, { [slot]: id }, slot === 'sirt' ? 72 : 60), name, about: trying ? 'Koyununda deneniyor' : '', selected: worn,
            label: worn ? 'Takılı · çıkar' : owned ? 'Tak' : asking ? `Emin misin? 🍀 ${price}` : `🍀 ${price} · Satın al`,
            onTap: () => buyKept(id, owned, price, (d) => D.sus(d, id)), onTry: () => { tryOn.items[slot] = id; } });
        }));
      }
    } else if (tab === 'yardim') {
      const day = todayKey(), opened = dk.sandikGunu >= day;
      grid('', [shopCard({ code: 'sandikGunluk', picture: productPicture('hediye'), name: 'Günlük sandık', about: 'Günde bir kez, bedava', label: opened ? 'Yarın gel' : 'Aç', disabled: opened,
        onTap: () => { const got = spend((d) => D.gunluk(d, day)); note = got ? `Sandıktan ${got.yonca} yonca çıktı` : ''; } })]);
      grid('Can', lifeCards());
      grid('Yardımcılar', D.YARDIMCI.map((y) => shopCard({ code: y.id, picture: productPicture(y.id), name: `${y.ad}${dk.cep[y.id] ? ' ×' + dk.cep[y.id] : ''}`, about: y.oz, label: `🍀 ${y.fiyat} · Satın al`,
        onTap: () => { note = spend((d) => D.yardimci(d, y.id)) ? '' : shortfall(y.fiyat); } })));
    } else {
      grid('Yonca paketleri', D.PAKET.map((p) => {
        const taken = p.bir && dk.alinan.includes(p.id), price = p.tl.toFixed(2).replace('.', ',') + ' TL';
        return shopCard({ code: p.id, picture: productPicture(p.bir ? 'sandik' : 'yonca', p.yonca), name: p.ad, about: p.oz, label: taken ? 'Alındı' : testShop ? `${price} · Dene` : `${price} · Yakında`,
          disabled: taken || !testShop, onTap: () => spend((d) => D.paketAl(d, p.id)) });
      }));
      out.push(element('p', 'Gerçek parayla satış henüz açık değil. Bedava yonca: bir bölümde ilk kez 3 yıldız al, günlük sandığı aç, günün görevini yap ve her gün gir.', 'not'));
    }
    const banner = [];
    if (tryOn.sheep || Object.keys(tryOn.items).length) banner.push(sheepPicture(shownSheep, { ...dk.takili, ...tryOn.items }));
    $('deneme').replaceChildren(...banner);
    $('dukkanNot').textContent = note;
    $('urunler').replaceChildren(...out);
  }

  function lifeCards() {
    return [1, 3].map((count) => {
      const price = D.CAN_FIYAT[count];
      return shopCard({ code: `can${count}`, picture: productPicture('can', count), name: `${count} can`, about: 'Beklemeden dolar', label: `🍀 ${price}`,
        onTap: () => {
          if (spend((d) => D.canAl(d, count, Date.now()))) note = '';
          else note = lives() + count > 3 ? 'Canın o kadar boş değil' : shortfall(price);
          if (!livesPanel.hidden) fillLives();
        } });
    });
  }

  function openLives() {
    note = '';
    show(livesPanel);
    fillLives();
  }

  function fillLives() {
    $('canSure').textContent = lives() ? `Canın: ${dk.can}/3` : `Sıradaki can: ${clockText(dk.bekle - Date.now())}`;
    $('canBakiye').textContent = `🍀 ${P.balance(progress)}` + (note ? ` · ${note}` : '');
    const g = element('div', undefined, 'raf');
    g.append(...lifeCards());
    $('canSecenek').replaceChildren(g);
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

  function play(id) {
    mode = id;
    wakeAudio();
    reset();
    show(null);
    home.inert = false;
    home.hidden = true;
    soundButton.hidden = false;
  }

  // ---- meydan okuma ----
  let rival = null; // paylaşım linkinden gelen geçilecek puan
  const APP_ID = 'com.balyakulesi.game';
  const inAndroidBrowser = () => !window.Capacitor && /Android/i.test((window.navigator && window.navigator.userAgent) || '');

  // Android tarayıcısında: uygulama yüklüyse açılır, değilse mağazaya (mağazada değilsek bu sayfaya) düşer.
  function appLink(c) {
    const query = M.challengeQuery(c.mode, c.score);
    const fallback = window.MAGAZA_YAYINDA ? `https://play.google.com/store/apps/details?id=${APP_ID}` : `${window.OYUN_LINKI}?${query}&web=1`;
    return `intent://meydan?${query}#Intent;scheme=balyakulesi;package=${APP_ID};S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
  }

  function openChallenge(link) {
    const found = M.readChallenge(link);
    if (!found) return;
    showHome();
    const toApp = inAndroidBrowser() && !/[?&]web=1/.test(link);
    const storeOnly = toApp && !!window.MAGAZA_YAYINDA; // mağazadaysak oyun uygulamada oynanır
    show(rivalPanel);
    $('meydanPuan').textContent = String(found.score);
    $('meydanMod').textContent = `${found.mode === 'time' ? 'Zamana karşı' : 'Klasik'} · rakibinin puanı`;
    const app = $('meydanUygulama'), go = () => { window.location.href = appLink(found); };
    app.hidden = !toApp || storeOnly;
    app.onclick = go;
    $('meydanGec').onclick = () => {
      if (!tapped()) return;
      if (storeOnly) return go();
      play(found.mode);
      rival = found;
    };
    $('meydanOyna').onclick = () => { if (tapped()) storeOnly ? go() : openChoice(); };
  }

  const rivalOn = () => (rival && rival.mode === mode ? rival : null);

  // Android paketinde sistemin paylaşma penceresi, tarayıcıda navigator.share; ikisi de yoksa kopyalanır.
  function send(label, message, mode, score) {
    const query = M.challengeQuery(mode, score);
    const text = window.OYUN_LINKI ? `${message}\n${window.OYUN_LINKI}${query ? '?' + query : ''}` : message;
    const native = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Paylas;
    if (native) { native.paylas({ text }).catch(() => {}); return; }
    if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }
    Promise.resolve().then(() => navigator.clipboard.writeText(text))
      .then(() => { label.textContent = 'Kopyalandı ✓'; }, () => { label.textContent = 'Kopyalanamadı'; });
  }

  // Biten turun skoru ya da geçilen bölüm paylaşılır.
  function shareScore(label, id) {
    if (id === 'journey') {
      send(label, `🌾 Balya Kulesi · Yolculukta ${levelNo}. bölümü ${medal} yıldızla geçtim. Sen geçebilir misin?`, 'classic', best);
      return;
    }
    const name = M.LIST.find((x) => x.id === id).name;
    send(label, `🌾 Balya Kulesi · ${name}: ${L.score(state)} puan. Beni geçebilir misin?`, id, L.score(state));
  }

  function showHome() {
    mode = 'classic';
    rival = null;
    rivalPanel.hidden = true;
    reset();
    mapPanel.hidden = choicePanel.hidden = levelPanel.hidden = resultPanel.hidden = shopPanel.hidden = livesPanel.hidden = true;
    shareButton.hidden = true;
    home.hidden = false;
    home.inert = false;
    homeButton.hidden = true;
    settingsPanel.hidden = true;
    aboutPanel.hidden = true;
    soundButton.hidden = true;
    const today = todayKey(), goal = P.goal(today), daily = P.today(progress, today);
    showLogin();
    const chest = $('sandikAna'), opened = dk.sandikGunu >= today;
    chest.disabled = opened;
    chest.className = opened ? '' : 'hazir';
    const chestText = document.createElement('span');
    chestText.textContent = opened ? 'Sandık yarın yine dolacak' : 'Günlük sandığın hazır — Aç!';
    chest.replaceChildren(productPicture('sandik'), chestText);
    document.getElementById('paylasYazi').textContent = 'Paylaş';
    document.getElementById('yildiz').textContent = statusLine();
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
    document.getElementById('secili').replaceChildren(sheepPicture(dk.secili, dk.takili));
  }

  function hud() {
    text(String(L.score(state)), L.WORLD / 2, 70, 58, '#fff');
    const clockText = mode === 'time' ? `Süre ${Math.ceil(state.timeLeft)} · ` : '';
    const target = rivalOn();
    text(`${clockText}${target ? `Rakip: ${target.score}` : `Rekor: ${modeBest()}`}`, L.WORLD / 2, 100, 18, '#fff');
    if (messageLeft > 0 && !state.over) text(message, L.WORLD / 2, 134, 24, '#fff');
    if (toastLeft > 0 && !state.over) text(toast, L.WORLD / 2, 162, 22, '#fff');
    if (state.over) {
      const y = overTop();
      rect(24, y - 5, 312, 322, 26, '#c98a2e');
      rect(29, y, 302, 312, 22, '#fffaf0');
      text(mode === 'time' && !state.timeLeft ? 'Süre doldu' : 'Oyun bitti', 180, y + 48, 34);
      text('Skor: ' + L.score(state), 180, y + 94, 27);
      const beaten = target && L.score(state) - target.score;
      text(target ? (beaten > 0 ? 'Rakibini geçtin! 🎉' : `Geçmek için ${1 - beaten} puan daha`) : message || 'Rekor: ' + modeBest(), 180, y + 126, 18);
      text(M.medalText(mode, L.score(state)), 180, y + 153, 16);
      if (performance.now() - overAt >= L.RESTART_MS) {
        rect(60, y + 175, 240, 52, 26, '#6fae3f');
        text('Tekrar oyna', 180, y + 209, 22, '#fff');
      }
    }
  }

  const overTop = () => Math.round(Math.max(175, Math.min(viewH - 370, viewH * 0.5 - 140)));

  // "Skoru paylaş" ve "Ana sayfa" düğmeleri oyun bitti çerçevesinin içinde durur.
  function placeOverButtons() {
    const top = (overTop() + 240 + safeTop) * scale; // çizim de safeTop kadar aşağıda
    [[shareButton, 42], [homeButton, 184]].forEach(([button, x]) => {
      // yazı ve yükseklik de ekranla küçülür: küçük ekranda taşıp üst üste binmesin
      Object.assign(button.style, { top: `${top}px`, bottom: 'auto', left: `${offsetX + x * scale}px`, width: `${134 * scale}px`, height: `${56 * scale}px`,
        fontSize: `${Math.min(16, 19 * scale)}px`, padding: '0', whiteSpace: 'nowrap', transform: 'none', margin: '0' });
    });
  }

  function heart(x, y, full) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath();
    ctx.moveTo(0, 8); ctx.bezierCurveTo(-13, -1, -8, -12, 0, -5); ctx.bezierCurveTo(8, -12, 13, -1, 0, 8);
    ctx.fillStyle = full ? '#e0342c' : '#cdbb95'; ctx.fill(); ctx.restore();
  }

  // Özel balyanın adı, ne yaptığı ve şeridinin rengi.
  const BALE_NOTE = {
    gold: ['⭐ ALTIN BALYA', 'Tam oturt: balya eski genişliğine döner', '#b8860b'],
    heavy: ['🏋️ AĞIR BALYA', 'Tam oturt: kule doğrulur. Eğri koyma!', '#565a66'],
    balloon: ['🎈 BALONLU BALYA', 'Yavaş iner ama savrulur', '#2f6fa8'],
    clover: ['🍀 YONCA BALYASI', 'Tam oturt: 1 ıskayı affeden kalkan', '#3f8a2a'],
    ice: ['❄️ BUZLU BALYA', 'Ok yönünde kayar: erken bırak!', '#2f7fa8'],
    fast: ['⚡ HIZLI BALYA', 'Çok hızlı gelir', '#c0521a'],
    zig: ['😵 SARHOŞ BALYA', 'Yalpalar, geri geri kaçar', '#7a44a0'],
    crow: ['🐦 KARGALI BALYA', 'Tam oturt: karga kaçar, 2 isabet sayılır', '#3a3f55'],
  };
  // Bölüm tanımındaki adlar balyanın oyundaki adından farklı olabilir.
  const noteOf = (kind) => BALE_NOTE[{ karga: 'crow', icy: 'ice' }[kind] || kind];
  function baleBanner(y) {
    const about = BALE_NOTE[state.special];
    if (!about) return false;
    rect(28, y, 304, 46, 15, '#fffaf0');
    rect(31, y + 3, 298, 40, 13, about[2]);
    text(about[0], L.WORLD / 2, y + 21, 16, '#fff');
    text(about[1], L.WORLD / 2, y + 37, 12, '#fff');
    return true;
  }

  // Bölüm kartındaki ipucu: her bölümde sıradaki, o bölüme yarayan dükkân ürünü.
  function shopTip(def) {
    const tips = [
      ['keci', '🐐 Keçi, ıskaladığın balyayı yakalar.'],
      ['genis', '🌾 Geniş balya ile bölüme daha rahat başla.'],
      ['yavas', '🐢 Ağır çekim ilk 10 balyayı yavaşlatır.'],
      ['merdiven', '🪜 Merdiven kuleye 2 hazır balya koyar.'],
      ['bal', '🍯 Bal yapıştırıcı bir kesilmeyi önler.'],
      ['sandik', '🎁 Sürpriz sandıktan 2 yardımcı çıkar.'],
      ...(def.height > L.CHECK_EVERY ? [['bayrak', '🚩 Ara kayıt: düşsen de 20. balyalardan sürdür.']] : []),
      ...(def.wind ? [['kalkan', '🛡️ Rüzgâr var: kalkan balyayı sabit tutar.']] : []),
      ...(def.crow ? [['korkuluk', '🎃 Karga var: korkuluk onu kovar.']] : []),
      ...(def.ice ? [['tuz', '🧂 Buzlu balya var: buz tuzu kaymayı durdurur.']] : []),
    ];
    return tips[(def.n - 1) % tips.length][1];
  }

  // Denge göstergesi: ibre kırmızıya yaklaşırsa kule devrilir.
  function gauge(def, y) {
    const tilt = Math.max(-1, Math.min(L.lean(state) / def.balance, 1));
    rect(100, y, 160, 14, 7, '#fffaf0');
    rect(103, y + 3, 30, 8, 4, '#e8483f'); rect(227, y + 3, 30, 8, 4, '#e8483f');
    rect(135, y + 3, 22, 8, 2, '#ffc814'); rect(203, y + 3, 22, 8, 2, '#ffc814');
    rect(159, y + 3, 42, 8, 2, '#6fae3f');
    rect(177 + tilt * 74, y - 4, 6, 22, 3, '#3a2a1a');
    text('Denge', 66, y + 12, 13, '#fff');
    if (Math.abs(tilt) > 0.65) text(tilt < 0 ? 'Sağa ver!' : 'Sola ver!', 300, y + 12, 13, '#fff');
  }

  function windBadge() {
    const side = state.drift < 0 ? -1 : 1, strong = Math.min(3, Math.ceil(Math.abs(state.drift) / 9));
    rect(96, 166, 168, 28, 14, '#2f6fa8');
    text(`${side < 0 ? '◀'.repeat(strong) + '  ' : ''}${state.special === 'balloon' ? 'SAVRULMA' : 'RÜZGÂR'}${side > 0 ? '  ' + '▶'.repeat(strong) : ''}`, L.WORLD / 2, 186, 16, '#fff');
    ctx.strokeStyle = '#ffffff99'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const run = (clock * (220 + strong * 90) + i * 83) % (L.WORLD + 120);
      const x = side > 0 ? run - 60 : L.WORLD + 60 - run, y = 210 + (i * 71) % Math.max(100, viewH - 340);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + side * 20, y - 6, x + side * (26 + strong * 14), y); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  function journeyHud() {
    const def = level();
    rect(8, 10, 92, 32, 16, '#fffaf0');
    if (endless) text('∞ deneme', 54, 32, 14);
    else for (let i = 0; i < 3; i++) heart(30 + i * 24, 27, i < dk.can);
    text(`${state.count}/${def.height}`, L.WORLD / 2, 70, 46, '#fff');
    text(`${levelNo}. ${def.name}` + (def.time ? ` · ${Math.ceil(state.timeLeft)} sn` : ''), L.WORLD / 2, 97, 17, '#fff');
    rect(90, 106, 180, 9, 5, '#00000055');
    rect(90, 106, Math.max(9, (180 * state.count) / def.height), 9, 5, '#8fd04a');
    text(`İsabet ${state.perfects} · ★★ ${def.silver} · ★★★ ${def.goldAt}`, L.WORLD / 2, 134, 14, '#fff');
    if (!state.over) {
      gauge(state.level, 143);
      if (state.drift) windBadge();
      const line = state.drift ? 200 : 168;
      if (!baleBanner(line)) {
        const crowed = state.flipped ? 'Karga balyayı itti!' : '';
        const list = !crowed && state.stack.length < 4 ? OBSTACLE(state.level).split(' · ').filter(Boolean) : [];
        for (let i = 0; i < list.length; i += 4) text(list.slice(i, i + 4).join(' · '), L.WORLD / 2, line + 14 + (i / 4) * 18, 13, '#fff');
        if (crowed) text(crowed, L.WORLD / 2, line + 14, 14, '#fff');
      }
    }
    if (state.shield && !state.over) { rect(268, 46, 84, 28, 14, '#3f8a2a'); text('🍀 Kalkan', 310, 65, 13, '#fff'); }
    if (messageLeft > 0 && !state.over) text(message, L.WORLD / 2, state.drift ? 268 : 244, 21, '#fff');
    if (toastLeft > 0 && !state.over) text(toast, L.WORLD / 2, state.drift ? 292 : 268, 17, '#fff');
    if (caught) text('Keçi kurtardı!', L.WORLD / 2, 324, 32, '#fff');
    if (levelNo >= J.HELPER_FROM && state.helper && !state.over) { // keçi rozeti, sol altta
      const y = viewH - safeTop - 78;
      rect(6, y, 168, 68, 18, '#fffaf0');
      ctx.save(); ctx.translate(38, y + 56); ctx.scale(0.82, 0.82); goat(0, 0); ctx.restore();
      text('Keçi hazır', 120, y + 30, 16);
      text('1 ıskayı kurtarır', 120, y + 48, 11);
    }
  }

  // Koyun en üstteki balyada dengede durmaya çalışır.
  function drawSheep(x, y) {
    const still = !home.hidden || state.over;
    const sway = still ? 0 : Math.sin(clock * 4) * Math.min(0.03 + state.count * 0.005, 0.16);
    const since = clock - landedAt, hop = since < 0.45 ? Math.sin((since / 0.45) * Math.PI) * 24 : state.won ? Math.abs(Math.sin(clock * 6)) * 16 : 0;
    ctx.save();
    ctx.translate(x, y + 1);
    ctx.rotate(sway);
    const top = state.stack[state.stack.length - 1];
    C.koyun(ctx, 0, 0, 0.85, clock, { tur: sheepLook(dk.secili), tak: dk.takili, ziplama: hop, bakis: !still && state.moving.x + state.moving.w / 2 < x ? -1 : 1, korku: !still && top.w < 45 });
    ctx.restore();
  }

  // Her turda tek sürpriz misafir: yolculukta hedefin %40'ında (en erken 8. balya), diğer modlarda 12. balyada.
  const SURPRISE_S = 6;
  let visitor = null, visited = false;
  function visit() {
    const journey = mode === 'journey';
    if (visited || state.over || state.count < (journey ? Math.max(8, Math.round(level().height * 0.4)) : 12)) return;
    visited = true;
    const i = U.surprizSec(journey ? levelNo : 1 + Math.floor(Math.random() * U.SURPRIZLER.length));
    visitor = { i, at: clock };
    toast = U.SURPRIZLER[i].ad; toastLeft = 2.5;
  }
  function drawVisitor() {
    if (!visitor) return;
    const p = (clock - visitor.at) / SURPRISE_S;
    if (p >= 1) { visitor = null; return; }
    ctx.save(); ctx.translate(0, safeTop + 140); U.SURPRIZLER[visitor.i].ciz(ctx, p, clock); ctx.restore(); // üst yazıların altında
  }

  function draw() {
    const ratio = dpr();
    const jolt = shake ? Math.sin(clock * 70) * shake * 22 : 0; // ağır balya sarsıntısı
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * offsetX, ratio * jolt);
    const journey = mode === 'journey';
    if (journey) {
      ctx.save();
      ctx.translate(0, ground() - 655); // manzara 655 çizgisine göre çizilir
      Mz.sahne(ctx, levelNo, cam, clock, Math.max(0, ground() - 655), offsetX / scale);
      ctx.restore();
    } else scenery(offsetX / scale);
    if (home.hidden) { visit(); drawVisitor(); } // misafir kulenin arkasından geçer
    if (journey && home.hidden) perch(level());
    const off = home.hidden ? L.sway(state) : 0, last_ = state.stack.length - 1;
    const shift = (i) => (last_ ? (off * i) / last_ : 0); // taban sabit, tepe en çok sallanır
    const gliding = slide ? slide.dx * (1 - slide.t / SLIDE_S) ** 2 : 0;
    if (cam < 60) { // kulenin yere düşen gölgesi
      ctx.fillStyle = '#00000028'; ctx.beginPath(); ctx.ellipse(state.stack[0].x + state.stack[0].w / 2, toY(0) + 3, state.stack[0].w * 0.62, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (!collapsed) state.stack.forEach((b, i) => {
      const y = toY((i + 1) * BH), x = b.x + shift(i) - (i === last_ ? gliding : 0);
      const kind = b.clover ? 'clover' : b.heavy ? 'heavy' : null;
      if (y >= viewH || y + BH <= 0) return;
      // konan balya yaylanır
      const squash = i === last_ && landing && landing.t < 0.25 ? Math.sin((landing.t / 0.25) * Math.PI) * 0.12 : 0;
      if (squash) { ctx.save(); ctx.translate(x + b.w / 2, y + BH); ctx.scale(1 + squash, 1 - squash * 1.4); ctx.translate(-x - b.w / 2, -y - BH); }
      bale(x, (i + 1) * BH, b.w, i, b.gold, kind); if (kind) mark(x, y, b.w, kind);
      if (squash) ctx.restore();
      if (journey && i && i % L.CHECK_EVERY === 0) { rect(x + b.w - 2, y - 14, 3, 30, 1, '#7a5134'); shape([[x + b.w + 1, y - 14], [x + b.w + 20, y - 8], [x + b.w + 1, y - 2]], '#e8483f'); }
    });
    else bale(state.stack[0].x, BH, state.stack[0].w, 0);
    for (const p of pieces) bale(p.x, p.h, p.w, p.seed, p.gold);
    for (const b of bursts) { // toz, altın ve buz saçılması
      for (let i = 0; i < b.count; i++) {
        const side = i % 2 ? 1 : -1, far = b.t * (60 + (i * 37) % 90), x = b.x + b.w / 2 + side * (b.w / 2 * ((i % 5) / 5 + 0.4) + far);
        circle(x, toY(b.h) - Math.sin(b.t * 4) * (i % 4) * 9, Math.max(1, (0.7 - b.t) * (6 + (i % 3) * 3)), b.color);
      }
    }

    if (landing && landing.perfect) { // tam isabette yayılan ışık halkası
      const b = state.stack[last_], p = landing.t / 0.5, grow = p * 34;
      ctx.save(); ctx.globalAlpha = 1 - p; ctx.strokeStyle = '#fff6b0'; ctx.lineWidth = 5 * (1 - p) + 1;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(b.x + shift(last_) - grow, toY(state.stack.length * BH) - grow / 2, b.w + grow * 2, BH + grow, 12 + grow / 2); else ctx.rect(b.x + shift(last_) - grow, toY(state.stack.length * BH) - grow / 2, b.w + grow * 2, BH + grow); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; circle(b.x + shift(last_) + b.w / 2 + Math.cos(a) * (b.w / 2 + grow), toY(state.stack.length * BH) + BH / 2 + Math.sin(a) * (BH / 2 + grow), 3 * (1 - p) + 1, '#fff'); }
      ctx.restore();
    }
    const top = state.stack[last_];
    const topHeight = state.stack.length * BH;
    if (!collapsed) drawSheep(top.x + top.w / 2 + off - gliding, toY(topHeight));
    if (caught) { // keçi koşup balyayı yakalar, sonra götürür
      const p = caught.t / CATCH_S, run = Math.min(p / 0.35, 1), leave = Math.max(0, (p - 0.65) / 0.35);
      const gx = -50 + (caught.x + 50) * run - leave * 260, gy = toY(caught.h) + 40 - Math.sin(run * Math.PI) * 30;
      bale(gx - 45, caught.h - 6 + (toY(caught.h) - gy), 90, 3, false);
      ctx.save(); ctx.translate(gx, gy); ctx.scale(1.3, 1.3); goat(0, 0); ctx.restore();
    }

    if (!home.hidden) return; // ana sayfada yalnızca manzara ve koyun

    if (!state.over) {
      const t = falling ? Math.min(falling.t / falling.time, 1) : 0;
      const height = topHeight + BH + HOVER * (1 - t * t);
      const bx = state.moving.x + state.drift * t * t + (state.special === 'balloon' ? Math.sin(t * Math.PI * 3) * 16 * (1 - t) : 0); // rüzgâr düşerken sürükler
      // sarhoş balya yalpalar
      const drunk = state.special === 'zig' && !falling;
      const bh = drunk ? height + Math.sin(clock * 9) * 9 : height;
      if (drunk) {
        const cx = bx + state.moving.w / 2, cy = toY(bh) + BH / 2;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(clock * 6) * 0.22); ctx.translate(-cx, -cy);
      }
      if (state.special === 'gold') glow(bx, toY(height), state.moving.w);
      if (state.special === 'balloon') {
        for (const [dx, color] of [[-20, '#e0342c'], [20, '#3f8fe0']]) {
          const mx = bx + state.moving.w / 2 + dx, my = toY(height) - 34 + Math.sin(clock * 3 + dx) * 3;
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx + state.moving.w / 2, toY(height)); ctx.lineTo(mx, my + 12); ctx.stroke();
          oval(mx, my, 12, 15, color);
        }
      }
      bale(bx, bh, state.moving.w, state.stack.length, state.special === 'gold', state.special);
      mark(bx, toY(bh), state.moving.w, state.special);
      if (drunk) { ctx.restore(); text('hık!', bx + state.moving.w + 16, toY(bh) - 4 - Math.abs(Math.sin(clock * 4)) * 8, 15, '#fff'); }
      if (state.special === 'ice' && !falling) { // kayacağı yön
        const d = state.moving.dir, edge = d > 0 ? bx + state.moving.w + 10 : bx - 10;
        for (let i = 0; i < 3; i++) text(d > 0 ? '›' : '‹', edge + d * i * 9, toY(height) + 20, 24, i === Math.floor(clock * 8) % 3 ? '#fff' : '#bfe8ff');
      }
      if (journey && state.level.crow && (state.stack.length) % 3 === 0 && !state.flipped) crow(bx + state.moving.w / 2, toY(height) - 6);
      if (state.special === 'gold') sparkle(bx, toY(height), state.moving.w);
      if (state.special === 'crow') crow(bx + state.moving.w / 2, toY(height));
      if (state.special === 'wind') wind();
      if (journey && state.flipped) crow(bx + state.moving.w / 2, toY(height));
    }

    if (flyaway) crow(flyaway.x, toY(flyaway.h));
    if (journey) {
      ctx.save();
      ctx.translate(0, ground() - 655);
      Mz.hava(ctx, levelNo, clock, state.over ? 0 : state.drift);
      ctx.restore();
    }

    if (!state.started && !state.over && !falling) text('Bırakmak için dokun', L.WORLD / 2, toY(-22), 21, '#fff');
    ctx.save();
    ctx.translate(0, safeTop); // üst yazılar çentiğin altında kalır
    if (journey) journeyHud();
    else hud();
    ctx.restore();
  }

  function frame(now) {
    const elapsed = last === null ? 0 : (now - last) / 1000;
    const dt = Math.min(elapsed, L.MAX_DT);
    last = now;
    update(dt, Math.min(elapsed, 0.25)); // saat yavaş telefonda da gerçek zamanla gider
    if (mapPanel.hidden && shopPanel.hidden) draw(); // tam ekran sayfaların arkasını çizmeye gerek yok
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
    best = 0; days = {}; progress = P.newProgress(); progress.stars = START_YONCA; modes = M.parse(null); trip = J.parse(null); dk = D.yeni(); dk.aktarildi = true;
    try { for (const key of ['balyaRekor', 'balyaGunler', 'balyaIlerleme', 'balyaModlar', 'balyaYolculuk', 'balyaGelir']) localStorage.removeItem(key); } catch (e) { /* depolama kapalı */ }
    showHome();
  });
  for (const [id, button] of TABS) $(button).addEventListener('click', () => setTab(id));
  shopPanel.addEventListener('touchstart', (e) => { swipe = e.touches[0]; }, { passive: true });
  shopPanel.addEventListener('touchend', (e) => { const end = e.changedTouches[0]; if (swipe) swiped(end.clientX - swipe.clientX, end.clientY - swipe.clientY); swipe = null; }, { passive: true });
  $('sandikAna').addEventListener('click', () => {
    const got = spend((d) => D.gunluk(d, todayKey()));
    if (!got) return;
    tone(523, 0.15, 'sine'); tone(1046, 0.3, 'sine', 0.14);
    showHome();
    const veil = $('sandikPerde');
    $('sandikSonuc').textContent = `Sandıktan 🍀 +${got.yonca} çıktı!`;
    veil.hidden = false;
    veil.onclick = () => { veil.hidden = true; };
    setTimeout(() => { veil.hidden = true; }, 3200);
  });
  $('hakkinda').addEventListener('click', () => { $('surum').textContent = `Sürüm ${VERSION}`; show(aboutPanel); });
  $('hakkindaKapat').addEventListener('click', () => { showSettings(); show(settingsPanel); });
  // Önce marka, sonra oyun ekranı; dokununca geçilir.
  const brand = $('marka');
  brand.addEventListener('click', () => { brand.hidden = true; });
  splash.addEventListener('click', () => { splash.hidden = true; });
  setTimeout(() => { brand.className = 'gidiyor'; }, 2500);
  setTimeout(() => { brand.hidden = true; }, 2900);
  setTimeout(() => { splash.className = 'gidiyor'; }, 4500);
  setTimeout(() => { splash.hidden = true; }, 5000);
  $('canKapat').addEventListener('click', () => { showHome(); openMap(); });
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
  $('tekrar').addEventListener('click', () => { if (tapped()) { showHome(); if (lives()) openLevel(levelNo); else openLives(); } });
  $('sonucHarita').addEventListener('click', () => { if (tapped()) { showHome(); openMap(); } });
  $('devam').addEventListener('click', () => carryOn('devam'));
  $('araKayit').addEventListener('click', () => carryOn('bayrak'));
  $('bolumNot').addEventListener('click', () => $('bolumDukkan').click());
  $('paylasSonuc').addEventListener('click', () => shareScore($('paylasSonuc'), 'journey'));
  $('klasikSec').addEventListener('click', () => { if (tapped()) play('classic'); });
  $('zamanSec').addEventListener('click', () => { if (tapped()) play('time'); });
  $('haritaKapat').addEventListener('click', () => { showHome(); });
  shareButton.addEventListener('click', () => { shareButton.blur(); shareScore(shareButton, mode); });
  document.getElementById('paylasOyun').addEventListener('click', () => {
    send(document.getElementById('paylasYazi'), best ? `🌾 Balya Kulesi: rekorum ${best} puan. Beni geçebilir misin?` : '🌾 Balya Kulesi: balyaları diz, koyunu yükselt. Sen de dene!', 'classic', best);
  });
  homeButton.addEventListener('click', () => { homeButton.blur(); showHome(); });
  // Android geri tuşu (MainActivity çağırır): false dönerse uygulama arka plana alınır.
  window.oyunGeri = () => {
    if (!shopPanel.hidden) { closeShop(); return true; }
    if (!levelPanel.hidden || !resultPanel.hidden || !livesPanel.hidden) { showHome(); openMap(); return true; }
    if (home.hidden && mode === 'journey') { showHome(); openMap(); return true; }
    if (home.hidden || anyPanel()) { showHome(); return true; }
    return false;
  };
  window.addEventListener('resize', resize);
  const bridge = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Paylas;
  if (bridge && bridge.addListener) bridge.addListener('meydan', (e) => openChallenge(e.url));
  window.addEventListener('pointerup', () => { if (audio) wakeAudio(); }); // iOS dokunuşu burada sayar

  // Eski sürümden gelen hayvan ve aksesuarlar bir kez aktarılır; yeni oyuncu küçük bir yoncayla başlar.
  if (!dk.aktarildi) {
    D.aktar(dk, progress);
    if (newPlayer) progress.stars += START_YONCA;
    save();
    store('balyaGelir', dk);
  }
  showSettings();
  showHome();
  resize();
  $('acilisKoyun').replaceChildren(sheepPicture(dk.secili, dk.takili));
  openChallenge((window.location && window.location.search) || '');
  requestAnimationFrame(frame);
})();
