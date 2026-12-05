'use strict';
/* ============================================================================
   SALTO ESTELAR — Parte 5/6: render
   Todo se dibuja con primitivas de Canvas 2D (sin imágenes externas).
   ========================================================================== */

function hash(n) {
  n = (n ^ 61) ^ (n >>> 16);
  n = (n + (n << 3)) | 0;
  n = n ^ (n >>> 4);
  n = Math.imul(n, 0x27d4eb2d);
  n = n ^ (n >>> 15);
  return (n >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* ---------------------------------------------------------------------------
   FONDOS
--------------------------------------------------------------------------- */
function drawStars(ctx, offset, seed) {
  const space = 96;
  const start = Math.floor(offset / space) - 1;
  const count = Math.ceil(VIEW_W / space) + 3;
  for (let i = start; i < start + count; i++) {
    const h1 = hash(i * 7919 + seed * 131);
    const h2 = hash(i * 104729 + seed * 977);
    const x = i * space - offset + h1 * space;
    const y = 20 + h2 * VIEW_H * 0.62;
    const s = 0.6 + h1 * 1.5;
    ctx.globalAlpha = 0.3 + h2 * 0.65;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, s, 0, 6.2832); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawClouds(ctx, offset, seed) {
  const space = 430;
  const start = Math.floor(offset / space) - 1;
  const count = Math.ceil(VIEW_W / space) + 3;
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  for (let i = start; i < start + count; i++) {
    const h1 = hash(i * 7717 + seed * 53);
    const h2 = hash(i * 3313 + seed * 17);
    const x = i * space - offset + h1 * 200;
    const y = 44 + h2 * 170;
    const s = 0.65 + h1 * 0.7;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.arc(-34, 2, 25, 0, 6.2832);
    ctx.arc(0, -13, 34, 0, 6.2832);
    ctx.arc(38, 4, 23, 0, 6.2832);
    ctx.arc(4, 12, 26, 0, 6.2832);
    ctx.fill();
    ctx.restore();
  }
}

function drawDecoShape(ctx, type, x, baseY, s) {
  const r = 130 * s;
  ctx.beginPath();
  switch (type) {
    case 'hills':
      ctx.moveTo(x - r, VIEW_H);
      ctx.lineTo(x - r, baseY);
      ctx.arc(x, baseY, r, Math.PI, 0);
      ctx.lineTo(x + r, VIEW_H);
      break;
    case 'dunes':
      ctx.moveTo(x - r * 1.5, VIEW_H);
      ctx.quadraticCurveTo(x - r * 0.2, baseY - r * 0.85, x + r * 0.6, baseY - r * 0.2);
      ctx.quadraticCurveTo(x + r * 1.2, baseY + r * 0.4, x + r * 1.6, VIEW_H);
      break;
    case 'crystals':
      ctx.moveTo(x - r * 0.75, VIEW_H);
      ctx.lineTo(x - r * 0.30, baseY - r * 0.55);
      ctx.lineTo(x - r * 0.05, baseY - r * 1.05);
      ctx.lineTo(x + r * 0.22, baseY - r * 0.45);
      ctx.lineTo(x + r * 0.55, baseY - r * 0.75);
      ctx.lineTo(x + r * 0.85, VIEW_H);
      break;
    case 'trees':
      ctx.fillRect(x - 8 * s, baseY - 60 * s, 16 * s, VIEW_H - baseY + 80);
      ctx.arc(x, baseY - 130 * s, 66 * s, 0, 6.2832);
      ctx.arc(x - 46 * s, baseY - 92 * s, 44 * s, 0, 6.2832);
      ctx.arc(x + 48 * s, baseY - 96 * s, 46 * s, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      break;
    case 'palms':
      ctx.fillRect(x - 6 * s, baseY - 90 * s, 12 * s, VIEW_H - baseY + 100);
      ctx.ellipse(x - 42 * s, baseY - 116 * s, 46 * s, 14 * s, -0.5, 0, 6.2832);
      ctx.ellipse(x + 42 * s, baseY - 116 * s, 46 * s, 14 * s, 0.5, 0, 6.2832);
      ctx.ellipse(x - 12 * s, baseY - 138 * s, 40 * s, 12 * s, -0.15, 0, 6.2832);
      ctx.ellipse(x + 16 * s, baseY - 140 * s, 40 * s, 12 * s, 0.15, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      break;
    case 'peaks':
      ctx.moveTo(x - r * 1.1, VIEW_H);
      ctx.lineTo(x, baseY - r * 1.25);
      ctx.lineTo(x + r * 1.1, VIEW_H);
      break;
    case 'clouds':
      ctx.arc(x, baseY + 6, r * 0.85, 0, 6.2832);
      ctx.arc(x - r * 0.7, baseY + 34, r * 0.6, 0, 6.2832);
      ctx.arc(x + r * 0.75, baseY + 30, r * 0.55, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      break;
    case 'pillars':
      ctx.rect(x - 34 * s, baseY - 220 * s, 68 * s, VIEW_H - baseY + 240);
      ctx.fill();
      ctx.beginPath();
      ctx.rect(x - 48 * s, baseY - 236 * s, 96 * s, 22 * s);
      ctx.fill();
      ctx.beginPath();
      break;
    default:
      ctx.moveTo(x - r, VIEW_H);
      ctx.arc(x, baseY, r, Math.PI, 0);
      ctx.lineTo(x + r, VIEW_H);
      break;
  }
  ctx.fill();
}

function drawParallax(ctx, offset, color, scale, deco, seed) {
  if (!color) return;
  const space = 300;
  const start = Math.floor(offset / space) - 1;
  const count = Math.ceil(VIEW_W / space) + 3;
  ctx.fillStyle = color;
  for (let i = start; i < start + count; i++) {
    const s = scale * (0.7 + hash(i * 617 + seed * 89) * 0.7);
    drawDecoShape(ctx, deco, i * space - offset, VIEW_H - 66, s);
  }
}

function drawBackground(ctx, th, camX, seed) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, th.sky[0]);
  g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (th.stars)  drawStars(ctx, camX * 0.06, seed);
  if (th.clouds) drawClouds(ctx, camX * 0.14, seed);
  drawParallax(ctx, camX * 0.24, th.far,  1.2,  th.deco, seed);
  drawParallax(ctx, camX * 0.46, th.near, 0.92, th.deco, seed + 37);
}

/* ---------------------------------------------------------------------------
   BALDOSAS
--------------------------------------------------------------------------- */
function drawTile(ctx, w, tx, ty, t, x, y) {
  const th = w.theme;
  const b = w.bumps.get(ty * w.cols + tx);
  if (b !== undefined) y -= Math.sin((1 - b / 0.2) * Math.PI) * 9;

  switch (t) {
    case T.GROUND: {
      ctx.fillStyle = th.ground;
      ctx.fillRect(x, y + 10, TILE, TILE - 10);
      ctx.fillStyle = th.top;
      ctx.fillRect(x, y, TILE, 12);
      ctx.fillStyle = th.topDark;
      ctx.fillRect(x, y + 10, TILE, 3);
      ctx.fillStyle = 'rgba(0,0,0,.10)';
      ctx.fillRect(x, y + 26, TILE, 3);
      ctx.fillRect(x + 26, y + 14, 4, 8);
      break;
    }
    case T.DIRT: {
      ctx.fillStyle = th.ground;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = th.groundDark;
      ctx.fillRect(x, y + TILE - 4, TILE, 4);
      ctx.fillRect(x + 5, y + 8, 5, 5);
      ctx.fillRect(x + 20, y + 18, 6, 5);
      break;
    }
    case T.BRICK: {
      ctx.fillStyle = th.brick;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = th.brickDark;
      ctx.fillRect(x, y + 15, TILE, 3);
      ctx.fillRect(x + 15, y, 3, 15);
      ctx.fillRect(x + 7, y + 18, 3, 14);
      ctx.fillRect(x + 23, y + 18, 3, 14);
      ctx.strokeStyle = 'rgba(0,0,0,.30)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
      break;
    }
    case T.QUESTION: {
      const pulse = 0.5 + 0.5 * Math.sin(w.time * 6 + tx * 0.6 + ty * 0.3);
      ctx.fillStyle = '#d99a20';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = th.block;
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 6);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.20 + pulse * 0.35) + ')';
      ctx.fillRect(x + 4, y + 4, TILE - 8, 5);
      ctx.fillStyle = '#7a4d00';
      ctx.font = 'bold 20px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', x + TILE / 2, y + TILE / 2 + 1);
      ctx.fillStyle = 'rgba(120,70,0,.55)';
      [[5, 5], [TILE - 9, 5], [5, TILE - 9], [TILE - 9, TILE - 9]].forEach(p => ctx.fillRect(x + p[0], y + p[1], 4, 4));
      break;
    }
    case T.USED: {
      ctx.fillStyle = '#8a6033';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#6b4726';
      ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.fillRect(x + 6, y + 6, TILE - 12, 4);
      break;
    }
    case T.PLATFORM: {
      ctx.fillStyle = th.topDark;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = th.top;
      ctx.fillRect(x, y, TILE, 8);
      break;
    }
    case T.ONEWAY: {
      ctx.fillStyle = th.brick;
      ctx.fillRect(x, y, TILE, 12);
      ctx.fillStyle = th.brickDark;
      ctx.fillRect(x, y + 9, TILE, 4);
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.fillRect(x, y, TILE, 3);
      break;
    }
    case T.PIPE: {
      const topIsPipe = tileAt(w, tx, ty - 1) === T.PIPE;
      const leftIsPipe = tileAt(w, tx - 1, ty) === T.PIPE;
      const rightIsPipe = tileAt(w, tx + 1, ty) === T.PIPE;
      ctx.fillStyle = '#2f9e44';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#51cf66';
      ctx.fillRect(x + (leftIsPipe ? 0 : 4), y, TILE - (leftIsPipe ? 0 : 4) - (rightIsPipe ? 0 : 4), TILE);
      if (!topIsPipe) {
        ctx.fillStyle = '#2b8a3e';
        ctx.fillRect(x, y + 26, TILE, 6);
        ctx.fillStyle = '#69db7c';
        ctx.fillRect(x + (leftIsPipe ? 0 : 2), y, TILE - (leftIsPipe ? 0 : 2) - (rightIsPipe ? 0 : 2), 7);
      }
      break;
    }
  }
}

function drawTiles(ctx, w) {
  const c0 = Math.max(0, Math.floor(w.camX / TILE) - 1);
  const c1 = Math.min(w.cols - 1, Math.ceil((w.camX + VIEW_W) / TILE) + 1);
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = c0; tx <= c1; tx++) {
      const t = w.tiles[ty * w.cols + tx];
      if (t === T.EMPTY) continue;
      drawTile(ctx, w, tx, ty, t, tx * TILE, ty * TILE);
    }
  }
}

