// The void's creatures. Five kinds, each with its own shape, colour, motion
// and threat, so the player reads the nearest danger at a glance.
//   drifter  magenta diamond, chases slowly
//   weaver   cyan triangle, sine-strafes sideways
//   spitter  orange hexagon, keeps its distance and fires plasma
//   splitter green square, bursts into two minis when killed
//   rusher   red dart, telegraphs then charges fast
//   mini     small green square, fast, spawned by splitters
import { randomRange, pickRandom } from './rng.js';

export const ENEMY_DEFS = {
  drifter: { hp: 1, radius: 16, speed: 95, score: 50, color: '#ff4fd8' },
  weaver: { hp: 2, radius: 14, speed: 130, score: 100, color: '#37e6ff' },
  spitter: { hp: 3, radius: 18, speed: 70, score: 150, color: '#ff9a3d' },
  splitter: { hp: 2, radius: 20, speed: 80, score: 100, color: '#59ff7a' },
  rusher: { hp: 1, radius: 12, speed: 150, score: 75, color: '#ff3b3b' },
  mini: { hp: 1, radius: 9, speed: 210, score: 25, color: '#a4ff5e' },
};

export function spawnEnemy(kind, x, y, rng) {
  const def = ENEMY_DEFS[kind];
  return {
    kind,
    x, y,
    vx: 0, vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    radius: def.radius,
    speed: def.speed * randomRange(rng, 0.9, 1.15),
    score: def.score,
    color: def.color,
    angle: rng() * Math.PI * 2,
    seed: rng() * Math.PI * 2,
    fireTimer: randomRange(rng, 1.2, 2.4),
    chargeTimer: randomRange(rng, 1.0, 2.0),
    charging: false,
    hitFlash: 0,
  };
}

// Pick a spawn point on the arena edge, away from the player.
export function edgeSpawn(rng, world, player) {
  for (let tries = 0; tries < 12; tries++) {
    const side = Math.floor(rng() * 4);
    let x, y;
    if (side === 0) { x = randomRange(rng, 40, world.w - 40); y = 30; }
    else if (side === 1) { x = randomRange(rng, 40, world.w - 40); y = world.h - 30; }
    else if (side === 2) { x = 30; y = randomRange(rng, 40, world.h - 40); }
    else { x = world.w - 30; y = randomRange(rng, 40, world.h - 40); }
    const dx = x - player.x;
    const dy = y - player.y;
    if (dx * dx + dy * dy > 320 * 320) return { x, y };
  }
  return { x: 60, y: 60 };
}

