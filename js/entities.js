'use strict';
/* ============================================================================
   SALTO ESTELAR — Parte 2/4: entidades
   Entidad base, jugador, los 3 enemigos, el jefe, objetos y partículas.
   ========================================================================== */

/* ---------------------------------------------------------------------------
   ENTIDAD BASE
--------------------------------------------------------------------------- */
class Entity {
  constructor(x, y, w, h) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.vx = 0; this.vy = 0;
    this.dir = 1;
    this.onGround = false;
    this.hitWall = 0;
    this.remove = false;
    this.anim = 0;
  }
  get cx()     { return this.x + this.w / 2; }
  get cy()     { return this.y + this.h / 2; }
  get top()    { return this.y; }
  get bottom() { return this.y + this.h; }
  update(dt, world) {}
}

/* ---------------------------------------------------------------------------
   JUGADOR
--------------------------------------------------------------------------- */
class Player extends Entity {
  constructor(x, y) {
    super(x, y, 22, 28);
    this.kind = 'player';
    this.power = 0;          // 0 = pequeño, 1 = grande (escudo de 1 golpe)
    this.ability = null;     // 'rayo' | 'volar' | 'salto' | 'fuego'
    this.paralyzed = 0;      // paralizado por una onda expansiva
    this.powerCd = 0;        // recarga del poder activo
    this.flapCd = 0;         // recarga de aleteo (vuelo)
    this.doubleJumpUsed = 0; // doble salto ya gastado en el aire
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumping = false;
    this.invuln = 0;
    this.walkAnim = 0;
    this.prevBottom = y + this.h;
    this.prevVy = 0;
    this.airJump = false;      // salto extra concedido tras pisar a un enemigo
    this.stompGrace = 0;       // invulnerabilidad breve tras un pisotón
    this.dying = false;
    this.deadTimer = 0;
    this.starTime = 0;
  }

  get big() { return this.power > 0; }

  setPower(p) {
    if (this.power === p) return;
    const oldH = this.h;
    this.power = p;
    this.w = p > 0 ? 26 : 22;
    this.h = p > 0 ? 44 : 28;
    this.y += oldH - this.h;   // los pies se quedan donde estaban
  }

  setAbility(a) {
    this.ability = a;
    Game.playerAbility = a;
  }

  /* Una onda expansiva enemiga deja al jugador paralizado un instante */
  paralyze(t, world) {
    if (this.dying || this.invuln > 0 || this.stompGrace > 0) return;
    this.paralyzed = Math.max(this.paralyzed, t);
    this.vx *= 0.25;
    Sound.zap();
    world.text(this.cx, this.top - 16, '¡PARALIZADO!', '#c8b6ff');
    world.puff(this.cx, this.cy, '#c8b6ff', 14);
    Game.shake(6);
  }

  update(dt, world) {
    this.anim += dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.starTime > 0) this.starTime -= dt;
    if (this.paralyzed > 0) this.paralyzed -= dt;
    if (this.powerCd > 0) this.powerCd -= dt;
    if (this.flapCd > 0) this.flapCd -= dt;

    if (this.dying) {
      this.deadTimer += dt;
      if (this.deadTimer > 0.4) { this.vy += PHYS.gravity * 0.75 * dt; this.y += this.vy * dt; }
      return;
    }

    this.prevBottom = this.y + this.h;

    const frozen = this.paralyzed > 0;
    const dir = frozen ? 0 : ((Input.right ? 1 : 0) - (Input.left ? 1 : 0));
    const maxSpd = Input.run ? PHYS.maxRun : PHYS.maxWalk;
    const accel = this.onGround ? (Input.run ? PHYS.runAccel : PHYS.walkAccel) : PHYS.airAccel;

    if (dir !== 0) {
      this.vx += dir * accel * dt;
      if (Math.abs(this.vx) > maxSpd) this.vx = sgn(this.vx) * maxSpd;
      this.dir = dir;
      if (this.onGround) this.walkAnim += dt * (2.4 + Math.abs(this.vx) / 70);
    } else {
      const fr = (this.onGround ? PHYS.friction : PHYS.airFriction) * dt;
      if (Math.abs(this.vx) <= fr) this.vx = 0; else this.vx -= sgn(this.vx) * fr;
      if (this.onGround) this.walkAnim = 0;
    }

    /* salto con coyote-time y buffer (salto extra tras pisar y doble salto) */
    if (this.stompGrace > 0) this.stompGrace -= dt;
    if (this.onGround) { this.coyote = PHYS.coyote; this.airJump = false; this.doubleJumpUsed = 0; }
    else this.coyote -= dt;
    if (!frozen && Input.jumpPressed) this.jumpBuffer = PHYS.jumpBuffer; else this.jumpBuffer -= dt;