/* ---------------------------------------------------------------------------
   BANDERA Y PUNTOS DE CONTROL
--------------------------------------------------------------------------- */
function drawFlag(ctx, w) {
  if (w.flagTx < 0) return;
  const x = w.flagTx * TILE + 8;
  const topY = (w.flagTy - 10) * TILE;
  const botY = w.flagTy * TILE;
  ctx.fillStyle = '#c9d4e2';
  ctx.fillRect(x, topY, 6, botY - topY);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x + 3, topY - 3, 8, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#e8453c';
  ctx.beginPath();
  ctx.moveTo(x + 6, topY + 14);
  ctx.lineTo(x + 62, topY + 30);
  ctx.lineTo(x + 6, topY + 48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.font = 'bold 14px Consolas, monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★', x + 22, topY + 31);
  ctx.fillStyle = '#8b98ab';
  ctx.fillRect(x - 10, botY - 8, 26, 8);
}

function drawCheckpoints(ctx, w) {
  for (const cp of w.cpDefs) {
    const x = cp.tx * TILE + 10;
    const topY = (cp.ty - 5) * TILE;
    const botY = cp.ty * TILE;
    ctx.fillStyle = cp.active ? '#8fd0ff' : '#6a7a92';
    ctx.fillRect(x, topY, 4, botY - topY);
    const wave = Math.sin((cp.pulse || 0) * 4) * 4;
    ctx.fillStyle = cp.active ? '#4db8ff' : '#57667d';
    ctx.beginPath();
    ctx.moveTo(x + 4, topY + 2);
    ctx.lineTo(x + 30 + wave, topY + 12);
    ctx.lineTo(x + 4, topY + 24);
    ctx.closePath(); ctx.fill();
  }
}

