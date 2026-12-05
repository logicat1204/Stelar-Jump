'use strict';
/* ============================================================================
   SALTO ESTELAR — Parte 1/4: núcleo
   Constantes, utilidades, sonido, entrada, temas, configuración de niveles,
   baldosas, colisiones y generador procedural de niveles.
   ========================================================================== */

/* ---------------------------------------------------------------------------
   CONSTANTES
--------------------------------------------------------------------------- */
const TILE   = 32;
const VIEW_W = 1024;
const VIEW_H = 576;
const ROWS   = VIEW_H / TILE;      // 18 filas
const DT     = 1 / 60;
const LEVEL_TIME = 600;            // 10 min de margen (los niveles duran ~5 min)

/* Tipos de baldosa */
const T = {
  EMPTY: 0, GROUND: 1, DIRT: 2, BRICK: 3, QUESTION: 4,
  USED: 5, PLATFORM: 6, ONEWAY: 7, SPIKE: 8, PIPE: 9
};
const SOLID_TILES = new Uint8Array(16);
[1, 2, 3, 4, 5, 6, 9].forEach(i => { SOLID_TILES[i] = 1; });
const isSolidTile = t => SOLID_TILES[t] === 1;

/* Poderes que puede llevar el jugador (sustituyen al escudo al recogerse) */
const ABILITY_KEYS = ['rayo', 'volar', 'salto', 'fuego'];
const ABILITY_INFO = {
  rayo:  { name: 'RAYO',        color: '#ffd400', dark: '#141414',
           help: 'Onda expansiva de largo alcance (negro y amarillo)' },
  volar: { name: 'VUELO',       color: '#8fd0ff', dark: '#2d6fd8',
           help: 'Aletea como Flappy Bird mientras saltas' },
  salto: { name: 'SÚPER SALTO', color: '#7dffb0', dark: '#1f9c5c',
           help: 'Doble salto en el aire' },
  fuego: { name: 'FUEGO',       color: '#ff9b3c', dark: '#d8382f',
           help: 'Lanza bolas de fuego con la tecla X' }
};

/* Todos los enemigos a los que afectan los poderes y los pisotones */
const ENEMY_KINDS = new Set([
  'goomba', 'runner', 'thrower', 'onda', 'bomber', 'volador', 'saltarin', 'clon'
]);

/* Física del jugador (salto alto estilo Mario) */
const PHYS = {
  gravity:     2350,   // px/s²
  maxFall:     1150,
  walkAccel:   1600,
  runAccel:    2150,
  airAccel:    1250,
  friction:    2700,
  airFriction:  420,
  maxWalk:      235,
  maxRun:       355,
  jump:         875,   // ≈ 5,2 baldosas de altura
  jumpBonus:   0.22,   // salta más alto si va corriendo
  jumpCut:      300,   // soltar el botón acorta el salto
  coyote:      0.10,
  jumpBuffer:  0.13
};

/* ---------------------------------------------------------------------------
   UTILIDADES
--------------------------------------------------------------------------- */
const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
const sgn   = v => (v < 0 ? -1 : (v > 0 ? 1 : 0));

function makeRNG(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;  s >>>= 0;
    return s / 4294967296;
  };
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function formatTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + String(s).padStart(2, '0');
}

