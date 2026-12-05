'use strict';
/* ============================================================================
   SALTO ESTELAR — Parte 3/4: el mundo
   Reúne las baldosas, las entidades, la cámara y toda la lógica de interacción
   (bloques, monedas, hongos, enemigos, jefe, puntos de control y bandera).
   ========================================================================== */

/* Prueba de pisotón: tolerante, se adapta a la velocidad de caída para que
   pisar a un enemigo funcione aunque el jugador venga rápido desde arriba. */
function stompTest(p, e, base) {
  if (p.prevVy <= 0) return false;
  const tol = (base || 14) + p.prevVy * DT;
  if (p.prevBottom <= e.top + tol) return true;
  /* margen extra: cayendo con fuerza y todavía por encima del centro */
  return p.prevVy > 120 && p.bottom > e.top && p.bottom < e.cy + 4;
}

function spawnFromDef(d, world) {
  const cx = (d.tx + 0.5) * TILE;
  const footY = (d.ty + 1) * TILE;
  switch (d.kind) {
    case 'goomba':   return new Goomba(cx - 14, footY - 28);
    case 'runner':   return new Runner(cx - 15, footY - 32);
    case 'thrower':  return new Thrower(cx - 15, footY - 34);
    case 'onda':     return new Onda(cx - 15, footY - 30);
    case 'bomber':   return new Bomber(cx - 15, footY - 30);
    case 'volador':  return new Volador(cx - 15, footY - 24);
    case 'saltarin': return new Saltarin(cx - 14, footY - 30);
    case 'clon':     return new Clon(cx - 14, footY - 28, false);
    case 'coin':     return new Coin(cx, (d.ty + 0.5) * TILE);
    default:         return null;
  }
}

class World {
  constructor(levelIndex) {
    this.levelIndex = levelIndex;
    this.cfg = LEVEL_CONFIGS[levelIndex - 1];
    this.theme = THEMES[this.cfg.theme];

    const gen = generateLevel(this.cfg, levelIndex);
    this.tiles   = gen.tiles;
    this.cols    = gen.cols;
    this.blockItems = gen.blockItems;
    this.defs    = gen.entities;
    this.flagTx  = gen.flagTx;
    this.flagTy  = gen.flagTy;
    this.isBoss  = gen.isBoss;
    this.playerStart = gen.playerStart;
    this.cpDefs  = gen.checkpoints;
    this.pixelWidth  = this.cols * TILE;

    this.coinsCollected  = 0;
    this.enemiesDefeated = 0;
    this.finished = false;
    this.time = 0;
    this.bossWin = false;
    this.bossWinT = 0;

    this.build(this.playerStart.tx, this.playerStart.ty, true);
  }

  /* ------------------ construcción / reconstrucción ------------------ */
  build(tx, ty) {
    this.entities  = [];
    this.particles = [];
    this.texts     = [];
    this.bumps     = new Map();
    this.boss      = null;
    this.finished  = false;

    for (const d of this.defs) {
      const e = spawnFromDef(d, this);
      if (e) this.entities.push(e);
    }

    /* jefe del nivel 10 */
    if (this.isBoss) {
      const bx = this.pixelWidth - 620;
      const by = 14 * TILE - 100;
      const b = new Boss(bx, by);
      b.active = true;
      this.boss = b;
      this.entities.push(b);
    }

    /* jugador */
    const p = new Player(tx * TILE + 5, ty * TILE + TILE - 28);
    p.setPower(Game.playerPower || 0);
    if (Game.playerAbility) p.ability = Game.playerAbility;
    p.invuln = 1.4;
    this.player = p;
    this.entities.push(p);

    this.camX = clamp(p.cx - VIEW_W * 0.4, 0, Math.max(0, this.pixelWidth - VIEW_W));
  }

  setTile(tx, ty, v) {
    if (tx < 0 || tx >= this.cols || ty < 0 || ty >= ROWS) return;
    this.tiles[ty * this.cols + tx] = v;
  }

  spawn(e)      { this.entities.push(e); return e; }
  puff(x, y, color, count) {
    count = count || 6;
    for (let i = 0; i < count; i++) this.particles.push(new Particle(x, y, color));
  }
  text(x, y, str, color) { this.texts.push(new FloatText(x, y, str, color)); }