    const canDouble = this.ability === 'salto' && this.doubleJumpUsed < 1;
    if (!frozen && this.jumpBuffer > 0 && (this.coyote > 0 || this.airJump || canDouble) && !this.jumping) {
      const fromAir = this.coyote <= 0;
      this.vy = -(PHYS.jump + Math.abs(this.vx) * PHYS.jumpBonus);
      this.jumping = true;
      this.jumpBuffer = 0;
      this.coyote = 0;
      if (this.airJump) {
        this.airJump = false;
      } else if (fromAir && canDouble) {
        this.doubleJumpUsed++;
        world.text(this.cx, this.top - 12, '¡DOBLE SALTO!', '#7dffb0');
      }
      Sound.jump();
      world.puff(this.cx, this.bottom, 'rgba(255,255,255,.65)', 4);
    }
    if (!Input.jump && this.jumping && this.vy < -PHYS.jumpCut) { this.vy = -PHYS.jumpCut; this.jumping = false; }
    if (this.vy >= 0) this.jumping = false;

    /* ---------- PODER: vuelo tipo Flappy Bird ---------- */
    if (!frozen && this.ability === 'volar' && !this.onGround && Input.jump && this.flapCd <= 0) {
      this.vy = -405;
      this.jumping = false;
      this.flapCd = 0.24;
      Sound.flap();
      world.puff(this.cx, this.bottom + 6, 'rgba(200,230,255,.6)', 3);
    }

    /* ---------- PODER: bola de fuego / onda de rayo ---------- */
    if (!frozen && Input.powerPressed && this.ability && this.powerCd <= 0) {
      if (this.ability === 'fuego') {
        world.spawn(new PlayerFireball(this.cx + this.dir * 16, this.cy - 2, this.dir));
        this.powerCd = 0.38;
        Sound.fire();
      } else if (this.ability === 'rayo') {
        world.spawn(new RayoWave(this.cx, this.cy));
        this.powerCd = 1.5;
        Sound.zap();
        Game.shake(8);
      }
      Input.powerPressed = false;
    }

    this.vy += PHYS.gravity * dt;
    if (this.vy > PHYS.maxFall) this.vy = PHYS.maxFall;

    this.onCeilingHit = (tx, ty) => world.hitBlockFromBelow(this, tx, ty);
    this.prevVy = this.vy;          // velocidad de caída ANTES de resolver el suelo
    moveAndCollide(this, dt, world);

    /* monedas / pinchos */
    if (this.y > VIEW_H + 60) { this.die(world); return; }
  }

  bounce(force) {
    this.vy = force;
    this.jumping = false;
    this.airJump = true;        // se recupera el salto al pisar a un enemigo
    this.doubleJumpUsed = 0;
    this.stompGrace = 0.26;     // gracia: no puede recibir daño justo después del pisotón
  }

  hurt(world) {
    if (this.invuln > 0 || this.dying || this.stompGrace > 0) return;
    if (this.power > 0) {
      const had = this.ability;
      this.setPower(0);
      if (had) {
        this.ability = null;
        Game.playerAbility = null;
        world.text(this.cx, this.top - 30, '¡PODER PERDIDO!', '#ff9ecb');
      }
      this.invuln = 1.8;
      Sound.shrink();
      world.text(this.cx, this.top - 12, '¡ESCUDO USADO!', '#7dffb0');
      world.puff(this.cx, this.cy, '#7dffb0', 12);
      Game.shake(7);
    } else {
      this.die(world);
    }
  }

  die(world) {
    if (this.dying) return;
    this.dying = true;
    this.deadTimer = 0;
    this.vy = -520;
    this.vx = 0;
    this.setPower(0);
    this.ability = null;
    Game.playerAbility = null;
    this.y -= 6;
    Sound.die();
    Game.onPlayerDied();
  }
}

/* ---------------------------------------------------------------------------
   ENEMIGOS
--------------------------------------------------------------------------- */
class Enemy extends Entity {
  constructor(x, y, w, h, kind) {
    super(x, y, w, h);
    this.kind = kind;
    this.speed = 60;
    this.lives = 1;
    this.stompCount = 1;
    this.squash = 0;
    this.stunned = 0;
    this.flash = 0;
    this.scoreValue = 100;
    this.homeX = x;          // punto de aparición
    this.patrol = 120;       // no se aleja más de esto (mantiene el nivel justo)
  }