/* ---------------------------------------------------------------------------
   SONIDO (WebAudio, sin archivos externos)
--------------------------------------------------------------------------- */
const Sound = {
  ctx: null,
  enabled: true,
  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { this.enabled = false; }
  },
  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.03);
  },
  seq(notes, type, vol) {
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.14, type || 'square', vol || 0.055), i * 75));
  },
  jump()    { this.tone(330, 0.17, 'square', 0.05, 620); },
  coin()    { this.tone(988, 0.07, 'square', 0.045); setTimeout(() => this.tone(1319, 0.13, 'square', 0.045), 65); },
  stomp()   { this.tone(200, 0.13, 'square', 0.06, 70); },
  bump()    { this.tone(140, 0.09, 'square', 0.05, 90); },
  power()   { this.seq([523, 659, 784, 1047], 'triangle', 0.06); },
  shrink()  { this.seq([700, 520, 380, 260], 'sawtooth', 0.045); },
  hurt()    { this.tone(300, 0.35, 'sawtooth', 0.06, 60); },
  die()     { this.seq([523, 494, 440, 392, 330, 262, 196], 'square', 0.06); },
  fire()    { this.tone(620, 0.12, 'sawtooth', 0.035, 200); },
  zap()     { this.tone(940, 0.20, 'sawtooth', 0.045, 170); },
  flap()    { this.tone(430, 0.09, 'triangle', 0.03, 660); },
  boom()    { this.tone(130, 0.42, 'sawtooth', 0.09, 38); },
  clone()   { this.tone(520, 0.10, 'triangle', 0.035, 900); setTimeout(() => this.tone(760, 0.12, 'triangle', 0.035, 1200), 90); },
  clear()   { this.seq([523, 659, 784, 1047, 1319], 'triangle', 0.07); },
  boss()    { this.tone(90, 0.5, 'sawtooth', 0.08, 50); },
  charge()  { this.tone(160, 0.4, 'sawtooth', 0.06, 420); },
  win()     { this.seq([523, 659, 784, 1047, 784, 1047, 1319, 1568], 'triangle', 0.07); }
};

/* ---------------------------------------------------------------------------
   ENTRADA
--------------------------------------------------------------------------- */
const Input = {
  left: false, right: false, jump: false, run: false, power: false,
  jumpPressed: false, jumpPrev: false, powerPressed: false,
  jumpTouch: false, powerTouch: false,

  keyDown(e) {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { this.left = true; e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { this.right = true; e.preventDefault(); }
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'z' || k === 'Z') {
      if (!this.jump) this.jumpPressed = true;
      this.jump = true; e.preventDefault();
    }
    else if (k === 'x' || k === 'X' || k === 'j' || k === 'J' || k === 'Control') {
      if (!this.power) this.powerPressed = true;
      this.power = true; e.preventDefault();
    }
    else if (k === 'Shift') this.run = true;
    else if (k === 'p' || k === 'P' || k === 'Escape') Game.togglePause();
    else if (k === 'm' || k === 'M') Game.toggleMute();
  },
  keyUp(e) {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') this.right = false;
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'z' || k === 'Z') this.jump = false;
    else if (k === 'x' || k === 'X' || k === 'j' || k === 'J' || k === 'Control') this.power = false;
    else if (k === 'Shift') this.run = false;
  },
  /* Botones táctiles */
  press(key, down) {
    if (key === 'left')  this.left  = down;
    if (key === 'right') this.right = down;
    if (key === 'run')   this.run   = down;
    if (key === 'jump') {
      if (down && !this.jumpTouch) this.jumpPressed = true;
      this.jumpTouch = down;
      this.jump = down;
    }
    if (key === 'power') {
      if (down && !this.powerTouch) this.powerPressed = true;
      this.powerTouch = down;
      this.power = down;
    }
  },
  reset() {
    this.left = this.right = this.jump = this.run = this.power = false;
    this.jumpPrev = false; this.jumpTouch = false; this.powerTouch = false;
  }
};