  /* ------------------ bucle ------------------ */
  update(dt) {
    this.time += dt;

    /* activación de entidades al acercarse la cámara */
    const centerCam = this.camX + VIEW_W * 0.5;
    for (const e of this.entities) {
      if (e.active === false) {
        if (Math.abs(e.cx - centerCam) < VIEW_W * 1.3) e.active = true;
      }
    }

    for (const e of this.entities) {
      if (e.active === false || e.remove) continue;
      e.update(dt, this);
    }

    for (const p of this.particles) p.update(dt);
    for (const t of this.texts) t.update(dt);

    this.handleCollisions();
    this.checkCheckpoints();
    this.checkFlag();

    /* jefe derrotado => victoria */
    if (this.isBoss && this.boss && this.boss.hp <= 0 && !this.bossWin) {
      this.bossWin = true;
      this.bossWinT = 3.0;
    }
    if (this.bossWin) {
      this.bossWinT -= dt;
      if (this.bossWinT <= 0 && this.bossWinT > -900) { this.bossWinT = -1000; Game.victory(); }
    }

    /* animación de bloques golpeados */
    for (const [k, v] of this.bumps) {
      const nv = v - dt;
      if (nv <= 0) this.bumps.delete(k); else this.bumps.set(k, nv);
    }

    /* limpieza */
    this.entities  = this.entities.filter(e => !e.remove);
    this.particles = this.particles.filter(p => !p.remove);
    this.texts     = this.texts.filter(t => !t.remove);

    /* cámara */
    const p = this.player;
    const target = clamp(p.cx - VIEW_W * 0.42 + p.vx * 0.10, 0, Math.max(0, this.pixelWidth - VIEW_W));
    this.camX += (target - this.camX) * Math.min(1, dt * 8);
  }

  /* ------------------ bloques ------------------ */
  bumpBlock(tx, ty) { this.bumps.set(ty * this.cols + tx, 0.20); }

  hitBlockFromBelow(player, tx, ty) {
    const t = tileAt(this, tx, ty);

    if (t === T.QUESTION) {
      this.setTile(tx, ty, T.USED);
      this.bumpBlock(tx, ty);
      const key = ty * this.cols + tx;
      const item = this.blockItems[key] || 'coin';
      delete this.blockItems[key];

      if (item === 'coin') {
        this.entities.push(new CoinPop((tx + 0.5) * TILE, ty * TILE));
        this.collectCoin();
      } else if (item === 'mushroom') {
        this.entities.push(new Mushroom(tx * TILE + 3, ty * TILE + 6));
        this.puff((tx + 0.5) * TILE, ty * TILE, '#ffffff', 6);
        Sound.power();
      } else if (item === 'heart') {
        this.entities.push(new Heart(tx * TILE + 4, ty * TILE + 10));
        this.puff((tx + 0.5) * TILE, ty * TILE, '#ff7fb0', 8);
        Sound.power();
      } else {
        /* objeto de poder (rayo / vuelo / súper salto / fuego) */
        this.entities.push(new Item(tx * TILE + 3, ty * TILE + 6, item));
        const info = ABILITY_INFO[item] || { color: '#ffd166' };
        this.puff((tx + 0.5) * TILE, ty * TILE, info.color, 10);
        Sound.power();
      }
      return;
    }

    if (t === T.BRICK) {
      if (player.big) {
        this.setTile(tx, ty, T.EMPTY);
        this.puff((tx + 0.5) * TILE, (ty + 0.5) * TILE, this.theme.brick, 14);
        Game.addScore(50);
        Game.shake(5);
        Sound.stomp();
      } else {
        this.bumpBlock(tx, ty);
        Sound.bump();
      }
      return;
    }

    if (isSolidTile(t)) Sound.bump();
  }

  /* ------------------ recolección ------------------ */
  collectCoin() {
    this.coinsCollected++;
    Game.coins++;
    Game.addScore(100);
    Sound.coin();
    if (Game.coins >= 100) { Game.coins -= 100; Game.lives++; Game.addText('¡VIDA EXTRA!', '#ffd166'); }
  }

  grow() {
    const p = this.player;
    if (p.big) {
      Game.addScore(1000);
      this.text(p.cx, p.top - 12, '+1000', '#ffd166');
    } else {
      p.setPower(1);
      Game.playerPower = 1;
      this.text(p.cx, p.top - 14, '¡GRANDE!', '#7dffb0');
      Game.addScore(1000);
    }
    Sound.power();
    this.puff(p.cx, p.cy, '#ff6b6b', 14);
    Game.shake(5);
  }

  /* Recoger un objeto de poder: otorga la habilidad y, si hace falta, crece */
  applyAbility(type) {
    const p = this.player;
    p.setAbility(type);
    if (!p.big) { p.setPower(1); Game.playerPower = 1; }
    const info = ABILITY_INFO[type] || { name: 'PODER', color: '#ffd166' };
    this.text(p.cx, p.top - 16, '¡' + info.name + '!', info.color);
    this.puff(p.cx, p.cy, info.color, 18);
    Sound.power();
    Game.addScore(800);
    Game.shake(5);
  }