/* ---------------------------------------------------------------------------
   HÉROE
--------------------------------------------------------------------------- */
function drawHero(ctx, p) {
  const H = p.h, W = p.w;
  const flick = p.invuln > 0 && Math.floor(p.invuln * 18) % 2 === 0;
  ctx.save();
  if (flick) ctx.globalAlpha = 0.35;
  ctx.translate(p.cx, p.bottom);
  ctx.scale(p.dir < 0 ? -1 : 1, 1);

  const skin   = '#f6c89a';
  const red    = '#d8382f';
  const redD   = '#a82420';
  const blue   = '#2d5cc8';
  const blueD  = '#1f4192';
  const shoe   = '#5a3418';
  const brown  = '#8a4a1f';

  const walking = p.onGround && Math.abs(p.vx) > 12;
  const ph = walking ? Math.sin(p.walkAnim * 7) : 0;
  const airborne = !p.onGround;

  /* zapatos */
  ctx.fillStyle = shoe;
  if (airborne) {
    roundRect(ctx, -W * 0.52, -H * 0.13, W * 0.46, H * 0.14, 4); ctx.fill();
    roundRect(ctx, W * 0.06, -H * 0.11, W * 0.5, H * 0.13, 4); ctx.fill();
  } else {
    roundRect(ctx, -W * 0.52 + ph * 3, -H * 0.13, W * 0.46, H * 0.14, 4); ctx.fill();
    roundRect(ctx, W * 0.06 - ph * 3, -H * 0.13, W * 0.5, H * 0.13, 4); ctx.fill();
  }

  /* peto azul */
  ctx.fillStyle = blue;
  roundRect(ctx, -W * 0.44, -H * 0.52, W * 0.88, H * 0.42, 5); ctx.fill();
  ctx.fillStyle = blueD;
  roundRect(ctx, -W * 0.44, -H * 0.30, W * 0.88, H * 0.20, 4); ctx.fill();

  /* tirantes */
  ctx.fillStyle = blueD;
  ctx.fillRect(-W * 0.30, -H * 0.52, W * 0.13, H * 0.20);
  ctx.fillRect(W * 0.17, -H * 0.52, W * 0.13, H * 0.20);

  /* camisa roja */
  ctx.fillStyle = red;
  roundRect(ctx, -W * 0.50, -H * 0.70, W, H * 0.22, 5); ctx.fill();
  /* brazos */
  ctx.fillStyle = redD;
  roundRect(ctx, -W * 0.62, -H * 0.68 + ph * 2, W * 0.20, H * 0.24, 4); ctx.fill();
  roundRect(ctx, W * 0.42, -H * 0.68 - ph * 2, W * 0.20, H * 0.24, 4); ctx.fill();
  /* manos */
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-W * 0.52, -H * 0.44 + ph * 2, W * 0.13, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(W * 0.52, -H * 0.44 - ph * 2, W * 0.13, 0, 6.2832); ctx.fill();

  /* botones */
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(-W * 0.20, -H * 0.44, W * 0.055, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(W * 0.20, -H * 0.44, W * 0.055, 0, 6.2832); ctx.fill();

  /* cara */
  ctx.fillStyle = skin;
  roundRect(ctx, -W * 0.40, -H * 0.88, W * 0.80, H * 0.20, 5); ctx.fill();
  /* nariz */
  ctx.fillStyle = '#e8b184';
  ctx.beginPath(); ctx.arc(W * 0.40, -H * 0.80, W * 0.12, 0, 6.2832); ctx.fill();
  /* patillas / pelo */
  ctx.fillStyle = brown;
  ctx.fillRect(-W * 0.46, -H * 0.80, W * 0.14, H * 0.12);
  /* ojo */
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(W * 0.06, -H * 0.83, W * 0.10, H * 0.075);
  /* bigote */
  ctx.fillStyle = brown;
  roundRect(ctx, W * 0.02, -H * 0.72, W * 0.44, H * 0.055, 3); ctx.fill();

  /* gorra */
  ctx.fillStyle = red;
  roundRect(ctx, -W * 0.46, -H * 1.00, W * 0.92, H * 0.16, 6); ctx.fill();
  ctx.fillStyle = redD;
  roundRect(ctx, W * 0.10, -H * 0.885, W * 0.62, H * 0.075, 4); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-W * 0.06, -H * 0.93, W * 0.11, 0, 6.2832); ctx.fill();
  ctx.fillStyle = red;
  ctx.font = 'bold ' + Math.round(H * 0.16) + 'px Consolas, monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('S', -W * 0.06, -H * 0.925);

  ctx.restore();
}