/* ---------------------------------------------------------------------------
   TEMAS VISUALES
--------------------------------------------------------------------------- */
const THEMES = {
  grass: {
    sky: ['#3f8fd8', '#bfe6ff'], far: '#7cc46a', near: '#4f9c3f',
    ground: '#96603a', groundDark: '#6d4325', top: '#57c04c', topDark: '#3d8f37',
    brick: '#c9733f', brickDark: '#964e26', block: '#e8b23c',
    deco: 'hills', clouds: true, stars: false
  },
  desert: {
    sky: ['#f6b53c', '#fde9b4'], far: '#e3c07a', near: '#cfa759',
    ground: '#d8ac68', groundDark: '#b3863f', top: '#f0cf8c', topDark: '#c9a459',
    brick: '#d9a25e', brickDark: '#a9763a', block: '#e8b23c',
    deco: 'dunes', clouds: true, stars: false
  },
  cave: {
    sky: ['#141a33', '#2b3a63'], far: '#39496e', near: '#27334f',
    ground: '#5a6a8c', groundDark: '#3a4661', top: '#7186ad', topDark: '#4c5c80',
    brick: '#6d80a6', brickDark: '#465577', block: '#e8b23c',
    deco: 'crystals', clouds: false, stars: true
  },
  snow: {
    sky: ['#8fc4e8', '#eef8ff'], far: '#d7e8f5', near: '#bcd4e8',
    ground: '#c6d6e6', groundDark: '#9fb3c8', top: '#ffffff', topDark: '#d6e4f0',
    brick: '#b6c9de', brickDark: '#8ba1ba', block: '#e8b23c',
    deco: 'hills', clouds: true, stars: false
  },
  forest: {
    sky: ['#2f6b4d', '#a9e0bd'], far: '#3f8f5c', near: '#2b6b43',
    ground: '#7a5330', groundDark: '#563a20', top: '#4a9a4f', topDark: '#356f39',
    brick: '#a86f3f', brickDark: '#7a4d27', block: '#e8b23c',
    deco: 'trees', clouds: true, stars: false
  },
  beach: {
    sky: ['#4cc0ec', '#dcf6ff'], far: '#8fd6e8', near: '#6fc0d8',
    ground: '#f0dfae', groundDark: '#cbb47e', top: '#fbeec4', topDark: '#d9c893',
    brick: '#e0b878', brickDark: '#b08c4e', block: '#e8b23c',
    deco: 'palms', clouds: true, stars: false
  },
  volcano: {
    sky: ['#2a0f10', '#8c2f14'], far: '#5a2a1e', near: '#3a1a14',
    ground: '#54382c', groundDark: '#372420', top: '#7a4a34', topDark: '#4e3024',
    brick: '#6e4433', brickDark: '#48291e', block: '#e8b23c',
    deco: 'peaks', clouds: false, stars: true
  },
  sky: {
    sky: ['#4f78d8', '#cfe3ff'], far: '#e8f2ff', near: '#c6dbff',
    ground: '#e2ecfa', groundDark: '#b7c8e0', top: '#ffffff', topDark: '#cfdcee',
    brick: '#c9d7ea', brickDark: '#9db0ca', block: '#e8b23c',
    deco: 'clouds', clouds: true, stars: false
  },
  castle: {
    sky: ['#0f0c18', '#341246'], far: '#2c1b3e', near: '#1d1229',
    ground: '#4a4358', groundDark: '#302c3c', top: '#6a6079', topDark: '#463f56',
    brick: '#574f66', brickDark: '#382f45', block: '#e8b23c',
    deco: 'pillars', clouds: false, stars: true
  }
};

/* ---------------------------------------------------------------------------
   CONFIGURACIÓN DE LOS 10 NIVELES
--------------------------------------------------------------------------- */
const LEVEL_CONFIGS = [
  { name: 'Pradera Verde',           theme: 'grass',   width: 40000, goomba: 24, runner: 0,  thrower: 0  },
  { name: 'Colinas Soleadas',        theme: 'grass',   width: 42800, goomba: 18, runner: 6,  thrower: 0,  onda: 5  },
  { name: 'Desierto Ardiente',       theme: 'desert',  width: 45600, goomba: 16, runner: 8,  thrower: 4,  onda: 5,  bomber: 3  },
  { name: 'Cuevas Azules',           theme: 'cave',    width: 48400, goomba: 15, runner: 9,  thrower: 6,  onda: 6,  bomber: 4,  volador: 4  },
  { name: 'Bosque Helado',           theme: 'snow',    width: 51200, goomba: 14, runner: 10, thrower: 8,  onda: 6,  bomber: 5,  volador: 5,  saltarin: 4  },
  { name: 'Selva Profunda',          theme: 'forest',  width: 54000, goomba: 14, runner: 11, thrower: 9,  onda: 6,  bomber: 5,  volador: 6,  saltarin: 5,  clon: 3  },
  { name: 'Costa Coral',             theme: 'beach',   width: 56800, goomba: 13, runner: 12, thrower: 10, onda: 7,  bomber: 6,  volador: 6,  saltarin: 5,  clon: 4  },
  { name: 'Volcán Rugiente',         theme: 'volcano', width: 59600, goomba: 13, runner: 13, thrower: 11, onda: 7,  bomber: 6,  volador: 7,  saltarin: 6,  clon: 4  },
  { name: 'Reino de las Nubes',      theme: 'sky',     width: 62400, goomba: 12, runner: 13, thrower: 12, onda: 8,  bomber: 7,  volador: 7,  saltarin: 6,  clon: 5  },
  { name: 'Castillo del Rey Sombra', theme: 'castle',  width: 3600,  boss: true }
];