export function updateEnemy(e, dt, time, player, fireTheirs, audio) {
  e.hitFlash = Math.max(0, e.hitFlash - dt);
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;

  if (e.kind === 'drifter' || e.kind === 'mini') {
    e.vx += nx * e.speed * 2.4 * dt;
    e.vy += ny * e.speed * 2.4 * dt;
    e.angle = Math.atan2(e.vy, e.vx);
  } else if (e.kind === 'weaver') {
    // Swoops sideways while closing in: a sine strafe around the chase line.
    const strafe = Math.sin(time * 2.6 + e.seed) * 0.9;
    e.vx += (nx * e.speed * 1.6 - ny * strafe * e.speed) * dt;
    e.vy += (ny * e.speed * 1.6 + nx * strafe * e.speed) * dt;
    e.angle = Math.atan2(e.vy, e.vx);
  } else if (e.kind === 'spitter') {
    // Holds a ring around the player and fires aimed plasma.
    const want = 300;
    const radial = dist < want - 30 ? -1 : dist > want + 30 ? 1 : 0;
    e.vx += (nx * radial * e.speed + -ny * 0.6 * e.speed) * dt;
    e.vy += (ny * radial * e.speed + nx * 0.6 * e.speed) * dt;
    e.angle = Math.atan2(dy, dx);
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && dist < 560) {
      fireTheirs(e.x, e.y, Math.atan2(dy, dx), 230);
      audio.enemyLaser();
      e.fireTimer = 2.3;
    }
  } else if (e.kind === 'rusher') {
    // Telegraphed charge: shivers for a beat, then lunges.
    if (!e.charging) {
      e.chargeTimer -= dt;
      e.vx += nx * e.speed * 0.8 * dt;
      e.vy += ny * e.speed * 0.8 * dt;
      e.angle = Math.atan2(dy, dx);
      if (e.chargeTimer <= 0) { e.charging = true; e.chargeTimer = 0.55; }
    } else {
      e.chargeTimer -= dt;
      e.vx = Math.cos(e.angle) * 620;
      e.vy = Math.sin(e.angle) * 620;
      if (e.chargeTimer <= 0) { e.charging = false; e.chargeTimer = 1.4 + Math.random() * 0.8; }
    }
  } else if (e.kind === 'splitter') {
    e.vx += nx * e.speed * 1.8 * dt;
    e.vy += ny * e.speed * 1.8 * dt;
    e.angle += dt * 1.5;
  }

  // Soft cap on speed so steering never runs away.
  const sp = Math.hypot(e.vx, e.vy);
  const cap = e.kind === 'rusher' && e.charging ? 640 : e.speed * 1.6;
  if (sp > cap) { e.vx = (e.vx / sp) * cap; e.vy = (e.vy / sp) * cap; }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  // Bounce off the arena walls.
  if (e.x < e.radius) { e.x = e.radius; e.vx = Math.abs(e.vx); }
  if (e.x > 1280 - e.radius) { e.x = 1280 - e.radius; e.vx = -Math.abs(e.vx); }
  if (e.y < e.radius) { e.y = e.radius; e.vy = Math.abs(e.vy); }
  if (e.y > 800 - e.radius) { e.y = 800 - e.radius; e.vy = -Math.abs(e.vy); }
}

function drawShape(ctx, e) {
  const r = e.radius;
  ctx.beginPath();
  if (e.kind === 'drifter') {
    ctx.moveTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.lineTo(0, -r); ctx.closePath();
  } else if (e.kind === 'weaver') {
    ctx.moveTo(r + 4, 0); ctx.lineTo(-r, -r * 0.8); ctx.lineTo(-r * 0.5, 0); ctx.lineTo(-r, r * 0.8); ctx.closePath();
  } else if (e.kind === 'spitter') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (e.kind === 'splitter' || e.kind === 'mini') {
    ctx.rect(-r, -r, r * 2, r * 2);
  } else if (e.kind === 'rusher') {
    ctx.moveTo(r + 6, 0); ctx.lineTo(-r, -r * 0.7); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r, r * 0.7); ctx.closePath();
  }
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  const flashing = e.hitFlash > 0;
  const charging = e.kind === 'rusher' && e.charging;
  ctx.shadowColor = e.color;
  ctx.shadowBlur = charging ? 26 : 14;
  ctx.fillStyle = flashing ? '#ffffff' : e.color;
  ctx.globalAlpha = flashing ? 0.95 : 0.92;
  // Rusher flashes white-hot while it telegraphs its charge.
  if (charging && Math.floor(time * 16) % 2 === 0) ctx.fillStyle = '#ffffff';
  drawShape(ctx, e);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Eye: the front of the creature.
  ctx.fillStyle = '#0b0b18';
  ctx.beginPath();
  ctx.arc(e.radius * 0.35, 0, Math.max(2.5, e.radius * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Health pips for tougher creatures.
  if (e.maxHp > 1 && e.hp < e.maxHp) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(e.x - 14, e.y - e.radius - 10, 28, 4);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - 14, e.y - e.radius - 10, 28 * (e.hp / e.maxHp), 4);
    ctx.restore();
  }
}

export function randomEnemyKind(wave, rng) {
  const pool = ['drifter', 'drifter', 'drifter'];
  if (wave >= 2) pool.push('weaver', 'weaver');
  if (wave >= 3) pool.push('splitter');
  if (wave >= 4) pool.push('spitter');
  if (wave >= 5) pool.push('rusher', 'rusher');
  if (wave >= 7) pool.push('spitter', 'weaver');
  return pickRandom(rng, pool);
}