  /* devuelve false cuando el enemigo ya no debe pensar más */
  baseUpdate(dt, world) {
    this.anim += dt;
    if (this.flash > 0) this.flash -= dt;

    if (this.squash > 0) {
      this.squash -= dt;
      if (this.squash <= 0) this.remove = true;
      return false;
    }

    if (this.stunned > 0) { this.stunned -= dt; this.vx = 0; }
    else this.vx = this.dir * this.speed;

    this.vy += PHYS.gravity * dt * 0.95;
    if (this.vy > PHYS.maxFall) this.vy = PHYS.maxFall;

    if (this.onGround && this.stunned <= 0) {
      const aheadX = this.dir > 0 ? this.x + this.w + 10 : this.x - 10;
      if (!solidAtPx(world, aheadX, this.bottom + 6)) this.dir *= -1;
    }

    moveAndCollide(this, dt, world);
    if (this.hitWall) this.dir *= -1;
    /* patrulla acotada: el enemigo no se aleja mucho de donde apareció */
    if (this.x > this.homeX + this.patrol) { this.x = this.homeX + this.patrol; this.dir = -1; }
    else if (this.x < this.homeX - this.patrol) { this.x = this.homeX - this.patrol; this.dir = 1; }
    if (this.y > VIEW_H + 240) this.remove = true;
    return true;
  }

  /* Pisar la cabeza. Devuelve true si el enemigo muere. */
  stomped(world) {
    this.stompCount--;
    if (this.stompCount > 0) {
      this.flash = 0.45;
      this.stunned = 0.4;
      this.speed *= 1.18;
      world.text(this.cx, this.top - 8, '¡OTRA VIDA!', '#ffd166');
      Sound.stomp();
      return false;
    }
    this.squash = 0.35;
    this.vx = 0;
    return true;
  }

  /* ¿Se le puede pisar? */
  stompable() { return true; }
}

/* --- Enemigo 1: básico (se elimina de un pisotón) --- */
class Goomba extends Enemy {
  constructor(x, y) {
    super(x, y, 28, 28, 'goomba');
    this.speed = 62;
    this.lives = 1;
    this.stompCount = 1;
    this.scoreValue = 100;
  }
  update(dt, world) { this.baseUpdate(dt, world); }
}

/* --- Enemigo 2: dos vidas y más rápido --- */
class Runner extends Enemy {
  constructor(x, y) {
    super(x, y, 30, 32, 'runner');
    this.speed = 128;
    this.lives = 2;
    this.stompCount = 2;
    this.scoreValue = 250;
    this.patrol = 150;
  }
  update(dt, world) { this.baseUpdate(dt, world); }
}

/* --- Enemigo 3: lanza bolas de fuego (muere de un pisotón) --- */
class Thrower extends Enemy {
  constructor(x, y) {
    super(x, y, 30, 34, 'thrower');
    this.speed = 46;
    this.lives = 1;
    this.stompCount = 1;
    this.scoreValue = 300;
    this.patrol = 70;
    this.shootT = 1.2 + Math.random() * 1.6;
  }
  update(dt, world) {
    if (!this.baseUpdate(dt, world)) return;
    if (this.squash > 0 || this.stunned > 0) return;

    this.shootT -= dt;
    const p = world.player;
    const dx = p.cx - this.cx;
    const dy = p.cy - this.cy;
    if (this.shootT <= 0 && Math.abs(dx) < 600 && Math.abs(dy) < 140) {
      this.shootT = 3.0 + Math.random() * 1.6;
      const d = dx === 0 ? this.dir : sgn(dx);
      this.dir = d;
      world.spawn(new Fireball(this.cx + d * 16, this.cy - 8, d));
      Sound.fire();
      this.flash = 0.18;
    }
  }
}

/* --- Proyectil del lanzallamas --- */
class Fireball extends Entity {
  constructor(x, y, dir) {
    super(x - 9, y - 9, 18, 18);
    this.kind = 'fireball';
    this.vx = dir * 210;
    this.vy = -110;
    this.life = 3.0;
    this.spin = 0;
  }
  update(dt, world) {
    this.anim += dt;
    this.spin += dt * 14;
    this.life -= dt;
    if (this.life <= 0) { this.remove = true; return; }

    this.vy += 700 * dt;
    if (this.vy > 520) this.vy = 520;
    moveAndCollide(this, dt, world);

    if (this.hitWall) { this.remove = true; world.puff(this.cx, this.cy, '#ff9b3c', 8); return; }
    if (this.y > VIEW_H + 120) { this.remove = true; return; }
    if (Math.random() < 0.35) world.particles.push(new Particle(this.cx, this.cy, '#ffb457', 0.3, 3));
  }
}

/* ---------------------------------------------------------------------------
   ENEMIGOS NUEVOS (variedad)
   4) Onda     — lanza cada 5 s una onda expansiva que paraliza al jugador.
   5) Bomber   — al detectar al jugador entra en "modo explosión" (3 s).
   6) Volador  — vuela y ataca en picado al jugador.
   7) Saltarín — da saltos rápidos hacia arriba.
   8) Clon     — se clona a sí mismo cada 6 segundos.
---------------------------------------------------------------------------- */