/* ---------------------------------------------------------------------------
   BALDOSAS Y COLISIONES
--------------------------------------------------------------------------- */
function tileAt(world, tx, ty) {
  if (tx < 0 || tx >= world.cols) return T.DIRT;   // paredes laterales sólidas
  if (ty < 0 || ty >= ROWS) return T.EMPTY;
  return world.tiles[ty * world.cols + tx];
}
function solidAtPx(world, px, py) {
  return isSolidTile(tileAt(world, Math.floor(px / TILE), Math.floor(py / TILE)));
}

function resolveX(e, world) {
  const y0 = Math.floor(e.y / TILE);
  const y1 = Math.floor((e.y + e.h - 0.001) / TILE);
  if (e.vx > 0) {
    const tx = Math.floor((e.x + e.w - 0.001) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      if (isSolidTile(tileAt(world, tx, ty))) { e.x = tx * TILE - e.w; e.vx = 0; e.hitWall = 1; return; }
    }
  } else if (e.vx < 0) {
    const tx = Math.floor(e.x / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      if (isSolidTile(tileAt(world, tx, ty))) { e.x = (tx + 1) * TILE; e.vx = 0; e.hitWall = -1; return; }
    }
  }
}

function resolveY(e, world, prevBottom) {
  const x0 = Math.floor(e.x / TILE);
  const x1 = Math.floor((e.x + e.w - 0.001) / TILE);

  if (e.vy > 0) {
    const ty = Math.floor((e.y + e.h - 0.001) / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(world, tx, ty);
      if (isSolidTile(t) || (t === T.ONEWAY && prevBottom <= ty * TILE + 2)) {
        e.y = ty * TILE - e.h; e.vy = 0; e.onGround = true; return;
      }
    }
  } else if (e.vy < 0) {
    const ty = Math.floor(e.y / TILE);
    let best = -1, bestD = 1e9;
    for (let tx = x0; tx <= x1; tx++) {
      if (isSolidTile(tileAt(world, tx, ty))) {
        const d = Math.abs((tx + 0.5) * TILE - (e.x + e.w / 2));
        if (d < bestD) { bestD = d; best = tx; }
      }
    }
    if (best >= 0) {
      e.y = (ty + 1) * TILE; e.vy = 0;
      if (e.onCeilingHit) e.onCeilingHit(best, ty);
    }
  }
}

function moveAndCollide(e, dt, world) {
  e.hitWall = 0;
  e.onGround = false;
  e.x += e.vx * dt;
  resolveX(e, world);
  const prevBottom = e.y + e.h;
  e.y += e.vy * dt;
  resolveY(e, world, prevBottom);
}

/* ---------------------------------------------------------------------------
   GENERADOR PROCEDURAL DE NIVELES
   Cada nivel es determinista a partir de su semilla -> se puede reconstruir
   exactamente igual tras morir (respawn en el punto de control).
--------------------------------------------------------------------------- */
function chooseChunk(rng) {
  const r = rng();
  if (r < 0.19) return 'flat';
  if (r < 0.33) return 'gap';
  if (r < 0.50) return 'platform';
  if (r < 0.64) return 'hill';
  if (r < 0.76) return 'stairs';
  if (r < 0.88) return 'pipe';
  return 'tower';
}

