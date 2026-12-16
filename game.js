// Maze Muncher — PewPlay
// Munch every seed in the maze while four prowlers hunt you. A star makes them dizzy for a few
// seconds: catch them and they are sent back to their den. Three mazes that speed up each round.
// Plain script (no modules): works by opening index.html directly.
// Rifacimento: hedge-garden identity, zero bars (mode top-left, big scoreboard
// top-centre, red fullscreen top-right also in menu), floating joystick on
// touch (no direction pad, no arrows), desktop without touch controls.
(function () {
  'use strict';

  const GAME_ID = 'maze-muncher';
  const COLS = 19, ROWS = 21;
  const SPEEDS = ['Relaxed', 'Normal', 'Fast'];
  const PLAYER_SPEED = [6.8, 7.4, 8.0];        // caselle al secondo
  const PROWLER_SPEED = [5.2, 6.4, 7.3];
  const EXTRA_LIFE = 10000;

  // '#' muro, '.' seme, 'o' stella, '-' porta della tana, 'D' tana, 'P' partenza
  const MAZES = [
    ['###################',
     '#........#........#',
     '#o##.###.#.###.##o#',
     '#.................#',
     '#.##.#.#####.#.##.#',
     '#....#...#...#....#',
     '####.###.#.###.####',
     '####.#.......#.####',
     '####.#.##-##.#.####',
     '.....#.#DDD#.#.....',
     '####.#.#####.#.####',
     '####.#.......#.####',
     '####.#.#####.#.####',
     '#........#........#',
     '#.##.###.#.###.##.#',
     '#o.#.....P.....#.o#',
     '##.#.#.#####.#.#.##',
     '#....#...#...#....#',
     '#.######.#.######.#',
     '#.................#',
     '###################'],
    ['###################',
     '#o...#.......#...o#',
     '#.##.#.#####.#.##.#',
     '#.#.............#.#',
     '#.#.##.##.##.##.#.#',
     '#......#...#......#',
     '###.##.#.#.#.##.###',
     '###.#.........#.###',
     '###.#.###-###.#.###',
     '......##DDD##......',
     '###.#.#######.#.###',
     '###.#.........#.###',
     '###.#.#.###.#.#.###',
     '#.....#..P..#.....#',
     '#.###.#.###.#.###.#',
     '#o..#.........#..o#',
     '###.#.#.###.#.#.###',
     '#.....#.....#.....#',
     '#.#######.#######.#',
     '#.................#',
     '###################'],
    ['###################',
     '#.......o#o.......#',
     '#.###.##.#.##.###.#',
     '#.#.............#.#',
     '#.#.#.###.###.#.#.#',
     '#...#.........#...#',
     '###.####.#.####.###',
     '###.#.........#.###',
     '###.#.###-###.#.###',
     '......##DDD##......',
     '###.#.#######.#.###',
     '###.#.........#.###',
     '###.#.###.###.#.###',
     '#........P........#',
     '#.##.#.#####.#.##.#',
     '#o.#.#...#...#.#.o#',
     '##.#.###.#.###.#.##',
     '#....#.......#....#',
     '#.##.#.#####.#.##.#',
     '#.................#',
     '###################'],
  ];
  const DOOR = { x: 9, y: 8 }, EXIT = { x: 9, y: 7 }, GEM = { x: 9, y: 11 };
  const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]];   // su, sinistra, giù, destra
  const PROWLERS = [
    { name: 'Plum', ai: 'chase', corner: [COLS - 2, -3] },
    { name: 'Cobalt', ai: 'ambush', corner: [1, -3] },
    { name: 'Moss', ai: 'shy', corner: [COLS - 2, ROWS + 2] },
    { name: 'Cocoa', ai: 'wander', corner: [1, ROWS + 2] },
  ];

  // colori che cambiano con il tema del sito (chiaro / scuro)
  const THEMES = {
    dark: {
      bg: '#16281c', bg2: '#0f2015', wall: '#245134', wallLeaf: '#2f6b42', floor: '#e9dcba',
      seed: '#a8742a', star: '#ffc23d', door: '#a9744f',
      hero: '#19c4a2', mouth: '#0b3b33', text: '#f3ecd8', muted: '#b3bfa4',
      pill: '#14261a', pillBorder: 'rgba(243,236,216,.35)',
      prowl: ['#9b6bff', '#4f8ef7', '#7bc96a', '#d29a63'], dizzy: '#7f8bb8', dizzyFlash: '#e8e8f2', gem: '#46b4f0',
      hill: '#1c3a26', tree: '#265236', trunk: '#5d4230', flower1: '#e8a13a', flower2: '#e96ab0', stone: '#8a9678',
    },
    light: {
      bg: '#f7efdb', bg2: '#dfe9c4', wall: '#2e6b3e', wallLeaf: '#3f8a52', floor: '#fdf6df',
      seed: '#b07a2a', star: '#d18f00', door: '#a9744f',
      hero: '#0f9e84', mouth: '#0b3b33', text: '#22331f', muted: '#68755e',
      pill: '#fffbf0', pillBorder: 'rgba(34,51,31,.3)',
      prowl: ['#7c4ddb', '#2f6fe0', '#4c9a3f', '#9a6a3a'], dizzy: '#6a74a0', dizzyFlash: '#c3c7de', gem: '#1f8fd0',
      hill: '#b9d19a', tree: '#4c8a5a', trunk: '#8a6242', flower1: '#e4572e', flower2: '#e96ab0', stone: '#c9bd9d',
    },
  };
  let COL = THEMES.dark;
  function applyTheme() {
    const t = (window.PewPlayTheme && window.PewPlayTheme.get()) || 'dark';
    COL = THEMES[t] || THEMES.dark;
  }
  applyTheme();
  window.addEventListener('pewplay-theme', applyTheme);

  const store = {
    get(k, d) { try { const v = localStorage.getItem(GAME_ID + ':' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(GAME_ID + ':' + k, JSON.stringify(v)); } catch (e) { /* bloccato */ } },
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ── DOM ───────────────────────────────────────────
  const $ = id => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const overlay = $('overlay'), ovTitle = $('ov-title'), ovText = $('ov-text');
  const startEl = $('start'), recordEl = $('record');
  const ovPrimary = $('ov-primary'), ovSecondary = $('ov-secondary');
  const btnPause = $('btn-pause'), btnSound = $('btn-sound'), btnFs = $('btn-fullscreen');
  const hudMode = $('hud-mode'), hudModeName = $('hud-mode-name'), hudModeSub = $('hud-mode-sub');
  const scoreEl = $('scoreboard'), sbScore = $('sb-score'), sbLives = $('sb-lives');
  const stickEl = $('stick'), stickKnob = $('stick-knob');
  const segBtns = Array.from(document.querySelectorAll('.seg-btn'));
  const announcer = $('announcer');
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function announce(msg) { if (announcer) announcer.textContent = msg; }

  // ── stato ─────────────────────────────────────────
  let W = 0, H = 0, dpr = 1;
  let speedLv = clamp(store.get('speed', 1), 0, 2);
  let soundOn = store.get('sound', true);
  let best = store.get('best', 0);
  let state = 'menu';             // menu | ready | playing | paused | dying | clear | over
  let resumeTo = 'playing';
  let grid = null, seedsLeft = 0, seedsEaten = 0, level = 1, score = 0, lives = 3, nextLife = EXTRA_LIFE;
  let player = null, prowlers = [], gem = null, popups = [], puffs = [];
  let timer = 0, dizzyT = 0, dizzyChain = 0, phaseT = 0, time = 0, munchFlip = false;
  let ovActions = {}, ovShownAt = 0, frozen = false;
  let touchMode = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  // ── suoni (generati) ──────────────────────────────
  let actx = null;
  function audio() {
    if (!soundOn) return null;
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (e) { return null; }
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(f, dur, type, vol, delay, f2) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const sfx = {
    munch() { munchFlip = !munchFlip; tone(munchFlip ? 330 : 392, 0.05, 'triangle', 0.045); },
    star() { tone(300, 0.35, 'sine', 0.09, 0, 900); tone(450, 0.3, 'triangle', 0.05, 0.08, 1200); },
    catchIt(k) { tone(500 + k * 120, 0.08, 'square', 0.05); tone(800 + k * 160, 0.12, 'triangle', 0.07, 0.07); },
    die() { tone(520, 0.9, 'sawtooth', 0.06, 0, 70); },
    gem() { [880, 1175, 1568].forEach((f, i) => tone(f, 0.14, 'sine', 0.07, i * 0.06)); },
    clear() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, i * 0.09)); },
    life() { [784, 988].forEach((f, i) => tone(f, 0.18, 'sine', 0.08, i * 0.1)); },
    over() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, i * 0.14)); },
    click() { tone(660, 0.04, 'sine', 0.05); },
  };

  // ── labirinto ─────────────────────────────────────
  const wrapX = x => ((x % COLS) + COLS) % COLS;
  function cell(x, y) {
    if (y < 0 || y >= ROWS) return '#';
    return grid[y][wrapX(Math.round(x))];
  }
  // dove possono andare il muncher e i prowler in giro (porta e tana sono chiuse)
  function walkable(x, y) { const c = cell(x, y); return c !== '#' && c !== '-' && c !== 'D'; }

  function loadLevel(n) {
    const src = MAZES[(n - 1) % MAZES.length];
    grid = src.map(r => r.split(''));
    seedsLeft = 0; seedsEaten = 0;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = grid[y][x];
      if (c === '.' || c === 'o') seedsLeft++;
    }
  }
  function startPos() {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (grid[y][x] === 'P') return { x, y };
    return { x: 9, y: 15 };
  }
  function lvMul() { return 1 + 0.05 * Math.min(level - 1, 8); }

  function resetActors() {
    const s = startPos();
    player = { x: s.x, y: s.y, dir: [0, 0], want: [-1, 0], chomp: 0, face: [-1, 0] };
    const quick = Math.max(0.5, 1 - (level - 1) * 0.12);
    prowlers = PROWLERS.map((p, i) => ({
      i, name: p.name, ai: p.ai, corner: p.corner,
      x: i === 0 ? EXIT.x : 8 + (i - 1), y: i === 0 ? EXIT.y : 9,
      dir: i === 0 ? [-1, 0] : [0, -1],
      mode: i === 0 ? 'roam' : 'den',
      release: [0, 1.5, 4.5, 7.5][i] * quick,
      bob: Math.random() * 6,
    }));
    gem = null; dizzyT = 0; dizzyChain = 0; phaseT = 0; puffs = [];
  }

  // ── movimento su griglia ──────────────────────────
  // e.x / e.y: centro della casella quando sono interi. decide() sceglie la direzione al centro.
  function move(e, dist, decide, canEnter, arrive) {
    let guard = 0;
    while (dist > 1e-6 && guard++ < 12) {
      const atC = Math.abs(e.x - Math.round(e.x)) < 1e-4 && Math.abs(e.y - Math.round(e.y)) < 1e-4;
      if (atC) {
        e.x = Math.round(e.x); e.y = Math.round(e.y);
        decide(e);
        if (!e.dir[0] && !e.dir[1]) return;
        if (!canEnter(e.x + e.dir[0], e.y + e.dir[1])) { e.dir = [0, 0]; return; }
      }
      let toC;
      if (e.dir[0]) { const t = e.dir[0] > 0 ? Math.floor(e.x + 1e-4) + 1 : Math.ceil(e.x - 1e-4) - 1; toC = Math.abs(t - e.x); }
      else { const t = e.dir[1] > 0 ? Math.floor(e.y + 1e-4) + 1 : Math.ceil(e.y - 1e-4) - 1; toC = Math.abs(t - e.y); }
      const s = Math.min(dist, toC);
      e.x += e.dir[0] * s; e.y += e.dir[1] * s; dist -= s;
      if (e.x < -0.5) e.x += COLS;
      if (e.x > COLS - 0.5) e.x -= COLS;
      if (s >= toC - 1e-6) { e.x = Math.round(e.x); e.y = Math.round(e.y); if (e.x >= COLS) e.x -= COLS; if (arrive) arrive(e); }
    }
  }
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const opposite = (a, b) => a[0] === -b[0] && a[1] === -b[1] && (a[0] || a[1]);

  function decidePlayer(p) {
    if ((p.want[0] || p.want[1]) && walkable(p.x + p.want[0], p.y + p.want[1])) p.dir = p.want.slice();
    else if (!walkable(p.x + p.dir[0], p.y + p.dir[1])) p.dir = [0, 0];
  }
  function playerArrive(p) {
    const c = grid[p.y] && grid[p.y][wrapX(p.x)];
    if (c === '.' || c === 'o') {
      grid[p.y][wrapX(p.x)] = ' ';
      seedsLeft--; seedsEaten++;
      if (c === '.') { addScore(10); sfx.munch(); }
      else { addScore(50); startDizzy(); announce('Star! The prowlers are dizzy: catch them for bonus points.'); }
      if (seedsEaten === 50 || seedsEaten === 120) gem = { t: 9, value: 300 + 200 * Math.min(level, 6) };
      if (seedsLeft <= 0) levelClear();
    }
  }
  function decideProwler(g) {
    const rev = [-g.dir[0], -g.dir[1]];
    let opts = DIRS.filter(d => !same(d, rev) && walkable(g.x + d[0], g.y + d[1]));
    if (!opts.length) opts = [rev];
    if (g.mode === 'dizzy') { g.dir = opts[Math.floor(Math.random() * opts.length)].slice(); return; }
    const t = target(g);
    let bestD = Infinity, pick = opts[0];
    for (const d of opts) {
      const dx = g.x + d[0] - t[0], dy = g.y + d[1] - t[1], dd = dx * dx + dy * dy;
      if (dd < bestD) { bestD = dd; pick = d; }
    }
    g.dir = pick.slice();
  }
  function scatter() { return phaseT < 5 || (phaseT > 25 && phaseT < 30) || (phaseT > 52 && phaseT < 56); }
  function target(g) {
    if (scatter()) return g.corner;
    const p = player, f = p.dir[0] || p.dir[1] ? p.dir : p.face;
    if (g.ai === 'chase') return [p.x, p.y];
    if (g.ai === 'ambush') return [p.x + f[0] * 4, p.y + f[1] * 4];
    if (g.ai === 'shy') return Math.hypot(g.x - p.x, g.y - p.y) > 7 ? [p.x, p.y] : g.corner;
    // wander: a volte insegue, a volte va a caso
    return Math.random() < 0.5 ? [p.x, p.y] : [Math.random() * COLS, Math.random() * ROWS];
  }

  function addScore(n) {
    score += n;
    if (score >= nextLife) { nextLife += EXTRA_LIFE; lives = Math.min(lives + 1, 6); sfx.life(); popup(player.x, player.y - 1, 'Extra life'); announce('Extra life! You have ' + lives + ' lives.'); }
  }
  function popup(x, y, text) { popups.push({ x, y, text, t: 1 }); }
  function startDizzy() {
    sfx.star();
    dizzyT = Math.max(2.5, 7 - (level - 1) * 0.6 - speedLv * 0.5);
    dizzyChain = 0;
    for (const g of prowlers) if (g.mode === 'roam' || g.mode === 'dizzy') { g.mode = 'dizzy'; g.dir = [-g.dir[0], -g.dir[1]]; }
  }

  // ── partita ───────────────────────────────────────
  function startGame() {
    frozen = false;
    level = 1; score = 0; lives = 3; nextLife = EXTRA_LIFE; popups = [];
    announce('Round 1. Eat every seed and avoid the four prowlers.');
    loadLevel(level);
    resetActors();
    ready();
    hideOverlay();
  }
  function ready() { state = 'ready'; timer = 1.6; }
  function levelClear() { state = 'clear'; timer = 1.8; sfx.clear(); announce('Round ' + level + ' clear! Score ' + score + '.'); }
  function nextLevel() { level++; loadLevel(level); resetActors(); popups = []; ready(); announce('Round ' + level + '.'); }
  function die() { state = 'dying'; timer = 1.4; sfx.die(); announce(lives > 1 ? 'Caught! ' + (lives - 1) + (lives - 1 === 1 ? ' life' : ' lives') + ' left.' : 'Caught!'); }
  function afterDeath() {
    lives--;
    if (lives <= 0) return gameOver();
    resetActors();
    ready();
  }
  function gameOver() {
    state = 'over';
    const rec = score > best;
    if (rec) { best = score; store.set('best', best); }
    sfx.over();
    announce('Game over. Score ' + score + '. Reached round ' + level + '.');
    showActions('Game over', 'Score ' + score + (rec && score > 0 ? ' · new best!' : ' · Best ' + best) + '\nReached round ' + level + ' · ' + SPEEDS[speedLv],
      'Play again', startGame, 'Main menu', openMenu);
  }

  function update(dt) {
    if (frozen) return;
    time += dt;
    for (const q of popups) { q.t -= dt * 0.8; q.y -= dt * 0.8; }
    popups = popups.filter(q => q.t > 0);
    for (const q of puffs) q.t -= dt * 2;
    puffs = puffs.filter(q => q.t > 0);
    if (state === 'ready') { timer -= dt; if (timer <= 0) state = 'playing'; return; }
    if (state === 'dying') { timer -= dt; if (timer <= 0) afterDeath(); return; }
    if (state === 'clear') { timer -= dt; if (timer <= 0) nextLevel(); return; }
    if (state !== 'playing') return;

    if (dizzyT > 0) {
      dizzyT -= dt;
      if (dizzyT <= 0) for (const g of prowlers) if (g.mode === 'dizzy') g.mode = 'roam';
    } else phaseT += dt;

    const ps = PLAYER_SPEED[speedLv] * (1 + 0.03 * Math.min(level - 1, 8));
    if (player.dir[0] || player.dir[1]) player.face = player.dir.slice();
    move(player, ps * dt, decidePlayer, walkable, playerArrive);
    if (state !== 'playing') return;
    if (player.dir[0] || player.dir[1]) player.chomp += dt * 10;

    const gs = PROWLER_SPEED[speedLv] * lvMul();
    for (const g of prowlers) {
      g.bob += dt * 6;
      if (g.mode === 'den') {
        g.release -= dt;
        if (g.release <= 0) g.mode = 'leave';
        continue;
      }
      if (g.mode === 'leave') {
        // esce dalla tana: prima al centro, poi su attraverso la porta
        const sp = 3.5 * dt;
        if (Math.abs(g.x - DOOR.x) > 1e-3) { g.x += clamp(DOOR.x - g.x, -sp, sp); g.dir = [Math.sign(DOOR.x - g.x) || 1, 0]; }
        else { g.x = DOOR.x; g.y = Math.max(EXIT.y, g.y - sp); g.dir = [0, -1]; if (g.y <= EXIT.y) { g.y = EXIT.y; g.mode = dizzyT > 0 ? 'roam' : 'roam'; g.dir = [Math.random() < 0.5 ? -1 : 1, 0]; } }
        continue;
      }
      let s = gs;
      if (g.mode === 'dizzy') s *= 0.55;
      if (Math.round(g.y) === 9 && (g.x < 4.5 || g.x > COLS - 5.5)) s *= 0.6;   // galleria: più lenti
      move(g, s * dt, decideProwler, walkable, null);
    }

    // incontri
    for (const g of prowlers) {
      if (g.mode !== 'roam' && g.mode !== 'dizzy') continue;
      let dx = Math.abs(g.x - player.x); dx = Math.min(dx, COLS - dx);
      if (dx * dx + (g.y - player.y) * (g.y - player.y) < 0.62 * 0.62) {
        if (g.mode === 'dizzy') {
          dizzyChain++;
          const pts = 200 * Math.pow(2, Math.min(dizzyChain - 1, 3));
          addScore(pts); popup(g.x, g.y, '+' + pts); sfx.catchIt(dizzyChain); announce('Caught ' + g.name + ' for ' + pts + ' points.');
          puffs.push({ x: g.x, y: g.y, c: COL.prowl[g.i], t: 1 });
          g.mode = 'den'; g.x = 9; g.y = 9; g.dir = [0, -1]; g.release = 2.5;
        } else { die(); return; }
      }
    }
    if (gem) {
      gem.t -= dt;
      if (Math.hypot(player.x - GEM.x, player.y - GEM.y) < 0.6) { addScore(gem.value); popup(GEM.x, GEM.y, '+' + gem.value); sfx.gem(); announce('Gem! +' + gem.value + ' points.'); gem = null; }
      else if (gem.t <= 0) gem = null;
    }
  }

  // ── disposizione ──────────────────────────────────
  // Zero barre: HUD in alto (modalità a sinistra, punteggio grande al centro,
  // pulsanti a destra), labirinto sotto, giardino intorno a riempire la scena.
  // Il joystick è flottante (compare sotto il dito): non riserva spazio.
  let SAFE = { t: 0, r: 0, b: 0, l: 0 };
  let view = { cell: 20, x: 0, y: 0 };
  function readSafe() {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(d);
    const cs = getComputedStyle(d);
    SAFE = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    d.remove();
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    readSafe();
    layout();
    parkStick();
  }
  function hudTop() {
    // spazio riservato all'HUD in alto: due righe in verticale sul telefono
    if (W <= 640) return SAFE.t + 66 + 62 + 12;
    if (H <= 520) return SAFE.t + 18 + 52 + 8;
    return SAFE.t + 18 + 74 + 10;
  }
  function layout() {
    const top = hudTop(), bottom = H - SAFE.b - 16;
    const left = SAFE.l + 16, right = W - SAFE.r - 16;
    const c = Math.max(6, Math.min((right - left) / COLS, (bottom - top) / ROWS));
    view = { cell: c, x: (W - c * COLS) / 2, y: top + Math.max(0, (bottom - top - c * ROWS) / 2) };
  }

  // ── disegno ───────────────────────────────────────
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  const px = x => view.x + (x + 0.5) * view.cell;
  const py = y => view.y + (y + 0.5) * view.cell;

  const hash = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 974634211) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };
  function drawGarden() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, COL.bg); g.addColorStop(1, COL.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // colline di siepe in fondo
    ctx.fillStyle = COL.hill;
    for (const [fx, fy, fr] of [[0.08, 1.02, 0.34], [0.42, 1.08, 0.4], [0.78, 1.03, 0.36], [1.02, 1.1, 0.3]]) {
      ctx.beginPath(); ctx.ellipse(W * fx, H * fy, W * fr, H * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    }
    // alberi ai lati (il labirinto copre il centro)
    for (const [fx, fy, sc] of [[0.06, 0.3, 1], [0.13, 0.62, 0.8], [0.94, 0.28, 1], [0.87, 0.6, 0.8], [0.04, 0.82, 0.7], [0.96, 0.84, 0.7]]) {
      const x = W * fx, y = H * fy, r = Math.min(W, H) * 0.055 * sc;
      ctx.fillStyle = COL.trunk; ctx.fillRect(x - r * 0.12, y, r * 0.24, r * 1.1);
      ctx.fillStyle = COL.tree;
      for (const [ox, oy, orr] of [[0, -0.4, 1], [-0.7, 0.05, 0.72], [0.7, 0.05, 0.72]]) {
        ctx.beginPath(); ctx.arc(x + ox * r, y + oy * r, r * orr, 0, Math.PI * 2); ctx.fill();
      }
    }
    // fiori e sassolini sparsi, deterministici
    let seed = 987654321;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let i = 0; i < 110; i++) {
      const x = rnd() * W, y = rnd() * H, sx = rnd() * W, sy = rnd() * H;
      if (!(x > view.x - 14 && x < view.x + view.cell * COLS + 14 && y > view.y - 14 && y < view.y + view.cell * ROWS + 14)) {
        ctx.fillStyle = i % 3 ? COL.flower1 : COL.flower2;
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      if (!(sx > view.x - 14 && sx < view.x + view.cell * COLS + 14 && sy > view.y - 14 && sy < view.y + view.cell * ROWS + 14)) {
        ctx.fillStyle = COL.stone;
        ctx.beginPath(); ctx.ellipse(sx, sy, 4, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  function drawMaze(flash) {
    const c = view.cell, fw = c * COLS, fh = c * ROWS;
    const rad = Math.max(10, c * 0.7);
    ctx.save();
    ctx.shadowColor = 'rgba(20,40,24,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    rr(view.x, view.y, fw, fh, rad);
    ctx.fillStyle = flash ? COL.wallLeaf : COL.wall; ctx.fill();
    ctx.restore();
    ctx.save();
    rr(view.x, view.y, fw, fh, rad); ctx.clip();
    // fogliame della siepe: macchie deterministiche sulle caselle muro
    ctx.fillStyle = COL.wallLeaf;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (grid[y][x] !== '#') continue;
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = 0.35 + hash(x, y, k) * 0.4;
        ctx.beginPath();
        ctx.arc(px(x) + (hash(x, y, k + 3) - 0.5) * c * 0.8, py(y) + (hash(x, y, k + 6) - 0.5) * c * 0.8, c * (0.1 + hash(x, y, k + 9) * 0.13), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // corridoi di ghiaia crema: linee spesse con estremità arrotondate
    ctx.strokeStyle = COL.floor; ctx.lineWidth = c * 0.74; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (grid[y][x] === '#') continue;
      ctx.moveTo(px(x), py(y)); ctx.lineTo(px(x) + 0.01, py(y));
      if (x + 1 < COLS && grid[y][x + 1] !== '#') { ctx.moveTo(px(x), py(y)); ctx.lineTo(px(x + 1), py(y)); }
      if (y + 1 < ROWS && grid[y + 1][x] !== '#') { ctx.moveTo(px(x), py(y)); ctx.lineTo(px(x), py(y + 1)); }
      if (x === 0 || x === COLS - 1) { ctx.moveTo(px(x), py(y)); ctx.lineTo(px(x === 0 ? -1 : COLS), py(y)); }
    }
    ctx.stroke();
    ctx.restore();
    // cornice in terracotta
    rr(view.x, view.y, fw, fh, rad);
    ctx.strokeStyle = '#c65a33'; ctx.lineWidth = Math.max(2, c * 0.09); ctx.stroke();
    // porta della tana (legno)
    ctx.fillStyle = COL.door;
    ctx.fillRect(px(DOOR.x) - c * 0.42, py(DOOR.y) - c * 0.07, c * 0.84, c * 0.14);
    // semi e stelle
    ctx.fillStyle = COL.seed;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (grid[y][x] === '.') { ctx.beginPath(); ctx.arc(px(x), py(y), Math.max(1.8, c * 0.11), 0, Math.PI * 2); ctx.fill(); }
    }
    const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 6) * 0.1;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (grid[y][x] === 'o') star(px(x), py(y), c * 0.36 * pulse, COL.star);
  }
  function star(x, y, r, color) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
    }
    ctx.closePath(); ctx.fill();
  }
  function drawGem() {
    if (!gem || (!reducedMotion && gem.t < 2 && Math.sin(time * 16) < 0)) return;
    const x = px(GEM.x), y = py(GEM.y), r = view.cell * 0.38;
    ctx.fillStyle = COL.gem; ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.8, y - r * 0.2); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.8, y - r * 0.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.35, y - r * 0.2); ctx.lineTo(x, y + r * 0.15); ctx.lineTo(x - r * 0.35, y - r * 0.2); ctx.closePath(); ctx.fill();
  }
  function disc(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); ctx.fill(); }

  function drawMuncher(x, y, r, dir, chomp, scale) {
    r *= scale;
    if (r < 0.5) return;
    disc(x, y, r, COL.hero);
    const d = dir[0] || dir[1] ? dir : [1, 0];
    const open = 0.35 + 0.65 * Math.abs(Math.sin(chomp));
    // bocca ovale verso la direzione di marcia
    const up = d[1] < 0;
    const mx = x + d[0] * r * 0.5, my = y + (d[1] ? d[1] * r * 0.5 : r * 0.22);
    ctx.fillStyle = COL.mouth; ctx.beginPath();
    ctx.ellipse(mx, my, (d[0] ? 0.2 : 0.34) * r, (d[0] ? 0.3 : 0.2) * r * open + 0.04 * r, 0, 0, Math.PI * 2); ctx.fill();
    // occhi in alto, guardano dove va
    const ey = up ? y + r * 0.05 : y - r * 0.32;
    for (const s of [-1, 1]) {
      disc(x + s * r * 0.34, ey, r * 0.26, '#ffffff');
      disc(x + s * r * 0.34 + d[0] * r * 0.1, ey + d[1] * r * 0.1, r * 0.12, '#161622');
    }
  }
  function drawProwler(g) {
    const c = view.cell, r = c * 0.43;
    const x = px(g.x), y = py(g.y) + (g.mode === 'den' ? Math.sin(g.bob) * c * 0.12 : 0);
    let body = COL.prowl[g.i];
    const dizzy = g.mode === 'dizzy';
    if (dizzy) body = !reducedMotion && dizzyT < 2 && Math.sin(time * 14) > 0 ? COL.dizzyFlash : COL.dizzy;
    ctx.fillStyle = body;
    // corpo: cupola sopra e base dritta, due cornini
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.95);
    ctx.lineTo(x - r, y);
    ctx.arc(x, y, r, Math.PI, 0);
    ctx.lineTo(x + r, y + r * 0.95);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.75, y - r * 0.55); ctx.lineTo(x - r * 0.95, y - r * 1.15); ctx.lineTo(x - r * 0.35, y - r * 0.85); ctx.closePath();
    ctx.moveTo(x + r * 0.75, y - r * 0.55); ctx.lineTo(x + r * 0.95, y - r * 1.15); ctx.lineTo(x + r * 0.35, y - r * 0.85); ctx.closePath();
    ctx.fill();
    // piedini
    const step = Math.sin(time * 14 + g.i) > 0 ? 1 : 0;
    ctx.fillStyle = COL.floor;
    ctx.fillRect(x - r * 0.12, y + r * (0.6 + 0.1 * step), r * 0.24, r * 0.4);
    if (dizzy) {
      // occhi a spirale e bocca a zig-zag
      ctx.strokeStyle = '#161622'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.lineCap = 'round';
      for (const s of [-1, 1]) { disc(x + s * r * 0.38, y - r * 0.1, r * 0.24, '#ffffff'); ctx.beginPath(); ctx.arc(x + s * r * 0.38, y - r * 0.1, r * 0.1, time * 8, time * 8 + 4.5); ctx.stroke(); }
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) ctx.lineTo(x - r * 0.45 + k * r * 0.225, y + r * 0.38 + (k % 2 ? -1 : 1) * r * 0.1);
      ctx.stroke();
      return;
    }
    const d = g.dir;
    for (const s of [-1, 1]) {
      disc(x + s * r * 0.38, y - r * 0.12, r * 0.27, '#ffffff');
      disc(x + s * r * 0.38 + d[0] * r * 0.12, y - r * 0.12 + d[1] * r * 0.12, r * 0.13, '#161622');
    }
  }

  function draw() {
    layout();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawGarden();
    if (!grid) { loadLevel(1); resetActors(); }
    const flash = !reducedMotion && state === 'clear' && Math.sin(time * 18) > 0;
    drawMaze(flash);
    if (state === 'menu') return;
    drawGem();
    if (state !== 'clear') for (const g of prowlers) if (!(state === 'dying' && timer < 1)) drawProwler(g);
    for (const q of puffs) {
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, d = (1 - q.t) * view.cell * 0.9;
        ctx.globalAlpha = Math.max(0, q.t); disc(px(q.x) + Math.cos(a) * d, py(q.y) + Math.sin(a) * d, view.cell * 0.1, q.c);
      }
      ctx.globalAlpha = 1;
    }
    const sc = state === 'dying' ? Math.max(0, timer - 0.3) / 1.1 : 1;
    drawMuncher(px(player.x), py(player.y), view.cell * 0.42, player.dir[0] || player.dir[1] ? player.dir : player.face, player.chomp, sc);
    // punti che salgono
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 ' + Math.round(clamp(view.cell * 0.7, 11, 20)) + 'px system-ui, sans-serif';
    for (const q of popups) { ctx.globalAlpha = Math.min(1, q.t * 2); pill(px(q.x), py(q.y), q.text, false); }
    ctx.globalAlpha = 1;
    if (state === 'ready') message(level === 1 && lives === 3 && score === 0 ? 'Ready!' : 'Round ' + level);
    if (state === 'clear') message('Round clear!');
    syncHud();
  }
  function pill(x, y, text, big) {
    const w = ctx.measureText(text).width + (big ? 32 : 16), h = big ? 44 : 24;
    rr(x - w / 2, y - h / 2, w, h, 8);
    ctx.fillStyle = COL.pill; ctx.fill();
    ctx.strokeStyle = COL.pillBorder; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = COL.text; ctx.fillText(text, x, y + 1);
  }
  // scritte centrate sul campo
  function message(text) {
    ctx.font = '800 ' + Math.round(clamp(view.cell * 0.9, 15, 24)) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    pill(px(GEM.x), py(GEM.y), text, true);
  }
  let hudCache = '';
  function syncHud() {
    const inGame = state !== 'menu';
    hudMode.classList.toggle('hidden', !inGame);
    scoreEl.classList.toggle('hidden', !inGame);
    if (!inGame) return;
    const key = score + '|' + lives + '|' + level + '|' + speedLv + '|' + seedsLeft;
    if (key === hudCache) return;
    hudCache = key;
    sbScore.textContent = String(score);
    sbLives.innerHTML = '<i></i>'.repeat(Math.max(0, Math.min(lives, 6)));
    hudModeName.textContent = 'Round ' + level;
    hudModeSub.textContent = SPEEDS[speedLv] + ' · ' + seedsLeft + ' seeds left';
  }

  // ── joystick flottante (solo touch): compare sotto il dito, ghost a riposo ──
  let stickId = null, stickOrigin = null;
  function stickVisible() { return touchMode && state !== 'menu' && state !== 'over'; }
  function parkStick() {
    if (!stickEl) return;
    stickId = null; stickOrigin = null;
    stickEl.classList.remove('active');
    stickKnob.style.transform = 'translate(-50%,-50%)';
    if (stickVisible()) {
      stickEl.classList.remove('hidden');
      stickEl.style.left = (SAFE.l + 82) + 'px';
      stickEl.style.top = (H - SAFE.b - 92) + 'px';
    } else stickEl.classList.add('hidden');
  }

  // ── input ─────────────────────────────────────────
  function steer(d) {
    if (!player || state === 'menu' || state === 'over' || state === 'paused') return;
    frozen = false;
    player.want = d.slice();
    if (opposite(d, player.dir)) player.dir = d.slice();
  }
  let swipe = null;
  canvas.addEventListener('pointerdown', e => {
    audio();
    if (e.pointerType === 'touch' && !touchMode) { touchMode = true; layout(); }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignora */ }
    if (e.pointerType === 'touch' && stickVisible()) {
      stickId = e.pointerId;
      stickOrigin = { x: clamp(e.clientX, 60, W - 60), y: clamp(e.clientY, 60, H - 60) };
      stickEl.classList.remove('hidden');
      stickEl.classList.add('active');
      stickEl.style.left = stickOrigin.x + 'px';
      stickEl.style.top = stickOrigin.y + 'px';
      stickKnob.style.transform = 'translate(-50%,-50%)';
      return;
    }
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === stickId && stickOrigin) {
      const dx = e.clientX - stickOrigin.x, dy = e.clientY - stickOrigin.y;
      const d = Math.hypot(dx, dy), max = 34;
      const k = d > max ? max / d : 1;
      stickKnob.style.transform = 'translate(calc(-50% + ' + (dx * k) + 'px), calc(-50% + ' + (dy * k) + 'px))';
      if (d > 16) steer(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
      return;
    }
    if (swipe && swipe.id === e.pointerId) {
      const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
      if (Math.hypot(dx, dy) > 22) {
        steer(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
        swipe.x = e.clientX; swipe.y = e.clientY;
      }
    }
  });
  const up = e => {
    if (e.pointerId === stickId) parkStick();
    if (swipe && swipe.id === e.pointerId) swipe = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  const KEYDIR = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  };
  document.addEventListener('keydown', e => {
    const onButton = e.target && e.target.tagName === 'BUTTON';
    if (e.code === 'KeyM' && !e.repeat) { setSound(!soundOn); return; }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      if (e.code === 'Escape' && fsElement()) return; // Esc esce dal fullscreen, niente pausa
      e.preventDefault();
      if (state === 'paused') resume(); else pause();
      return;
    }
    if (!startEl.classList.contains('hidden')) return;   // schermata iniziale: tastiera ai pulsanti
    if (!overlay.classList.contains('hidden')) {
      if ((e.code === 'Enter' || e.code === 'Space') && !onButton) { e.preventDefault(); if (performance.now() - ovShownAt >= 700) ovActions.primary && ovActions.primary(); }
      return;
    }
    if (KEYDIR[e.code] || e.code === 'Space') e.preventDefault();
    if (onButton) e.target.blur();
    if (KEYDIR[e.code]) steer(KEYDIR[e.code]);
  });

  // scene fisse per gli screenshot della ricetta: posizioni vere sul labirinto,
  // partita congelata finche non si sterza; non toccano i salvataggi
  function arrange(n) {
    hideOverlay();
    level = n === 3 ? 2 : 1; score = [0, 1240, 2860, 1730][n] || 0; lives = 3; nextLife = EXTRA_LIFE; popups = [];
    loadLevel(level); resetActors();
    const put = (e, x, y, dir, mode) => { e.x = x; e.y = y; e.dir = dir.slice(); if (mode) e.mode = mode; };
    if (n === 1) {
      put(player, 9, 15, [-1, 0]); player.face = [-1, 0]; player.chomp = 1.2;
      put(prowlers[0], 9, 7, [-1, 0], 'roam'); put(prowlers[1], 3, 5, [1, 0], 'roam');
      put(prowlers[2], 15, 5, [-1, 0], 'roam'); put(prowlers[3], 9, 9, [0, -1], 'den');
      for (let x = 5; x <= 9; x++) if (grid[15][x] === '.') { grid[15][x] = ' '; seedsLeft--; }
    } else if (n === 2) {
      put(player, 5, 13, [1, 0]); player.face = [1, 0]; player.chomp = 0.6;
      put(prowlers[0], 9, 19, [-1, 0], 'dizzy'); put(prowlers[1], 13, 13, [-1, 0], 'dizzy');
      put(prowlers[2], 3, 17, [1, 0], 'dizzy'); put(prowlers[3], 15, 17, [-1, 0], 'dizzy');
      dizzyT = 5; gem = { t: 9, value: 500 };
      for (let x = 1; x <= 5; x++) if (grid[13][x] === '.') { grid[13][x] = ' '; seedsLeft--; }
    } else if (n === 3) {
      put(player, 9, 13, [0, -1]); player.face = [0, -1]; player.chomp = 1.0;
      put(prowlers[0], 5, 9, [1, 0], 'roam'); put(prowlers[1], 13, 9, [-1, 0], 'roam');
      put(prowlers[2], 9, 5, [0, 1], 'roam'); put(prowlers[3], 9, 17, [0, -1], 'roam');
    }
    state = 'playing'; frozen = true;
  }
  window.__mazeMuncher = {
    arrange,
    snapshot: () => ({ state, score, lives, level, seedsLeft, frozen,
      player: player ? { x: player.x, y: player.y } : null,
      prowlers: prowlers.map(g => ({ name: g.name, mode: g.mode, x: g.x, y: g.y })) }),
  };

  // ── schermate ─────────────────────────────────────
  function paintSpeed() {
    segBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.level) === speedLv)));
    recordEl.textContent = best > 0 ? 'Best score: ' + best : '';
  }
  function openMenu() {
    state = 'menu';
    hudCache = '';
    overlay.classList.add('hidden');
    startEl.classList.remove('hidden');
    startEl.scrollTop = 0;
    loadLevel(1); resetActors();
    paintSpeed();
    parkStick(); syncHud();
  }
  function showActions(title, text, primary, onPrimary, secondary, onSecondary) {
    ovTitle.textContent = title;
    ovText.textContent = text;
    ovPrimary.textContent = primary;
    ovSecondary.textContent = secondary || '';
    ovSecondary.classList.toggle('hidden', !secondary);
    ovActions = { primary: onPrimary, secondary: onSecondary };
    ovShownAt = performance.now();
    overlay.classList.remove('hidden');
    setTimeout(() => { if (!overlay.classList.contains('hidden')) ovPrimary.focus({ preventScroll: true }); }, 30);
  }
  function hideOverlay() { overlay.classList.add('hidden'); startEl.classList.add('hidden'); hudCache = ''; parkStick(); }
  function pause() {
    if (state !== 'playing' && state !== 'ready' && state !== 'dying' && state !== 'clear') return;
    resumeTo = state;
    state = 'paused';
    swipe = null; parkStick();
    announce('Paused. Score ' + score + ', round ' + level + '.');
    showActions('Paused', 'Score ' + score + ' · Round ' + level + ' · ' + lives + (lives === 1 ? ' life' : ' lives'), 'Resume', resume, 'Main menu', openMenu);
  }
  function resume() {
    if (state !== 'paused') return;
    state = resumeTo;
    last = performance.now();
    hideOverlay();
  }
  function setSound(on) {
    soundOn = on; store.set('sound', on);
    btnSound.setAttribute('aria-pressed', String(on));
    btnSound.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
  }
  function press(btn, fn) { btn.addEventListener('click', e => { audio(); sfx.click(); btn.blur(); fn(e); }); }
  segBtns.forEach(b => press(b, () => { speedLv = Number(b.dataset.level); store.set('speed', speedLv); paintSpeed(); }));
  press($('btn-play'), startGame);
  press(ovPrimary, () => { if (performance.now() - ovShownAt < 700) return; ovActions.primary && ovActions.primary(); });
  press(ovSecondary, () => ovActions.secondary && ovActions.secondary());
  // ── fullscreen: pulsante rosso dentro il gioco, anche in menu ──
  // Safari iPhone non ha il fullscreen degli elementi: pulsante nascosto.
  // Se la richiesta viene rifiutata (iframe senza allowfullscreen) si nasconde.
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function fsSupported() {
    const el = document.documentElement;
    return !!((document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
              (el.requestFullscreen || el.webkitRequestFullscreen));
  }
  function syncFs() { btnFs.setAttribute('aria-label', fsElement() ? 'Exit fullscreen' : 'Enter fullscreen'); }
  if (!fsSupported()) btnFs.classList.add('hidden');
  document.addEventListener('fullscreenchange', syncFs);
  document.addEventListener('webkitfullscreenchange', syncFs);
  press(btnFs, () => {
    try {
      let pr;
      if (fsElement()) pr = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      else {
        const el = document.documentElement;
        pr = el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen();
      }
      if (pr && pr.catch) pr.catch(() => btnFs.classList.add('hidden'));
    } catch (err) { btnFs.classList.add('hidden'); }
  });
  press(btnPause, () => { if (state === 'paused') resume(); else pause(); });
  press(btnSound, () => setSound(!soundOn));
  for (const b of [btnPause, btnSound, btnFs]) b.addEventListener('pointerdown', e => e.stopPropagation());

  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('resize', resize);
  window.addEventListener('blur', () => { parkStick(); pause(); });

  // ── ciclo ─────────────────────────────────────────
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state !== 'menu' && state !== 'paused' && state !== 'over') update(dt); else time += dt;
    draw();
    btnPause.style.visibility = state === 'menu' ? 'hidden' : 'visible';
    requestAnimationFrame(frame);
  }

  setSound(soundOn);
  resize();
  openMenu();
  requestAnimationFrame(t => { last = t; frame(t); });
})();