  /* Elimina de golpe a un enemigo (lo usan los poderes y las explosiones) */
  killEnemy(e, color) {
    if (e.squash > 0) return;
    e.stompCount = 1;
    e.squash = 0.35;
    e.vx = 0;
    this.enemiesDefeated++;
    Game.addScore(e.scoreValue);
    this.puff(e.cx, e.cy, color || '#ffd166', 9);
    Sound.stomp();
  }

  /* ------------------ interacciones ------------------ */
  handleCollisions() {
    const p = this.player;
    if (p.dying) return;

    for (const e of this.entities) {
      if (e === p || e.remove || e.active === false) continue;
      if (!aabb(p, e)) continue;

      switch (e.kind) {
        case 'coin':
          e.remove = true;
          this.collectCoin();
          this.puff(e.cx, e.cy, '#ffd166', 5);
          break;

        case 'mushroom':
          e.remove = true;
          this.grow();
          break;

        case 'heart':
          e.remove = true;
          Game.lives++;
          Game.addScore(500);
          this.text(e.cx, e.cy, '¡1 VIDA!', '#ff9ecb');
          this.puff(e.cx, e.cy, '#ff7fb0', 14);
          Sound.seq([659, 880, 1047], 'triangle', 0.06);
          break;

        case 'item':
          e.remove = true;
          this.applyAbility(e.type);
          break;

        case 'fireball': {
          const stomp = stompTest(p, e, 10);
          if (stomp) {
            e.remove = true;
            p.bounce(-440);
            Game.addScore(150);
            this.puff(e.cx, e.cy, '#ffb457', 10);
            Sound.stomp();
          } else if (!(p.vy < -60 && p.bottom + p.vy * DT * 2 < e.top + e.h * 0.5)) {
            p.hurt(this);
          }
          break;
        }

        case 'goomba':
        case 'runner':
        case 'thrower':
        case 'onda':
        case 'bomber':
        case 'volador':
        case 'saltarin':
        case 'clon': {
          if (e.squash > 0 || e.stunned > 0) break;   // recién pisado: no hace daño
          if (e.spawnPop > 0) break;                  // el clon aún se está materializando
          const stomp = stompTest(p, e, 16);
          if (stomp) {
            const died = e.stomped(this);
            p.bounce(-470);
            if (died) {
              this.enemiesDefeated++;
              Game.addScore(e.scoreValue);
              this.puff(e.cx, e.cy, '#c98b52', 10);
            }
          } else if (p.vy < -60 && p.bottom + p.vy * DT * 2 < e.top + e.h * 0.5) {
            /* viene subiendo con fuerza y va a librar la cabeza: lo está saltando */
          } else {
            p.hurt(this);
          }
          break;
        }

        case 'boss': {
          if (e.defeated) break;
          /* Zona de cabeza generosa: si los pies del jugador llegan a la parte
             alta del jefe, cuenta como pisotón; si toca el cuerpo, hace daño. */
          const headZone = e.top + 44;
          if (p.bottom <= headZone) {
            if (e.stompable()) {
              e.takeHit(this);
              p.bounce(-560);
              Game.addScore(1000);
            } else {
              p.bounce(-360);                  // rebote inofensivo (jefe grande o invulnerable)
            }
          } else if (e.invuln <= 0) {
            p.hurt(this);
          }
          break;
        }
      }
    }
  }

  checkCheckpoints() {
    const p = this.player;
    for (const cp of this.cpDefs) {
      cp.pulse = (cp.pulse || 0) + 0.016;
      if (cp.active) continue;
      if (Math.abs(p.cx - (cp.tx + 0.5) * TILE) < 28) {
        cp.active = true;
        Game.respawn = { tx: cp.tx, ty: cp.ty };
        Game.addScore(500);
        this.text(p.cx, p.top - 16, '¡PUNTO DE CONTROL!', '#8fd0ff');
        this.puff(p.cx, p.cy, '#8fd0ff', 16);
        Sound.seq([784, 1047], 'triangle', 0.05);
      }
    }
  }

  checkFlag() {
    if (this.flagTx < 0 || this.finished) return;
    const poleX = this.flagTx * TILE;
    const p = this.player;
    if (p.x + p.w > poleX && p.x < poleX + TILE * 2) {
      this.finished = true;
      Game.onLevelComplete();
    }
  }
}