/* --- Enemigo 4: emisor de ondas expansivas que paralizan --- */
class Onda extends Enemy {
  constructor(x, y) {
    super(x, y, 30, 30, 'onda');
    this.speed = 26;
    this.lives = 1;
    this.stompCount = 1;
    this.scoreValue = 300;
    this.patrol = 40;
    this.waveT = 4.0;        // primera onda a los 4 s, luego cada 5 s
    this.charge = 0;
  }
  update(dt, world) {
    if (!this.baseUpdate(dt, world)) return;
    if (this.squash > 0 || this.stunned > 0) return;
    this.waveT -= dt;
    this.charge = clamp(1 - this.waveT, 0, 1);
    if (this.waveT <= 0) {
      this.waveT = 5.0;                                   // cada 5 segundos
      world.spawn(new Shockwave(this.cx, this.cy));
      Sound.zap();
      world.puff(this.cx, this.cy, '#c8b6ff', 12);
      Game.shake(4);
    }
  }
}

/* --- Onda expansiva mediana: paraliza al jugador --- */
class Shockwave extends Entity {
  constructor(x, y) {
    super(x - 8, y - 8, 16, 16);
    this.kind = 'shockw';
    this.ox = x; this.oy = y;
    this.radius = 10;
    this.maxRadius = 150;
    this.hitPlayer = false;
  }
  update(dt, world) {
    this.anim += dt;
    this.radius += 300 * dt;
    if (this.radius >= this.maxRadius) { this.remove = true; return; }
    const p = world.player;
    if (this.hitPlayer || p.dying) return;
    const d = Math.hypot(p.cx - this.ox, p.cy - this.oy);
    /* solo paraliza si el jugador está en el suelo: saltar la onda la esquiva */
    if (p.onGround && d <= this.radius + p.w * 0.5 && Math.abs(p.cy - this.oy) < 120) {
      this.hitPlayer = true;
      p.paralyze(1.2, world);
    }
  }
}

/* --- Enemigo 5: kamikaze que se acelera y explota tras 3 s --- */
class Bomber extends Enemy {
  constructor(x, y) {
    super(x, y, 30, 30, 'bomber');
    this.baseSpeed = 34;
    this.speed = 34;
    this.lives = 1;
    this.stompCount = 1;
    this.scoreValue = 400;
    this.patrol = 60;
    this.armed = false;
    this.fuse = 3.0;
  }
  explode(world) {
    this.remove = true;
    world.spawn(new Explosion(this.cx, this.cy));
    Sound.boom();
    Game.shake(16);
  }
  update(dt, world) {
    this.anim += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.squash > 0) { this.squash -= dt; if (this.squash <= 0) this.remove = true; return; }

    const p = world.player;
    const dx = p.cx - this.cx, dy = p.cy - this.cy;

    if (this.stunned > 0) {
      this.stunned -= dt;
      this.vx = 0;
    } else {
      /* detección del jugador: activa el modo explosión */
      if (!this.armed && !p.dying && Math.abs(dx) < 260 && Math.abs(dy) < 140) {
        this.armed = true;
        this.fuse = 3.0;
        world.text(this.cx, this.top - 14, '¡MODO EXPLOSIÓN!', '#ff6b6b');
        Sound.charge();
        Game.shake(7);
      }
      if (this.armed) {
        this.fuse -= dt;
        this.speed = this.baseSpeed * 4.6;             // se acelera muchísimo
        this.dir = dx === 0 ? this.dir : sgn(dx);
        this.vx = this.dir * this.speed;
        if (this.fuse <= 0) { this.explode(world); return; }
      } else {
        this.speed = this.baseSpeed;
        this.vx = this.dir * this.speed;
      }
    }

    this.vy += PHYS.gravity * dt * 0.95;
    if (this.vy > PHYS.maxFall) this.vy = PHYS.maxFall;
    if (this.onGround && this.stunned <= 0) {
      const aheadX = this.dir > 0 ? this.x + this.w + 10 : this.x - 10;
      if (!solidAtPx(world, aheadX, this.bottom + 6)) this.dir *= -1;
    }
    moveAndCollide(this, dt, world);
    if (this.hitWall) this.dir *= -1;
    if (!this.armed) {
      if (this.x > this.homeX + this.patrol) { this.x = this.homeX + this.patrol; this.dir = -1; }
      else if (this.x < this.homeX - this.patrol) { this.x = this.homeX - this.patrol; this.dir = 1; }
    }
    if (this.y > VIEW_H + 240) this.remove = true;
  }
}

