'use strict';
/* ============================================================================
   SALTO ESTELAR — Parte 4/4: estado del juego, pantallas, HUD y bucle
   ========================================================================== */

const SCREENS = ['title', 'intro', 'pause', 'dead', 'clear', 'gameover', 'victory'];
const dom = {};

const Game = {
  scene: 'title',
  levelIndex: 1,
  world: null,
  lives: 3,
  coins: 0,
  score: 0,
  playerPower: 0,
  playerAbility: null,
  respawn: { tx: 5, ty: 13 },
  timeLeft: LEVEL_TIME,
  introTimer: 0,
  deadTimer: 0,
  clearTimer: 0,
  shakeAmt: 0,
  unlocked: 1,
  completed: {},
  muted: false,

  /* ---------------------------------------------------------------- */
  init() {
    dom.canvas    = document.getElementById('game');
    dom.ctx       = dom.canvas.getContext('2d');
    dom.hud       = document.getElementById('hud');
    dom.level     = document.getElementById('hud-level');
    dom.lives     = document.getElementById('hud-lives');
    dom.coins     = document.getElementById('hud-coins');
    dom.score     = document.getElementById('hud-score');
    dom.time      = document.getElementById('hud-time');
    dom.power     = document.getElementById('hud-power');
    dom.powerTxt  = document.getElementById('hud-power-txt');
    dom.bossbar   = document.getElementById('bossbar');
    dom.bossFill  = document.getElementById('bossbar-fill');
    dom.bossState = document.getElementById('bossbar-state');
    dom.overlay   = document.getElementById('overlay');
    dom.touch     = document.getElementById('touch');
    dom.loader    = document.getElementById('loader-fill');

    this.loadProgress();
    this.buildLevelGrid();
    this.bindEvents();
    hideScreens();
    showScreen('title');

    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      dom.touch.classList.remove('hidden');
      showScreen('title');
    }
  },

  /* --------------------------- progreso --------------------------- */
  loadProgress() {
    try {
      const raw = localStorage.getItem('salto-estelar-v1');
      if (raw) {
        const d = JSON.parse(raw);
        this.unlocked  = clamp(d.unlocked || 1, 1, 10);
        this.completed = d.completed || {};
      }
    } catch (e) { /* sin almacenamiento disponible */ }
  },
  saveProgress() {
    try {
      localStorage.setItem('salto-estelar-v1', JSON.stringify({
        unlocked: this.unlocked, completed: this.completed
      }));
    } catch (e) { /* ignorar */ }
  },

  buildLevelGrid() {
    const grid = document.getElementById('level-grid');
    grid.innerHTML = '';
    for (let i = 1; i <= 10; i++) {
      const cfg = LEVEL_CONFIGS[i - 1];
      const btn = document.createElement('button');
      btn.className = 'lv' + (cfg.boss ? ' boss' : '');
      btn.dataset.level = i;
      btn.innerHTML = (cfg.boss ? '☠' : i) +
        '<small>' + (cfg.boss ? 'JEFE' : cfg.name.split(' ')[0].slice(0, 7)) + '</small>';
      if (this.completed[i]) btn.classList.add('done');
      if (i > this.unlocked) btn.classList.add('locked');
      btn.title = 'Nivel ' + i + ' — ' + cfg.name;
      grid.appendChild(btn);
    }
  },

  /* --------------------------- eventos --------------------------- */
  bindEvents() {
    window.addEventListener('keydown', e => {
      if (e.repeat) { if (['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key)) e.preventDefault(); return; }
      Input.keyDown(e);
    });
    window.addEventListener('keyup', e => Input.keyUp(e));
    window.addEventListener('blur', () => Input.reset());

    dom.overlay.addEventListener('click', e => {
      const lv = e.target.closest('.lv');
      if (lv) {
        const n = parseInt(lv.dataset.level, 10);
        if (n > this.unlocked) { this.flashLocked(lv); return; }
        this.startLevel(n);
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      this.action(btn.dataset.action);
    });

    /* controles táctiles */
    for (const b of dom.touch.querySelectorAll('[data-tkey]')) {
      const key = b.dataset.tkey;
      const down = e => { e.preventDefault(); b.classList.add('down'); Input.press(key, true); Sound.init(); };
      const up   = e => { e.preventDefault(); b.classList.remove('down'); Input.press(key, false); };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
    }

    document.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && this.scene === 'title') { this.startLevel(this.unlocked); e.preventDefault(); }
    });
  },

  flashLocked(el) {
    el.style.borderColor = '#ff6b6b';
    setTimeout(() => { el.style.borderColor = ''; }, 260);
  },

  action(a) {
    Sound.init();
    switch (a) {
      case 'play':    this.startLevel(this.unlocked); break;
      case 'unlock':  this.unlocked = 10; this.saveProgress(); this.buildLevelGrid(); break;
      case 'mute':    this.toggleMute(); break;
      case 'resume':  this.resume(); break;
      case 'restart': this.startLevel(this.levelIndex); break;
      case 'menu':    this.goToMenu(); break;
      case 'next':    this.nextLevel(); break;
      case 'retry':   this.startLevel(this.levelIndex); break;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    Sound.enabled = !this.muted;
    const btn = document.getElementById('btn-mute');
    if (btn) btn.textContent = this.muted ? '🔇 Sonido: OFF' : '🔊 Sonido: ON';
  },

  togglePause() {
    if (this.scene === 'playing') {
      this.scene = 'paused';
      showScreen('pause');
    } else if (this.scene === 'paused') {
      this.resume();
    }
  },
  resume() {
    if (this.scene !== 'paused') return;
    this.scene = 'playing';
    hideScreens();
  },

  goToMenu() {
    this.scene = 'title';
    Input.reset();
    this.buildLevelGrid();
    showScreen('title');
    dom.hud.classList.add('hidden');
    dom.bossbar.classList.add('hidden');
  },

  /* --------------------------- flujo --------------------------- */
  startLevel(index) {
    this.levelIndex = clamp(index, 1, 10);
    this.playerPower = 0;
    this.playerAbility = null;
    this.timeLeft = LEVEL_TIME;
    this.world = new World(this.levelIndex);
    this.respawn = { tx: this.world.playerStart.tx, ty: this.world.playerStart.ty };
    Input.reset();

    const cfg = LEVEL_CONFIGS[this.levelIndex - 1];
    document.getElementById('intro-num').textContent = this.levelIndex;
    document.getElementById('intro-name').textContent = cfg.name;
    document.getElementById('intro-sub').textContent =
      cfg.boss ? '¡Cuidado con el Rey Sombra!' : 'Objetivo: llega a la bandera';

    this.scene = 'intro';
    this.introTimer = 2.5;
    if (dom.loader) dom.loader.style.width = '0%';
    showScreen('intro');
    dom.hud.classList.remove('hidden');
    dom.bossbar.classList.toggle('hidden', !cfg.boss);
    updateHUD();
  },

  onPlayerDied() {
    this.lives--;
    this.scene = 'dying';
    this.deadTimer = 2.3;
    const sub = document.getElementById('dead-sub');
    if (sub) sub.textContent = this.lives > 0
      ? ('Te quedan ' + this.lives + (this.lives === 1 ? ' vida' : ' vidas'))
      : 'Sin vidas restantes...';
    showScreen('dead');
    updateHUD();
  },

  afterDeath() {
    if (this.lives > 0) {
      this.playerPower = 0;
      this.timeLeft = LEVEL_TIME;
      this.world.build(this.respawn.tx, this.respawn.ty);
      this.scene = 'playing';
      hideScreens();
      updateHUD();
    } else {
      this.scene = 'gameover';
      showScreen('gameover');
    }
  },

  onLevelComplete() {
    if (this.scene !== 'playing') return;
    this.scene = 'clearing';
    this.clearTimer = 1.9;
    this.playerPower = this.world.player.power;
    Sound.clear();
    /* fuegos artificiales */
    for (let i = 0; i < 24; i++) {
      const x = this.world.player.cx + (Math.random() - 0.5) * 420;
      const y = this.world.player.cy - 60 - Math.random() * 160;
      this.world.puff(x, y, ['#ffd166', '#7dffb0', '#8fd0ff', '#ff9ecb'][i % 4], 3);
    }
    this.completed[this.levelIndex] = true;
    if (this.levelIndex + 1 > this.unlocked) this.unlocked = Math.min(10, this.levelIndex + 1);
    this.saveProgress();
  },

  showClearScreen() {
    const cfg = LEVEL_CONFIGS[this.levelIndex - 1];
    const bonus = Math.floor(Math.max(0, this.timeLeft)) * 10;
    this.score += bonus;
    document.getElementById('clear-name').textContent = 'Nivel ' + this.levelIndex + ' · ' + cfg.name;
    document.getElementById('clear-enemies').textContent = this.world.enemiesDefeated;
    document.getElementById('clear-coins').textContent = this.world.coinsCollected;
    document.getElementById('clear-time').textContent = formatTime(LEVEL_TIME - this.timeLeft);
    document.getElementById('clear-bonus').textContent = '+' + bonus;
    const nextBtn = document.querySelector('#screen-clear [data-action="next"]');
    if (nextBtn) nextBtn.textContent = this.levelIndex >= 9 ? 'Enfrentar al jefe ▶' : 'Siguiente nivel ▶';
    showScreen('clear');
  },

  nextLevel() {
    if (this.levelIndex >= 10) { this.victory(); return; }
    this.startLevel(this.levelIndex + 1);
  },

  victory() {
    if (this.scene === 'victory') return;
    this.scene = 'victory';
    this.completed[10] = true;
    this.unlocked = 10;
    this.saveProgress();
    document.getElementById('victory-score').textContent = this.score;
    document.getElementById('victory-coins').textContent = this.coins;
    document.getElementById('victory-lives').textContent = this.lives;
    Sound.win();
    showScreen('victory');
    dom.bossbar.classList.add('hidden');
  },

  /* --------------------------- utilidades --------------------------- */
  addScore(n) { this.score += n; updateHUD(); },
  addText(str, color) {
    if (this.world && this.world.player) {
      const p = this.world.player;
      this.world.text(p.cx, p.top - 22, str, color);
    }
  },
  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); },

  /* --------------------------- bucle lógico --------------------------- */
  update(dt) {
    this.shakeAmt *= Math.pow(0.0015, dt);
    if (this.shakeAmt < 0.3) this.shakeAmt = 0;

    if (this.scene === 'intro') {
      this.introTimer -= dt;
      if (dom.loader) dom.loader.style.width = (100 * (1 - this.introTimer / 2.5)) + '%';
      if (this.introTimer <= 0) { this.scene = 'playing'; hideScreens(); }
      return;
    }

    if (this.scene === 'dying') {
      this.deadTimer -= dt;
      if (this.world) this.world.update(dt);
      if (this.deadTimer <= 0) this.afterDeath();
      return;
    }

    if (this.scene === 'clearing') {
      this.clearTimer -= dt;
      if (this.world) this.world.update(dt);
      if (this.clearTimer <= 0) { this.scene = 'clear'; this.showClearScreen(); }
      updateHUD();
      return;
    }

    if (this.scene === 'playing') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = LEVEL_TIME;
        if (this.world) this.world.player.die(this.world);
        return;
      }
      if (this.world) this.world.update(dt);
      updateHUD();
      return;
    }
  }
};

