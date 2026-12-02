// Wave director: builds each wave's roster, feeds enemies in through
// telegraphed spawn portals, and calls back when the wave is cleared.
// Difficulty climbs in count, speed and mix; a wave never dumps its whole
// roster at once.
import { randomEnemyKind, edgeSpawn, spawnEnemy } from './enemies.js';

export function createWaves() {
  return {
    wave: 0,
    queue: [], // kinds waiting to spawn
    portals: [], // spawn telegraphs: { x, y, kind, timer }
    spawnTimer: 0,
    betweenTimer: 0,
    active: false,
  };
}

export function waveSize(n) {
  return 6 + n * 3;
}

export function startWave(waves, n, rng) {
  waves.wave = n;
  waves.queue = [];
  const size = waveSize(n);
  for (let i = 0; i < size; i++) waves.queue.push(randomEnemyKind(n, rng));
  waves.portals = [];
  waves.spawnTimer = 0.4;
  waves.active = true;
}

// Returns 'cleared' when the wave's roster and portals are all gone.
export function updateWaves(waves, dt, world, player, rng, onSpawn) {
  if (!waves.active) return null;
  waves.spawnTimer -= dt;
  // Open a new portal while the queue lasts and the field is not flooded.
  if (waves.queue.length > 0 && waves.spawnTimer <= 0 && waves.portals.length < 3) {
    const kind = waves.queue.shift();
    const pos = edgeSpawn(rng, world, player);
    waves.portals.push({ x: pos.x, y: pos.y, kind, timer: 0.65 });
    waves.spawnTimer = Math.max(0.25, 0.85 - waves.wave * 0.04);
  }
  for (let i = waves.portals.length - 1; i >= 0; i--) {
    const portal = waves.portals[i];
    portal.timer -= dt;
    if (portal.timer <= 0) {
      onSpawn(spawnEnemy(portal.kind, portal.x, portal.y, rng));
      waves.portals.splice(i, 1);
    }
  }
  return null;
}

export function drawPortals(ctx, portals, time) {
  ctx.save();
  for (const portal of portals) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 14);
    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.strokeStyle = '#ff4fd8';
    ctx.shadowColor = '#ff4fd8';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2.5;
    const r = 12 + pulse * 8;
    ctx.beginPath();
    ctx.arc(portal.x, portal.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(portal.x, portal.y, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