/* --- Explosión del kamikaze --- */
class Explosion extends Entity {
  constructor(x, y) {
    super(x - 8, y - 8, 16, 16);
    this.kind = 'boom';
    this.ox = x; this.oy = y;
    this.radius = 14;
    this.maxRadius = 118;
    this.hitPlayer = false;
  }
  update(dt, world) {
    this.anim += dt;
    this.radius += 220 * dt;
    if (this.radius >= this.maxRadius) { this.remove = true; return; }

    const p = world.player;
    if (!this.hitPlayer && !p.dying) {
      const d = Math.hypot(p.cx - this.ox, p.cy - this.oy);
      if (d <= this.radius + p.w * 0.5) { this.hitPlayer = true; p.hurt(world); }
    }
    /* también revienta a los enemigos que pilla cerca */
    for (const e of world.entities) {
      if (e.remove || e === this) continue;
      if (!ENEMY_KINDS.has(e.kind) || e.squash > 0) continue;
      const d = Math.hypot(e.cx - this.ox, e.cy - this.oy);
      if (d <= this.radius + 14) world.killEnemy(e, '#ff9b3c');
    }
  }
}

/* --- Enemigo 6: vuela y ataca al jugador en picado --- */
class Volador extends Enemy {
  constructor(x, y) {
    super(x, y, 30, 24, 'volador');
    this.speed = 46;
    this.lives = 1;
    this.stompCount = 1;
    this.scoreValue = 350;
    this.patrol = 99999;
    this.baseY = y;
    this.diving = false;
    this.diveTimer = 0;
    this.diveCd = 1.0;
    this.flyPhase = Math.random() * 6.283;
  }
  update(dt, world) {
    this.anim += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.squash > 0) { this.squash -= dt; if (this.squash <= 0) this.remove = true; return; }
    if (this.stunned > 0) this.stunned -= dt;

    const p = world.player;
    const dx = p.cx - this.cx, dy = p.cy - this.cy;
    const adx = Math.abs(dx);

    if (this.stunned > 0 || p.dying) {
      this.vx = 0;
      this.vy = 40;
    } else if (this.diving) {
      /* ataque en picado: baja en barrido y luego vuelve a subir */
      this.dir = dx === 0 ? this.dir : sgn(dx);
      this.vx = this.dir * (this.speed * 1.7);
      this.vy = 250;
      this.diveTimer -= dt;
      if (this.diveTimer <= 0) { this.diving = false; this.diveCd = 1.8; }
    } else {
      this.diveCd -= dt;
      const targetY = this.baseY + Math.sin(this.anim * 2.4 + this.flyPhase) * 16;
      this.vy = clamp((targetY - this.y) * 3.2, -160, 160);
      this.dir = dx < 0 ? -1 : 1;
      if (this.x > this.homeX + 340) this.dir = -1;
      else if (this.x < this.homeX - 340) this.dir = 1;
      this.vx = this.dir * (this.speed * 0.7);
      /* inicia el picado solo si está a su altura y ha pasado el enfriamiento */
      if (this.diveCd <= 0 && adx < 200 && Math.abs(dy) < 260) {
        this.diving = true;
        this.diveTimer = 0.85;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.y = clamp(this.y, TILE * 1.1, VIEW_H - 40);
    if (this.y > VIEW_H + 200) this.remove = true;
  }
}

/* --- Enemigo 7: da saltos rápidos hacia arriba --- */
class Saltarin extends Enemy {
  constructor(x, y) {
    super(x, y, 28, 30, 'saltarin');
    this.speed = 26;
    this.lives = 1;
    this.stompCount = 1;
    this.scoreValue = 350;
    this.patrol = 70;
    this.jumpT = 0.6;
    this.jumpPow = 700;
  }
  update(dt, world) {
    this.anim += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.squash > 0) { this.squash -= dt; if (this.squash <= 0) this.remove = true; return; }

    this.vx = this.stunned > 0 ? 0 : this.dir * this.speed;
    this.vy += PHYS.gravity * dt * 0.95;
    if (this.vy > PHYS.maxFall) this.vy = PHYS.maxFall;

    if (this.onGround && this.stunned <= 0) {
      this.jumpT -= dt;
      if (this.jumpT <= 0) {
        this.jumpT = 0.85;
        this.vy = -this.jumpPow;                 // salto rápido hacia arriba
        Sound.jump();
        world.puff(this.cx, this.bottom, 'rgba(180,255,210,.6)', 5);
      }
      const aheadX = this.dir > 0 ? this.x + this.w + 10 : this.x - 10;
      if (!solidAtPx(world, aheadX, this.bottom + 6)) this.dir *= -1;
    }
    moveAndCollide(this, dt, world);
    if (this.hitWall) this.dir *= -1;
    if (this.x > this.homeX + this.patrol) { this.x = this.homeX + this.patrol; this.dir = -1; }
    else if (this.x < this.homeX - this.patrol) { this.x = this.homeX - this.patrol; this.dir = 1; }
    if (this.y > VIEW_H + 240) this.remove = true;
  }
}