/* ---------------------------------------------------------------------------
   PANTALLAS
--------------------------------------------------------------------------- */
function hideScreens() {
  for (const s of SCREENS) {
    const el = document.getElementById('screen-' + s);
    if (el) el.classList.add('hidden');
  }
  const ov = document.getElementById('overlay');
  if (ov) ov.style.pointerEvents = 'none';
}
function showScreen(name) {
  hideScreens();
  const el = document.getElementById('screen-' + name);
  if (el) el.classList.remove('hidden');
  const ov = document.getElementById('overlay');
  if (ov) ov.style.pointerEvents = 'auto';
}

/* ---------------------------------------------------------------------------
   HUD
--------------------------------------------------------------------------- */
function updateHUD() {
  if (!dom.level) return;
  dom.level.textContent = Game.levelIndex;
  dom.lives.textContent = Game.lives;
  dom.coins.textContent = Game.coins;
  dom.score.textContent = String(Game.score).padStart(6, '0');
  dom.time.textContent = formatTime(Game.timeLeft);

  const p = Game.world ? Game.world.player : null;
  if (p && p.big) {
    const info = (p.ability && ABILITY_INFO[p.ability]) ? ABILITY_INFO[p.ability] : null;
    dom.powerTxt.textContent = 'GRANDE · ' + (info ? info.name : 'ESCUDO');
    dom.power.classList.add('is-big');
    dom.powerTxt.style.color = info ? info.color : '#7dffb0';
  } else {
    dom.powerTxt.textContent = 'PEQUEÑO';
    dom.power.classList.remove('is-big');
    dom.powerTxt.style.color = '#ffd166';
  }

  const b = Game.world ? Game.world.boss : null;
  if (b && !dom.bossbar.classList.contains('hidden')) {
    dom.bossFill.style.width = Math.max(0, (b.hp / b.maxHp) * 100) + '%';
    dom.bossState.textContent = b.stateLabel;
  }
}

/* ---------------------------------------------------------------------------
   ARRANQUE
--------------------------------------------------------------------------- */
let lastT = 0;
let accTime = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (!lastT) lastT = now;
  let delta = (now - lastT) / 1000;
  lastT = now;
  if (delta > 0.25) delta = 0.25;

  accTime += delta;
  let steps = 0;
  while (accTime >= DT && steps < 5) {
    Game.update(DT);
    accTime -= DT;
    steps++;
  }
  if (steps >= 5) accTime = 0;

  Input.jumpPressed = false;
  Input.powerPressed = false;

  try { Render.draw(); } catch (err) { console.error(err); }
}

window.addEventListener('load', () => {
  Game.init();
  requestAnimationFrame(frame);
});