function generateLevel(cfg, levelIndex) {
  const rng = makeRNG(0x5eed + levelIndex * 7919);
  const W = Math.max(80, Math.ceil(cfg.width / TILE));
  const tiles = new Uint8Array(W * ROWS);
  const entities = [];
  const blockItems = {};
  const checkpoints = [];
  let flagTx = W - 10, flagTy = 14;
  let playerStart = { tx: 5, ty: 13 };

  const set = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < ROWS) tiles[y * W + x] = v; };
  const column = (x, top) => {
    if (x < 0 || x >= W) return;
    for (let y = 0; y < ROWS; y++) {
      tiles[y * W + x] = (y < top) ? T.EMPTY : (y === top ? T.GROUND : T.DIRT);
    }
  };
  const clearCol = x => { if (x < 0 || x >= W) return; for (let y = 0; y < ROWS; y++) tiles[y * W + x] = T.EMPTY; };
  const flat = (x0, x1, top) => { for (let x = x0; x < x1; x++) column(x, top); };

  const addEnemy = (kind, tx, ty) => entities.push({ kind, tx, ty });
  const addCoin  = (tx, ty) => entities.push({ kind: 'coin', tx, ty });
  const addItem  = (tx, ty, item) => { blockItems[ty * W + tx] = item; };
  const pickItem = () => {
    const r = rng();
    if (r < 0.04) return 'heart';
    if (r < 0.22) return 'mushroom';
    if (r < 0.44) return ABILITY_KEYS[Math.floor(rng() * ABILITY_KEYS.length)];
    return 'coin';
  };

  /* ---------------- Nivel 10: arena del jefe ---------------- */
  if (cfg.boss) {
    const gy = 14;
    flat(0, W, gy);
    /* plataformas para esquivar */
    const platforms = [[10, 6, gy - 4], [Math.floor(W / 2) - 3, 7, gy - 5], [W - 20, 6, gy - 4]];
    for (const [px, pw, py] of platforms) {
      for (let k = 0; k < pw; k++) set(px + k, py, T.ONEWAY);
      for (let k = 0; k < pw; k += 2) addCoin(px + k, py - 1);
    }
    /* bloques con hongo al inicio */
    for (let i = 0; i < 3; i++) { set(6 + i, gy - 4, T.QUESTION); addItem(6 + i, gy - 4, i === 1 ? 'mushroom' : 'coin'); }
    set(3, gy - 8, T.QUESTION); addItem(3, gy - 8, 'heart');
    /* adornos elevados (fuera del camino para no bloquear al jefe) */
    for (let i = 0; i < 5; i++) set(20 + i, gy - 9, T.BRICK);
    for (let i = 0; i < 5; i++) set(W - 26 - i, gy - 9, T.BRICK);
    for (let i = 0; i < 5; i++) addCoin(20 + i, gy - 10);

    playerStart = { tx: 3, ty: gy - 1 };
    flagTx = -1;
    return { tiles, cols: W, entities, blockItems, checkpoints, flagTx, flagTy, playerStart, isBoss: true, gy };
  }

  /* ---------------- Niveles 1..9 ---------------- */
  let gy = 14;
  let x = 0;
  flat(0, 18, gy);
  playerStart = { tx: 4, ty: gy - 1 };
  x = 18;

  /* bolsa de enemigos barajada */
  const pool = [];
  for (let i = 0; i < (cfg.goomba   || 0); i++) pool.push('goomba');
  for (let i = 0; i < (cfg.runner   || 0); i++) pool.push('runner');
  for (let i = 0; i < (cfg.thrower  || 0); i++) pool.push('thrower');
  for (let i = 0; i < (cfg.onda     || 0); i++) pool.push('onda');
  for (let i = 0; i < (cfg.bomber   || 0); i++) pool.push('bomber');
  for (let i = 0; i < (cfg.volador  || 0); i++) pool.push('volador');
  for (let i = 0; i < (cfg.saltarin || 0); i++) pool.push('saltarin');
  for (let i = 0; i < (cfg.clon     || 0); i++) pool.push('clon');
  shuffle(pool, rng);
  let pi = 0;
  const takeEnemy = () => (pi < pool.length ? pool[pi++] : null);

  /* puntos de control a 1/3 y 2/3 */
  const cpSet = new Set([Math.floor(x + (W - x) * 0.34), Math.floor(x + (W - x) * 0.68)]);

  const endZone = W - 26;
  while (x < endZone) {
    const chunksLeft  = Math.max(1, Math.floor((endZone - x) / 13));
    const enemiesLeft = pool.length - pi;
    const pending = (enemiesLeft >= chunksLeft || rng() < 0.62) ? takeEnemy() : null;
    const type = chooseChunk(rng);

    /* --- punto de control --- */
    if (cpSet.has(x) || (x > 40 && [...cpSet].some(c => Math.abs(c - x) < 14))) {
      const c = [...cpSet].find(c => Math.abs(c - x) < 14);
      if (c !== undefined) {
        checkpoints.push({ tx: x + 2, ty: gy - 1, active: false });
        cpSet.delete(c);
      }
    }

    if (type === 'flat') {
      const len = 9 + Math.floor(rng() * 8);
      flat(x, x + len, gy);
      if (rng() < 0.45) {                       // hilera de monedas
        const n = 3 + Math.floor(rng() * 4);
        for (let i = 0; i < n; i++) addCoin(x + 3 + i, gy - 3);
      }
      if (rng() < 0.35) {                       // par de bloques
        const bx = x + 4 + Math.floor(rng() * (len - 7));
        set(bx, gy - 4, T.QUESTION); addItem(bx, gy - 4, pickItem());
        if (rng() < 0.6) { set(bx + 1, gy - 4, T.BRICK); set(bx + 2, gy - 4, T.QUESTION); addItem(bx + 2, gy - 4, pickItem()); }
      }
      if (pending) addEnemy(pending, x + len - 3, gy - 1);
      x += len;

    } else if (type === 'gap') {
      const len = 7 + Math.floor(rng() * 6);
      flat(x, x + len, gy);
      x += len;
      const gw = 2 + Math.floor(rng() * 2);     // 2..3 baldosas de pozo
      for (let i = 0; i < gw; i++) {
        clearCol(x + i);
        addCoin(x + i, gy - 2 - Math.round(Math.sin(((i + 0.5) / gw) * Math.PI) * 2));
      }
      x += gw;
      flat(x, x + 5, gy);
      if (pending) addEnemy(pending, x + 3, gy - 1);
      x += 5;

    } else if (type === 'platform') {
      const len = 13 + Math.floor(rng() * 9);
      flat(x, x + len, gy);
      const n = 1 + Math.floor(rng() * 2);
      for (let i = 0; i < n; i++) {
        const px = x + 2 + Math.floor(rng() * Math.max(1, len - 9));
        const py = gy - 3 - Math.floor(rng() * 3);
        const pw = 3 + Math.floor(rng() * 4);
        for (let k = 0; k < pw; k++) set(px + k, py, T.ONEWAY);
        if (rng() < 0.6) for (let k = 0; k < pw; k++) addCoin(px + k, py - 1);
        if (rng() < 0.3 && pending) { addEnemy(pending, px + 1, py - 1); }
      }
      if (pending && pi > 0 && !entities.some(e => e.kind === pending && e.tx >= x && e.tx < x + len)) {
        addEnemy(pending, x + len - 4, gy - 1);
      }
      x += len;

    } else if (type === 'hill') {
      const len = 13 + Math.floor(rng() * 9);
      const peak = clamp(gy - 1 - Math.floor(rng() * 3), 9, 15);
      for (let i = 0; i < len; i++) {
        const t = i / (len - 1);
        column(x + i, Math.round(gy + (peak - gy) * Math.sin(t * Math.PI)));
      }
      if (rng() < 0.5) { for (let i = 0; i < 4; i++) addCoin(x + Math.floor(len / 2) - 2 + i, peak - 2); }
      if (pending) addEnemy(pending, x + Math.floor(len / 2), peak - 1);
      x += len;

    } else if (type === 'stairs') {
      const h = 2 + Math.floor(rng() * 3);
      const len = h * 2 + 6;
      flat(x, x + len, gy);
      for (let i = 0; i < h; i++) for (let k = 0; k <= i; k++) set(x + 2 + i, gy - 1 - k, T.BRICK);
      for (let i = 0; i < h; i++) for (let k = 0; k <= h - 1 - i; k++) set(x + 2 + h + i, gy - 1 - k, T.BRICK);
      if (rng() < 0.5) { set(x + 2 + h, gy - h - 3, T.QUESTION); addItem(x + 2 + h, gy - h - 3, pickItem()); }
      if (pending) addEnemy(pending, x + len - 3, gy - 1);
      x += len;

    } else if (type === 'pipe') {
      const len = 9 + Math.floor(rng() * 7);
      flat(x, x + len, gy);
      const ph = 2 + Math.floor(rng() * 2);
      const px = x + 3;
      for (let i = 0; i < 2; i++) for (let k = 0; k < ph; k++) set(px + i, gy - 1 - k, T.PIPE);
      if (rng() < 0.6) addCoin(px, gy - ph - 2);
      if (rng() < 0.5) { const bx = px + 4; set(bx, gy - 4, T.QUESTION); addItem(bx, gy - 4, pickItem()); }
      if (pending) addEnemy(pending, px + 5, gy - 1);
      x += len;

    } else { /* tower */
      const len = 11 + Math.floor(rng() * 8);
      flat(x, x + len, gy);
      const bx = x + 4 + Math.floor(rng() * 3);
      const n = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) {
        if (rng() < 0.5) { set(bx + i, gy - 4, T.QUESTION); addItem(bx + i, gy - 4, pickItem()); }
        else set(bx + i, gy - 4, T.BRICK);
      }
      if (rng() < 0.4) { set(bx + 1, gy - 8, T.QUESTION); addItem(bx + 1, gy - 8, 'mushroom'); }
      for (let i = 0; i < n; i += 2) addCoin(bx + i, gy - 6);
      if (pending) addEnemy(pending, x + 1, gy - 1);
      x += len;
    }
  }

  /* recta final + bandera */
  flat(x, W - 4, gy);
  flagTx = W - 8; flagTy = gy;

  /* ------------------------------------------------------------------
     BLOQUES DE PODER GARANTIZADOS
     Uno por cada poder, repartidos a lo largo del nivel, para que el
     jugador siempre pueda conseguir Rayo / Vuelo / Súper Salto / Fuego.
  ------------------------------------------------------------------ */
  const groundTxAt = tx0 => {
    if (tx0 < 0 || tx0 >= W) return -1;
    for (let ty = 0; ty < ROWS; ty++) if (isSolidTile(tiles[ty * W + tx0])) return ty;
    return -1;
  };
  for (let i = 0; i < ABILITY_KEYS.length; i++) {
    const base = Math.floor(W * (0.14 + i * 0.20));
    for (let k = 0; k < 12; k++) {
      const bx = base + k * 2;
      if (bx < 36 || bx >= W - 14) break;
      const gr = groundTxAt(bx);
      if (gr < 6 || gr >= ROWS - 1) continue;
      const by = gr - 4;
      const idx = by * W + bx;
      if (tiles[idx] !== T.EMPTY) continue;
      tiles[idx] = T.QUESTION;
      blockItems[idx] = ABILITY_KEYS[i];
      break;
    }
  }

  /* ------------------------------------------------------------------
     SEGURIDAD DE DISEÑO
     Los enemigos solo se colocan en terreno LLANO y a más de 12 baldosas
     de cualquier precipicio (por delante y por detrás): así no aparecen
     justo donde caes al saltar un pozo y siempre da tiempo a reaccionar.
  ------------------------------------------------------------------ */
  const groundRowAt = tx => {
    if (tx < 0 || tx >= W) return -2;
    for (let ty = 0; ty < ROWS; ty++) if (isSolidTile(tiles[ty * W + tx])) return ty;
    return -1;                                  // pozo, sin suelo
  };
  const safe = [];
  const usedTx = new Set();                     // evita dos enemigos en la misma baldosa
  for (const e of entities) {
    if (e.kind === 'coin') { safe.push(e); continue; }
    let tx = e.tx, tries = 0, row = -1, placed = false;
    while (tries < 18 && !placed) {
      row = groundRowAt(tx);
      let ok = row >= 13;                        // solo terreno bajo (cerca del suelo base)
      if (ok) for (let k = -2; k <= 2; k++) { if (groundRowAt(tx + k) !== row) { ok = false; break; } }
      if (ok) for (let k = -12; k <= 14; k++) { if (groundRowAt(tx + k) < 0) { ok = false; break; } }
      if (ok) for (let k = -2; k <= 2; k++) { if (usedTx.has(tx + k)) { ok = false; break; } }
      if (ok) { placed = true; break; }
      tx -= 2; tries++;
    }
    if (placed && tx > 34 && !(e.kind === 'thrower' && tx < 46)) {
      e.tx = tx;
      e.ty = (e.kind === 'volador') ? Math.max(3, row - 4) : row - 1;
      usedTx.add(tx); safe.push(e);
    }
  }

  return {
    tiles, cols: W, entities: safe, blockItems, checkpoints,
    flagTx, flagTy, playerStart, isBoss: false, gy
  };
}