/* --- Enemigo 8: se clona a sí mismo cada 6 segundos --- */
class Clon extends Enemy {
  constructor(x, y, isClone) {
    super(x, y, 28, 28, 'clon');
    this.speed = 66;
    this.lives = 1;
    this.stompCount = 1;
    this.scoreValue = 250;
    this.patrol = 90;
    this.isClone = !!isClone;
    this.cloneT = 6.0;
    this.spawnPop = isClone ? 0.3 : 0;
  }
  update(dt, world) {
    if (this.spawnPop > 0) { this.spawnPop -= dt; this.anim += dt; return; }
    if (!this.baseUpdate(dt, world)) return;
    if (this.squash > 0 || this.isClone) return;

    this.cloneT -= dt;
    if (this.cloneT <= 0) {
      this.cloneT = 6.0;                              // cada 6 segundos
      const n = world.entities.filter(e => e.kind === 'clon').length;
      const p = world.player;
      if (n < 6 && Math.abs(p.cx - this.cx) < 760) {
        const off = Math.random() < 0.5 ? -1 : 1;
        const c = new Clon(this.x + off * 34, this.y - 4, true);
        c.dir = -this.dir;
        world.spawn(c);
        world.text(this.cx, this.top - 12, '¡CLON!', '#8fd0ff');
        world.puff(this.cx, this.cy, '#8fd0ff', 12);
        Sound.clone();
      }
    }
  }
}

/* ---------------------------------------------------------------------------
   PROYECTILES Y OBJETOS DEL JUGADOR
---------------------------------------------------------------------------- */

/* Bola de fuego del jugador (rebota, como en Mario) */
class PlayerFireball extends Entity {
  constructor(x, y, dir) {
    super(x - 8, y - 8, 16, 16);
    this.kind = 'pfire';
    this.dir = dir;
    this.vx = dir * 330;
    this.vy = 60;
    this.life = 2.4;
    this.spin = 0;
  }
  pop(world) {
    this.remove = true;
    world.puff(this.cx, this.cy, '#ffb457', 8);
  }
  update(dt, world) {
    this.anim += dt;
    this.spin += dt * 16;
    this.life -= dt;
    if (this.life <= 0) { this.pop(world); return; }

    this.vy += 1500 * dt;
    if (this.vy > 520) this.vy = 520;
    moveAndCollide(this, dt, world);

    if (this.onGround) this.vy = -300;               // rebote
    if (this.hitWall) { this.pop(world); return; }

    for (const e of world.entities) {
      if (e === this || e.remove || e.squash > 0) continue;
      if (e.kind === 'boss') {
        if (!e.defeated && e.stompable() && aabb(this, e)) {
          e.takeHit(world); Game.addScore(1000); this.pop(world); return;
        }
        continue;
      }
      if (!ENEMY_KINDS.has(e.kind)) continue;
      if (aabb(this, e)) { world.killEnemy(e, '#ff9b3c'); this.pop(world); return; }
    }
    if (Math.random() < 0.4) world.particles.push(new Particle(this.cx, this.cy, '#ffb457', 0.25, 3));
  }
}

/* Onda expansiva del poder Rayo (negra y amarilla) */
class RayoWave extends Entity {
  constructor(x, y) {
    super(x - 8, y - 8, 16, 16);
    this.kind = 'rayowave';
    this.ox = x; this.oy = y;
    this.radius = 16;
    this.maxRadius = 240;               // "buen rango"
    this.hits = new Set();
  }
  update(dt, world) {
    this.anim += dt;
    this.radius += 640 * dt;
    if (this.radius >= this.maxRadius) { this.remove = true; return; }
    for (const e of world.entities) {
      if (e.remove || this.hits.has(e)) continue;
      if (e.kind === 'boss') {
        const d = Math.hypot(e.cx - this.ox, e.cy - this.oy);
        if (d <= this.radius + e.w * 0.5 && e.stompable()) {
          e.takeHit(world); Game.addScore(1000); this.hits.add(e);
        }
        continue;
      }
      if (!ENEMY_KINDS.has(e.kind) || e.squash > 0) continue;
      const d = Math.hypot(e.cx - this.ox, e.cy - this.oy);
      if (d <= this.radius + e.w * 0.5) { world.killEnemy(e, '#ffd400'); this.hits.add(e); }
    }
  }
}

/* Objeto de poder que sale de los bloques ? */
class Item extends Entity {
  constructor(x, y, type) {
    super(x, y, 26, 26);
    this.kind = 'item';
    this.type = type;
    this.emerge = 0.42;
    this.dir = 1;
  }
  update(dt, world) {
    this.anim += dt;
    if (this.emerge > 0) { this.emerge -= dt; this.y -= TILE / 0.42 * dt; return; }
    this.vy += PHYS.gravity * dt;
    if (this.vy > PHYS.maxFall) this.vy = PHYS.maxFall;
    this.vx = 58 * this.dir;
    moveAndCollide(this, dt, world);
    if (this.hitWall) this.dir *= -1;
    if (this.y > VIEW_H + 240) this.remove = true;
  }
}