/* ---------------------------------------------------------------------------
   ENEMIGOS
--------------------------------------------------------------------------- */
function drawGoomba(ctx, e) {
  const squash = e.squash > 0 ? 0.28 : 1;
  const h = e.h * squash;
  const y = e.bottom - h;
  ctx.save();
  if (e.flash > 0 && Math.floor(e.flash * 20) % 2 === 0) ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(e.cx, y + h * 0.45, e.w * 0.5, h * 0.5, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c98b52';
  ctx.beginPath();
  ctx.ellipse(e.cx, y + h * 0.42, e.w * 0.42, h * 0.40, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#5a3418';
  roundRect(ctx, e.x + 1, e.bottom - 7, e.w * 0.42, 7, 3); ctx.fill();
  roundRect(ctx, e.x + e.w * 0.56, e.bottom - 7, e.w * 0.42, 7, 3); ctx.fill();
  if (e.squash <= 0) {
    const ex = e.dir > 0 ? 2 : -2;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(e.cx - 6 + ex, y + h * 0.42, 5, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(e.cx + 7 + ex, y + h * 0.42, 5, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath(); ctx.arc(e.cx - 5 + ex, y + h * 0.42, 2.4, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(e.cx + 8 + ex, y + h * 0.42, 2.4, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(e.cx - 11, y + h * 0.24);
    ctx.lineTo(e.cx - 1, y + h * 0.36);
    ctx.moveTo(e.cx + 12, y + h * 0.24);
    ctx.lineTo(e.cx + 2, y + h * 0.36);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRunner(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.bottom);
  ctx.scale(e.dir < 0 ? -1 : 1, 1);
  if (e.flash > 0 && Math.floor(e.flash * 22) % 2 === 0) ctx.globalAlpha = 0.45;

  const W = e.w, H = e.h;
  /* estela de velocidad */
  ctx.fillStyle = 'rgba(255,120,80,.20)';
  for (let i = 1; i <= 3; i++) {
    roundRect(ctx, W * 0.5 + i * 7, -H * 0.85, 5, H * 0.7, 3); ctx.fill();
  }
  /* cuerpo */
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, -W * 0.5, -H, W, H * 0.86, 8); ctx.fill();
  ctx.fillStyle = '#e74c3c';
  roundRect(ctx, -W * 0.42, -H * 0.94, W * 0.84, H * 0.55, 7); ctx.fill();
  /* patas */
  ctx.fillStyle = '#6d2318';
  roundRect(ctx, -W * 0.48, -H * 0.16, W * 0.4, H * 0.16, 3); ctx.fill();
  roundRect(ctx, W * 0.08, -H * 0.16, W * 0.4, H * 0.16, 3); ctx.fill();
  /* ojos furiosos */
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-5, -H * 0.66, 5, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -H * 0.66, 5, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(-4, -H * 0.66, 2.4, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(9, -H * 0.66, 2.4, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = '#5a1a12'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-11, -H * 0.80); ctx.lineTo(-1, -H * 0.72);
  ctx.moveTo(13, -H * 0.80); ctx.lineTo(3, -H * 0.72);
  ctx.stroke();
  /* marcador de vidas */
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px Consolas, monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(0, e.stompCount)), 0, -H * 0.45);
  ctx.restore();
}

function drawThrower(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.bottom);
  ctx.scale(e.dir < 0 ? -1 : 1, 1);
  if (e.flash > 0 && Math.floor(e.flash * 22) % 2 === 0) ctx.globalAlpha = 0.5;
  const W = e.w, H = e.h;

  /* túnica */
  ctx.fillStyle = '#5b2d8e';
  ctx.beginPath();
  ctx.moveTo(-W * 0.52, 0);
  ctx.lineTo(-W * 0.34, -H * 0.82);
  ctx.quadraticCurveTo(0, -H * 1.05, W * 0.34, -H * 0.82);
  ctx.lineTo(W * 0.52, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7c3fb8';
  ctx.beginPath();
  ctx.moveTo(-W * 0.30, 0);
  ctx.lineTo(-W * 0.18, -H * 0.74);
  ctx.quadraticCurveTo(0, -H * 0.92, W * 0.18, -H * 0.74);
  ctx.lineTo(W * 0.30, 0);
  ctx.closePath(); ctx.fill();

  /* ojos */
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(-6, -H * 0.62, 4.4, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -H * 0.62, 4.4, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(-5, -H * 0.62, 2, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -H * 0.62, 2, 0, 6.2832); ctx.fill();

  /* orbe de fuego en la mano */
  const t = e.anim * 9;
  const fr = 6 + Math.sin(t) * 1.4;
  const g = ctx.createRadialGradient(W * 0.55, -H * 0.5, 1, W * 0.55, -H * 0.5, fr + 5);
  g.addColorStop(0, '#fff3b0');
  g.addColorStop(0.5, '#ff9b3c');
  g.addColorStop(1, 'rgba(255,80,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(W * 0.55, -H * 0.5, fr + 5, 0, 6.2832); ctx.fill();

  ctx.fillStyle = '#4a2472';
  roundRect(ctx, -W * 0.46, -7, W * 0.34, 7, 3); ctx.fill();
  roundRect(ctx, W * 0.12, -7, W * 0.34, 7, 3); ctx.fill();
  ctx.restore();
}

/* ---------------------------------------------------------------------------
   JEFE
--------------------------------------------------------------------------- */
function drawBoss(ctx, b) {
  ctx.save();
  ctx.translate(b.cx, b.bottom);
  const W = b.w, H = b.h;
  const flash = b.flash > 0 && Math.floor(b.flash * 20) % 2 === 0;

  if (b.defeated) {
    ctx.globalAlpha = Math.max(0, 1 - b.defeatT / 2.6);
    ctx.rotate(Math.sin(b.defeatT * 6) * 0.12);
  }

  /* aura cuando está gigante */
  if (b.big) {
    const g = ctx.createRadialGradient(0, -H * 0.5, 10, 0, -H * 0.5, H * 0.85);
    g.addColorStop(0, 'rgba(255,70,70,.45)');
    g.addColorStop(1, 'rgba(255,70,70,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -H * 0.5, H * 0.85, 0, 6.2832); ctx.fill();
  }

  const cloak = flash ? '#ffffff' : (b.big ? '#3a0d24' : '#241a3c');
  const cloak2 = flash ? '#f0f0f0' : (b.big ? '#6b1030' : '#3b2c60');
  const skin  = flash ? '#ffffff' : '#c8b6ff';

  /* capa */
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-W * 0.54, 0);
  ctx.lineTo(-W * 0.62, -H * 0.82);
  ctx.quadraticCurveTo(0, -H * 1.02, W * 0.62, -H * 0.82);
  ctx.lineTo(W * 0.54, 0);
  ctx.closePath(); ctx.fill();

  /* cuerpo */
  ctx.fillStyle = cloak2;
  roundRect(ctx, -W * 0.36, -H * 0.74, W * 0.72, H * 0.62, 10); ctx.fill();

  /* hombreras */
  ctx.fillStyle = cloak;
  ctx.beginPath(); ctx.arc(-W * 0.38, -H * 0.66, W * 0.15, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(W * 0.38, -H * 0.66, W * 0.15, 0, 6.2832); ctx.fill();

  /* cabeza */
  ctx.fillStyle = skin;
  roundRect(ctx, -W * 0.24, -H * 0.98, W * 0.48, H * 0.30, 12); ctx.fill();

  /* ojos */
  const eye = b.state === 'charge' ? '#fff25c' : (b.big ? '#ff4040' : '#ff8a8a');
  ctx.fillStyle = eye;
  ctx.beginPath(); ctx.ellipse(-W * 0.10, -H * 0.86, W * 0.055, H * 0.045, 0, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.ellipse(W * 0.10, -H * 0.86, W * 0.055, H * 0.045, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#120a1c';
  ctx.beginPath(); ctx.arc(-W * 0.10, -H * 0.86, W * 0.022, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(W * 0.10, -H * 0.86, W * 0.022, 0, 6.2832); ctx.fill();

  /* boca */
  ctx.strokeStyle = '#2a1030'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-W * 0.09, -H * 0.735);
  ctx.quadraticCurveTo(0, -H * 0.70, W * 0.09, -H * 0.735);
  ctx.stroke();

  /* corona */
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  const cw = W * 0.30, cy = -H * 1.00, ch = H * 0.10;
  ctx.moveTo(-cw, cy);
  ctx.lineTo(-cw * 0.6, cy - ch);
  ctx.lineTo(-cw * 0.2, cy);
  ctx.lineTo(0, cy - ch * 1.3);
  ctx.lineTo(cw * 0.2, cy);
  ctx.lineTo(cw * 0.6, cy - ch);
  ctx.lineTo(cw, cy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8453c';
  ctx.beginPath(); ctx.arc(0, cy + ch * 0.35, W * 0.035, 0, 6.2832); ctx.fill();

  /* garras */
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-W * 0.46, -H * 0.42, W * 0.10, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(W * 0.46, -H * 0.42, W * 0.10, 0, 6.2832); ctx.fill();

  /* sombra/estado */
  if (b.state === 'windup') {
    ctx.globalAlpha = 0.35 + Math.sin(b.anim * 40) * 0.25;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -H * 0.5, W * 0.72, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/* ---------------------------------------------------------------------------
   OBJETOS Y PARTÍCULAS
--------------------------------------------------------------------------- */
function drawCoin(ctx, e) {
  const s = Math.abs(Math.cos(e.anim * 3.2));
  ctx.save();
  ctx.translate(e.cx, e.cy);
  ctx.scale(Math.max(0.14, s), 1);
  ctx.fillStyle = '#f0b429';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#b07800';
  ctx.fillRect(-1.6, -4, 3.2, 8);
  ctx.restore();
}

function drawMushroom(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.bottom);
  ctx.fillStyle = '#f2e2c4';
  roundRect(ctx, -7, -12, 14, 12, 3); ctx.fill();
  ctx.fillStyle = '#e8453c';
  ctx.beginPath(); ctx.ellipse(0, -12, 13, 13, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-5, -17, 3.6, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -17, 3.6, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -22, 3, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(-4, -8, 2.4, 3);
  ctx.fillRect(2, -8, 2.4, 3);
  ctx.restore();
}

function drawHeart(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.cy);
  const pulse = 1 + Math.sin(e.anim * 8) * 0.08;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5c8a';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-14, -2, -9, -12, 0, -5);
  ctx.bezierCurveTo(9, -12, 14, -2, 0, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.beginPath(); ctx.arc(-4, -4, 2.6, 0, 6.2832); ctx.fill();
  ctx.restore();
}

function drawFireball(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.cy);
  ctx.rotate(e.spin);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
  g.addColorStop(0, '#fff6c8');
  g.addColorStop(0.45, '#ffa63c');
  g.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#ff7043';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
    ctx.lineTo(Math.cos(a + 0.4) * 12, Math.sin(a + 0.4) * 12);
    ctx.lineTo(Math.cos(a - 0.4) * 12, Math.sin(a - 0.4) * 12);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawOnda(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.bottom);
  if (e.flash > 0 && Math.floor(e.flash * 22) % 2 === 0) ctx.globalAlpha = 0.5;
  const W = e.w, H = e.h;
  const c = e.charge || 0;
  /* patas */
  ctx.fillStyle = '#3a2a5c';
  roundRect(ctx, -W * 0.42, -6, W * 0.30, 6, 3); ctx.fill();
  roundRect(ctx, W * 0.12, -6, W * 0.30, 6, 3); ctx.fill();
  /* cuerpo */
  ctx.fillStyle = '#5b3fa0';
  ctx.beginPath(); ctx.ellipse(0, -H * 0.5, W * 0.5, H * 0.5, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#7a5cc8';
  ctx.beginPath(); ctx.ellipse(0, -H * 0.52, W * 0.36, H * 0.33, 0, 0, 6.2832); ctx.fill();
  /* núcleo cargado */
  const g = ctx.createRadialGradient(0, -H * 0.5, 2, 0, -H * 0.5, 14 + c * 10);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.4, '#c8b6ff');
  g.addColorStop(1, 'rgba(150,120,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -H * 0.5, 13 + c * 10, 0, 6.2832); ctx.fill();
  /* anillo de aviso cuando va a lanzar la onda */
  if (c > 0.15) {
    ctx.strokeStyle = 'rgba(200,182,255,' + (0.35 + 0.55 * Math.abs(Math.sin(e.anim * 12))) + ')';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -H * 0.5, 20 + c * 12, 0, 6.2832); ctx.stroke();
  }
  ctx.restore();
}

function drawShockwave(ctx, e) {
  const a = Math.max(0, 1 - e.radius / e.maxRadius);
  ctx.save();
  ctx.translate(e.ox, e.oy);
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#c8b6ff';
  ctx.lineWidth = 5 * a + 1.5;
  ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.72, 0, 6.2832); ctx.stroke();
  ctx.restore();
}

function drawBomber(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.bottom);
  const squash = e.squash > 0 ? 0.3 : 1;
  const H = e.h * squash;
  const W = e.w;
  const flashOn = e.armed && Math.floor(e.anim * 12) % 2 === 0;
  if (e.flash > 0 && Math.floor(e.flash * 22) % 2 === 0) ctx.globalAlpha = 0.5;
  /* patas */
  ctx.fillStyle = '#5a3a10';
  roundRect(ctx, -W * 0.42, -7, W * 0.30, 7, 3); ctx.fill();
  roundRect(ctx, W * 0.12, -7, W * 0.30, 7, 3); ctx.fill();
  /* mecha */
  ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -H); ctx.quadraticCurveTo(9, -H - 12, 3, -H - 18); ctx.stroke();
  ctx.fillStyle = flashOn ? '#fff3b0' : '#ff8a3c';
  ctx.beginPath(); ctx.arc(3, -H - 18, 4 + (flashOn ? 2 : 0), 0, 6.2832); ctx.fill();
  /* cuerpo */
  ctx.fillStyle = flashOn ? '#ffe066' : (e.armed ? '#e8453c' : '#a83a2a');
  ctx.beginPath(); ctx.arc(0, -H * 0.5, W * 0.5, 0, 6.2832); ctx.fill();
  ctx.fillStyle = flashOn ? '#ffffff' : '#ff9b6b';
  ctx.beginPath(); ctx.arc(-W * 0.14, -H * 0.62, W * 0.15, 0, 6.2832); ctx.fill();
  /* ojos */
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-5, -H * 0.48, 4.5, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -H * 0.48, 4.5, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(-4, -H * 0.48, 2.2, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -H * 0.48, 2.2, 0, 6.2832); ctx.fill();
  /* cuenta atrás */
  if (e.armed && e.fuse > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(e.fuse.toFixed(1), 0, -H - 28);
  }
  ctx.restore();
}

function drawExplosion(ctx, e) {
  const a = Math.max(0, 1 - e.radius / e.maxRadius);
  ctx.save();
  ctx.translate(e.ox, e.oy);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, e.radius + 6);
  g.addColorStop(0, 'rgba(255,255,220,' + (0.85 * a) + ')');
  g.addColorStop(0.5, 'rgba(255,150,50,' + (0.6 * a) + ')');
  g.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, e.radius + 6, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,140,' + (0.9 * a) + ')';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, 6.2832); ctx.stroke();
  ctx.restore();
}

function drawVolador(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.cy);
  ctx.scale(e.dir < 0 ? -1 : 1, 1);
  if (e.flash > 0 && Math.floor(e.flash * 22) % 2 === 0) ctx.globalAlpha = 0.5;
  const W = e.w, H = e.h;
  const flap = Math.sin(e.anim * 16) * 0.5 + 0.5;
  /* alas */
  ctx.fillStyle = '#6a86c8';
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * W * 0.40, -H * 0.12);
    ctx.rotate(s * (0.5 - flap));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 24, -16, s * 36, -2);
    ctx.quadraticCurveTo(s * 20, 5, 0, 9);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  /* cuerpo */
  ctx.fillStyle = '#3d5aa8';
  ctx.beginPath(); ctx.ellipse(0, 0, W * 0.38, H * 0.5, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#8fb0f0';
  ctx.beginPath(); ctx.ellipse(0, -H * 0.05, W * 0.26, H * 0.34, 0, 0, 6.2832); ctx.fill();
  /* pico */
  ctx.fillStyle = '#ffb457';
  ctx.beginPath();
  ctx.moveTo(W * 0.28, -H * 0.08);
  ctx.lineTo(W * 0.64, H * 0.02);
  ctx.lineTo(W * 0.28, H * 0.16);
  ctx.closePath(); ctx.fill();
  /* ojo */
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(W * 0.08, -H * 0.22, 4.2, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(W * 0.10, -H * 0.22, 2, 0, 6.2832); ctx.fill();
  ctx.restore();
}

function drawSaltarin(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.bottom);
  ctx.scale(e.dir < 0 ? -1 : 1, 1);
  if (e.flash > 0 && Math.floor(e.flash * 22) % 2 === 0) ctx.globalAlpha = 0.5;
  const W = e.w, H = e.h;
  const stretch = e.onGround ? 1 : 1.1;
  /* patas resorte */
  ctx.strokeStyle = '#2f7d4f'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, -2); ctx.lineTo(-9, -12); ctx.lineTo(-4, -16);
  ctx.moveTo(6, -2);  ctx.lineTo(9, -12);  ctx.lineTo(4, -16);
  ctx.stroke();
  /* cuerpo */
  ctx.fillStyle = '#3fae62';
  ctx.beginPath(); ctx.ellipse(0, -H * 0.55, W * 0.5, H * 0.42 * stretch, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#7dffb0';
  ctx.beginPath(); ctx.ellipse(-W * 0.10, -H * 0.62, W * 0.26, H * 0.20, 0, 0, 6.2832); ctx.fill();
  /* ojos */
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-4, -H * 0.66, 5, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -H * 0.66, 5, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#14261a';
  ctx.beginPath(); ctx.arc(-3, -H * 0.66, 2.4, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -H * 0.66, 2.4, 0, 6.2832); ctx.fill();
  ctx.restore();
}

function drawClon(ctx, e) {
  ctx.save();
  ctx.translate(e.cx, e.bottom);
  if (e.spawnPop > 0) ctx.globalAlpha = Math.max(0, 1 - e.spawnPop / 0.3);
  if (e.flash > 0 && Math.floor(e.flash * 22) % 2 === 0) ctx.globalAlpha *= 0.5;
  ctx.scale(e.dir < 0 ? -1 : 1, 1);
  const W = e.w, H = e.h;
  /* patas */
  ctx.fillStyle = '#1c4a52';
  roundRect(ctx, -W * 0.42, -6, W * 0.28, 6, 3); ctx.fill();
  roundRect(ctx, W * 0.14, -6, W * 0.28, 6, 3); ctx.fill();
  /* cuerpo */
  ctx.fillStyle = e.isClone ? '#2f7f8c' : '#39a0b0';
  roundRect(ctx, -W * 0.5, -H * 0.88, W, H * 0.86, 9); ctx.fill();
  ctx.fillStyle = '#7fe0ef';
  roundRect(ctx, -W * 0.36, -H * 0.76, W * 0.72, H * 0.4, 7); ctx.fill();
  /* ojos */
  ctx.fillStyle = '#0d2a30';
  ctx.beginPath(); ctx.arc(-5, -H * 0.6, 3, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -H * 0.6, 3, 0, 6.2832); ctx.fill();
  /* marca: ↻ = puede clonarse */
  if (!e.isClone) {
    ctx.fillStyle = '#eaffff';
    ctx.font = 'bold 13px Consolas, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('\u21BB', 0, -H * 0.4);
  }
  ctx.restore();
}

function drawItem(ctx, e) {
  const info = ABILITY_INFO[e.type] || { color: '#ffd166', dark: '#333333' };
  const bob = Math.sin(e.anim * 4) * 2;
  ctx.save();
  ctx.translate(e.cx, e.cy + bob);
  /* aro exterior */
  ctx.fillStyle = info.dark;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.2832); ctx.fill();
  ctx.fillStyle = info.color;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, 6.2832); ctx.fill();
  /* símbolo */
  ctx.fillStyle = info.dark;
  if (e.type === 'rayo') {                    // rayo (negro y amarillo)
    ctx.beginPath();
    ctx.moveTo(3, -9); ctx.lineTo(-6, 1); ctx.lineTo(-1, 1);
    ctx.lineTo(-3, 9); ctx.lineTo(7, -2); ctx.lineTo(1, -2);
    ctx.closePath(); ctx.fill();
  } else if (e.type === 'volar') {            // alas
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(-11, -5, -9, 4);
    ctx.quadraticCurveTo(-5, 0, 0, 6);
    ctx.quadraticCurveTo(5, 0, 9, 4);
    ctx.quadraticCurveTo(11, -5, 0, 2);
    ctx.fill();
  } else if (e.type === 'salto') {            // flecha hacia arriba
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(8, -1); ctx.lineTo(3, -1);
    ctx.lineTo(3, 9); ctx.lineTo(-3, 9); ctx.lineTo(-3, -1);
    ctx.lineTo(-8, -1); ctx.closePath(); ctx.fill();
  } else {                                    // llama
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(7, -1, 4, 6);
    ctx.quadraticCurveTo(0, 10, -4, 6);
    ctx.quadraticCurveTo(-7, -1, 0, -9);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath(); ctx.arc(-4, -5, 2.6, 0, 6.2832); ctx.fill();
  ctx.restore();
}

function drawRayoWave(ctx, e) {
  const a = Math.max(0, 1 - e.radius / e.maxRadius);
  ctx.save();
  ctx.translate(e.ox, e.oy);
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#ffd400';
  ctx.lineWidth = 7 * a + 2;
  ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.80, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,120,.9)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const ang = e.anim * 2 + i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * e.radius * 0.85, Math.sin(ang) * e.radius * 0.85);
    ctx.lineTo(Math.cos(ang) * (e.radius + 10), Math.sin(ang) * (e.radius + 10));
    ctx.stroke();
  }
  ctx.restore();
}

function drawEntities(ctx, w) {
  for (const e of w.entities) {
    if (e.remove) continue;
    if (e.x + e.w < w.camX - 80 || e.x > w.camX + VIEW_W + 80) continue;
    switch (e.kind) {
      case 'player':    drawHero(ctx, e); break;
      case 'goomba':    drawGoomba(ctx, e); break;
      case 'runner':    drawRunner(ctx, e); break;
      case 'thrower':   drawThrower(ctx, e); break;
      case 'onda':      drawOnda(ctx, e); break;
      case 'bomber':    drawBomber(ctx, e); break;
      case 'volador':   drawVolador(ctx, e); break;
      case 'saltarin':  drawSaltarin(ctx, e); break;
      case 'clon':      drawClon(ctx, e); break;
      case 'boss':      drawBoss(ctx, e); break;
      case 'coin':
      case 'coinpop':   drawCoin(ctx, e); break;
      case 'mushroom':  drawMushroom(ctx, e); break;
      case 'heart':     drawHeart(ctx, e); break;
      case 'item':      drawItem(ctx, e); break;
      case 'fireball':
      case 'pfire':     drawFireball(ctx, e); break;
      case 'shockw':    drawShockwave(ctx, e); break;
      case 'boom':      drawExplosion(ctx, e); break;
      case 'rayowave':  drawRayoWave(ctx, e); break;
    }
  }
}

function drawParticles(ctx, w) {
  for (const p of w.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawTexts(ctx, w) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of w.texts) {
    ctx.globalAlpha = Math.min(1, t.life * 1.6);
    ctx.font = 'bold 15px Consolas, monospace';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,.65)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

/* ---------------------------------------------------------------------------
   RENDER PRINCIPAL
--------------------------------------------------------------------------- */
const Render = {
  draw() {
    const ctx = dom.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    if (!Game.world || Game.scene === 'title') {
      this.menu(ctx);
      return;
    }

    const w = Game.world;
    let ox = -Math.round(w.camX);
    let oy = 0;
    if (Game.shakeAmt > 0) {
      ox += (Math.random() - 0.5) * Game.shakeAmt * 2.4;
      oy += (Math.random() - 0.5) * Game.shakeAmt * 2.4;
    }

    drawBackground(ctx, w.theme, w.camX, w.levelIndex);

    ctx.save();
    ctx.translate(ox, oy);
    drawTiles(ctx, w);
    drawFlag(ctx, w);
    drawCheckpoints(ctx, w);
    drawEntities(ctx, w);
    drawParticles(ctx, w);
    drawTexts(ctx, w);
    ctx.restore();

    /* viñeta */
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    /* aviso de jefe gigante */
    const b = w.boss;
    if (b && b.big) {
      ctx.fillStyle = 'rgba(255,40,40,' + (0.10 + Math.sin(b.anim * 8) * 0.05) + ')';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  },

  menu(ctx) {
    const t = performance.now() / 1000;
    const th = THEMES.grass;
    drawBackground(ctx, th, t * 26, 1);
    /* suelo decorativo */
    ctx.fillStyle = th.ground;
    ctx.fillRect(0, VIEW_H - 92, VIEW_W, 92);
    ctx.fillStyle = th.top;
    ctx.fillRect(0, VIEW_H - 96, VIEW_W, 10);
    ctx.fillStyle = th.groundDark;
    for (let x = 0; x < VIEW_W; x += 64) ctx.fillRect(x + 12, VIEW_H - 60, 26, 8);

    /* héroes desfilando */
    for (let i = 0; i < 5; i++) {
      const x = ((t * 90 + i * 260) % (VIEW_W + 260)) - 130;
      const fake = {
        cx: x, bottom: VIEW_H - 96, w: 26, h: 44,
        dir: 1, onGround: true, vx: 120, walkAnim: t * 3 + i,
        invuln: 0
      };
      drawHero(ctx, fake);
    }
    /* enemigos de muestra */
    const g = { cx: 200, bottom: VIEW_H - 96, w: 28, h: 28, x: 186, dir: 1, squash: 0, flash: 0, anim: t };
    drawGoomba(ctx, g);
    const r = { cx: 320, bottom: VIEW_H - 96, w: 30, h: 32, x: 305, dir: -1, squash: 0, flash: 0, anim: t, stompCount: 2 };
    drawRunner(ctx, r);
    const thr = { cx: 440, bottom: VIEW_H - 96, w: 30, h: 34, x: 425, dir: -1, squash: 0, flash: 0, anim: t };
    drawThrower(ctx, thr);
    const on = { cx: 552, bottom: VIEW_H - 96, w: 30, h: 30, x: 537, dir: 1, squash: 0, flash: 0, anim: t, charge: 0.55 };
    drawOnda(ctx, on);
    const bo = { cx: 650, bottom: VIEW_H - 96, w: 30, h: 30, x: 635, dir: 1, squash: 0, flash: 0, anim: t, armed: true, fuse: 1.8 };
    drawBomber(ctx, bo);
    const vo = { cx: 742, cy: VIEW_H - 168, w: 30, h: 24, x: 727, dir: 1, flash: 0, anim: t };
    drawVolador(ctx, vo);
    const it = { cx: 120, cy: VIEW_H - 168, w: 26, h: 26, type: 'rayo', anim: t };
    drawItem(ctx, it);

    const b = {
      cx: VIEW_W - 190, bottom: VIEW_H - 96, w: 84, h: 100, dir: -1,
      big: false, flash: 0, defeated: false, state: 'walk', anim: t
    };
    drawBoss(ctx, b);
  }
};