/* ---------------------------------------------------------------------------
   JEFE FINAL — Rey Sombra (nivel 10)
   Acciones: 1) embestir  2) hacerse grande 3 s  3) recargar 30 s
   IA: se acerca al jugador y se aleja por intervalos.
--------------------------------------------------------------------------- */
class Boss extends Entity {
  constructor(x, y) {
    super(x, y, 84, 100);
    this.kind = 'boss';
    this.baseW = 84; this.baseH = 100;
    this.maxHp = 3;
    this.hp = 3;
    this.dir = -1;
    this.speed = 80;

    this.state = 'walk';        // walk | windup | charge | stun
    this.stateT = 0;
    this.chargeDir = -1;
    this.chargeCd = 4.0;

    this.big = false;           // transformación
    this.bigTimer = 0;
    this.bigCooldown = 18;      // primera transformación a los 18 s

    this.retreating = false;
    this.retreatT = 2.5;

    this.invuln = 0;
    this.flash = 0;
    this.defeated = false;
    this.defeatT = 0;
    this.shakeT = 0;
  }

  setSize(big) {
    const oldH = this.h;
    const oldW = this.w;
    this.w = big ? 118 : this.baseW;
    this.h = big ? 158 : this.baseH;
    this.x -= (this.w - oldW) / 2;
    this.y += oldH - this.h;
  }

  stompable() { return !this.big && !this.defeated && this.invuln <= 0; }

  takeHit(world) {
    this.hp--;
    this.invuln = 1.6;
    this.flash = 0.7;
    this.state = 'stun';
    this.stateT = 1.2;
    this.vx = 0;
    Sound.hurt();
    Game.shake(14);
    world.puff(this.cx, this.cy, '#ff6b6b', 16);
    if (this.hp <= 0) {
      this.defeated = true;
      this.defeatT = 0;
      this.big = false;
      this.setSize(false);
      world.text(this.cx, this.top - 20, '¡DERROTADO!', '#ffd166');
      Sound.win();
    } else {
      world.text(this.cx, this.top - 16, 'HP ' + this.hp + '/' + this.maxHp, '#ff9b9b');
    }
  }

  update(dt, world) {
    this.anim += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.invuln > 0) this.invuln -= dt;

    if (this.defeated) {
      this.defeatT += dt;
      this.vx = 0;
      if (this.defeatT < 2.2 && Math.random() < 0.45)
        world.puff(this.cx + (Math.random() - 0.5) * 90, this.cy + (Math.random() - 0.5) * 90, '#ffd166', 6);
      if (this.defeatT > 2.6) this.remove = true;
      return;
    }

    const p = world.player;
    const dx = p.cx - this.cx;
    const adx = Math.abs(dx);
    const dirToPlayer = dx === 0 ? this.dir : sgn(dx);

    /* ---------- ciclo GRANDE (3 s) → RECARGA (30 s) → GRANDE ... ---------- */
    if (this.big) {
      this.bigTimer -= dt;
      if (this.bigTimer <= 0) {
        this.big = false;
        this.setSize(false);
        this.bigCooldown = 30;                       // 30 s de recarga
        world.text(this.cx, this.top - 14, 'RECARGANDO...', '#8fd0ff');
        Game.shake(6);
      }
    } else {
      this.bigCooldown -= dt;
      if (this.bigCooldown <= 0 && this.state !== 'stun' && this.state !== 'charge') {
        this.big = true;
        this.bigTimer = 3;                           // grande durante 3 s
        this.bigCooldown = 9999;
        this.setSize(true);
        Sound.boss();
        Game.shake(12);
        world.text(this.cx, this.top - 14, '¡SE HACE GIGANTE!', '#ff6b6b');
      }
    }

    const moveSpeed = this.big ? this.speed * 1.7 : this.speed;

    /* ---------- máquina de estados ---------- */
    if (this.state === 'walk') {
      /* IA: acercarse y alejarse por intervalos */
      this.retreatT -= dt;
      if (this.retreatT <= 0) {
        this.retreating = !this.retreating;
        this.retreatT = 1.6 + Math.random() * 2.2;
      }
      let d = dirToPlayer;
      if (this.retreating) d = -d;
      if (adx < 100 && !this.retreating) d = -d;        // no quedarse encima
      if (adx > 640 && this.retreating) d = -d;         // no huir eternamente
      if (d !== 0) this.dir = d;
      this.vx = this.dir * moveSpeed;

      this.chargeCd -= dt;
      if (this.chargeCd <= 0 && adx < 800 && this.onGround) {
        this.state = 'windup';
        this.stateT = this.big ? 0.6 : 0.95;
        this.chargeT = 0;
        this.vx = 0;
        Sound.charge();
      }
    } else if (this.state === 'windup') {
      this.vx = 0;
      this.stateT -= dt;
      this.chargeT = (this.chargeT || 0) + dt;
      if (this.stateT <= 0) {
        this.state = 'charge';
        this.stateT = 1.5;
        this.chargeDir = dirToPlayer;
        this.dir = this.chargeDir;
      }
    } else if (this.state === 'charge') {
      this.stateT -= dt;
      this.vx = this.chargeDir * (this.big ? 540 : 415);
      if (this.stateT <= 0) {
        this.state = 'walk';
        this.chargeCd = this.big ? 1.4 : 4 + Math.random() * 2;
      }
    } else if (this.state === 'stun') {
      this.vx = 0;
      this.stateT -= dt;
      if (this.stateT <= 0) { this.state = 'walk'; this.chargeCd = 3 + Math.random() * 2; }
    }

    this.vy += PHYS.gravity * dt;
    if (this.vy > PHYS.maxFall) this.vy = PHYS.maxFall;
    moveAndCollide(this, dt, world);

    /* choque contra la pared => aturdido */
    if (this.state === 'charge' && this.hitWall) {
      this.state = 'stun';
      this.stateT = 1.4;
      this.vx = 0;
      Sound.stomp();
      Game.shake(14);
      world.puff(this.cx + this.dir * this.w * 0.5, this.cy, '#ffd166', 14);
    } else if (this.state === 'walk' && this.hitWall) {
      this.dir *= -1;
      this.retreating = !this.retreating;
    }

    if (this.y > VIEW_H + 300) this.remove = true;
  }

  get stateLabel() {
    if (this.defeated) return 'DERROTADO';
    if (this.big) return 'GIGANTE ' + this.bigTimer.toFixed(1) + 's';
    if (this.state === 'charge') return 'EMBESTIDA';
    if (this.state === 'windup') return 'PREPARANDO...';
    if (this.state === 'stun') return 'ATURDIDO';
    if (this.bigCooldown < 900) return 'RECARGA ' + Math.ceil(this.bigCooldown) + 's';
    return 'NORMAL';
  }
}

/* ---------------------------------------------------------------------------
   OBJETOS
--------------------------------------------------------------------------- */
class Mushroom extends Entity {
  constructor(x, y) {
    super(x, y, 26, 26);
    this.kind = 'mushroom';
    this.emerge = 0.42;
    this.dir = Math.random() < 0.5 ? 1 : -1;
  }
  update(dt, world) {
    this.anim += dt;
    if (this.emerge > 0) { this.emerge -= dt; this.y -= TILE / 0.42 * dt; return; }
    this.vy += PHYS.gravity * dt;
    if (this.vy > PHYS.maxFall) this.vy = PHYS.maxFall;
    this.vx = 62 * this.dir;
    moveAndCollide(this, dt, world);
    if (this.hitWall) this.dir *= -1;
    if (this.y > VIEW_H + 240) this.remove = true;
  }
}

class Heart extends Entity {
  constructor(x, y) {
    super(x, y, 24, 22);
    this.kind = 'heart';
    this.emerge = 0.42;
    this.dir = Math.random() < 0.5 ? 1 : -1;
  }
  update(dt, world) {
    this.anim += dt;
    if (this.emerge > 0) { this.emerge -= dt; this.y -= TILE / 0.42 * dt; return; }
    this.vy += PHYS.gravity * dt;
    if (this.vy > PHYS.maxFall) this.vy = PHYS.maxFall;
    this.vx = 52 * this.dir;
    moveAndCollide(this, dt, world);
    if (this.hitWall) this.dir *= -1;
    if (this.y > VIEW_H + 240) this.remove = true;
  }
}

class Coin extends Entity {
  constructor(x, y) {
    super(x - 10, y - 10, 20, 20);
    this.kind = 'coin';
    this.anim = Math.random() * 6;
  }
  update(dt) { this.anim += dt; }
}

class CoinPop extends Entity {
  constructor(x, y) {
    super(x - 10, y - 10, 20, 20);
    this.kind = 'coinpop';
    this.vy = -470;
    this.life = 0.55;
  }
  update(dt, world) {
    this.anim += dt * 20;
    this.life -= dt;
    this.vy += 1600 * dt;
    this.y += this.vy * dt;
    if (this.life <= 0) this.remove = true;
  }
}

class Particle {
  constructor(x, y, color, life, size) {
    this.x = x; this.y = y;
    this.vx = (Math.random() - 0.5) * 170;
    this.vy = -Math.random() * 230 - 40;
    this.color = color || '#ffffff';
    this.life = life || 0.5;
    this.max = this.life;
    this.size = size || (3 + Math.random() * 3);
    this.remove = false;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.remove = true; return; }
    this.vy += 1400 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }
}

class FloatText {
  constructor(x, y, text, color) {
    this.x = x; this.y = y; this.text = text;
    this.color = color || '#ffffff';
    this.life = 1.1;
    this.remove = false;
  }
  update(dt) {
    this.life -= dt;
    this.y -= 34 * dt;
    if (this.life <= 0) this.remove = true;
  }
}
