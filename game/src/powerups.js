// Power-up orbs dropped by destroyed enemies. Four kinds, each with its own
// letter, colour and effect; they drift, blink when about to expire, and are
// collected on touch.
export const POWERUP_DEFS = {
  spread: { label: 'S', color: '#ff9a3d', name: 'TRIPLE SHOT', seconds: 12 },
  rapid: { label: 'R', color: '#37e6ff', name: 'RAPID FIRE', seconds: 12 },
  shield: { label: 'H', color: '#7df9ff', name: 'SHIELD', seconds: 20 },
  life: { label: '1UP', color: '#ff5e8a', name: 'EXTRA SHIP', seconds: 0 },
};

export function dropPowerup(rng) {
  // 12% drop chance; a rare 1UP inside that (about 1 in 50 kills).
  if (rng() > 0.12) return null;
  const roll = rng();
  if (roll < 0.06) return 'life';
  if (roll < 0.38) return 'spread';
  if (roll < 0.69) return 'rapid';
  return 'shield';
}

export function createPowerup(kind, x, y) {
  const def = POWERUP_DEFS[kind];
  return {
    kind, x, y,
    vx: (Math.random() - 0.5) * 40,
    vy: (Math.random() - 0.5) * 40,
    radius: 15,
    life: 9,
    label: def.label,
    color: def.color,
    name: def.name,
    seconds: def.seconds,
  };
}

export function applyPowerup(p, kind, game) {
  const def = POWERUP_DEFS[kind];
  if (kind === 'spread') { p.spread = 3; p.spreadTimer = def.seconds; }
  if (kind === 'rapid') { p.fireRate = 14; p.rapidTimer = def.seconds; }
  if (kind === 'shield') { p.shield = true; p.shieldTimer = def.seconds; }
  if (kind === 'life') { game.lives = Math.min(5, game.lives + 1); }
  return def.name;
}

export function updatePowerups(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const u = list[i];
    u.life -= dt;
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    u.vx *= 0.98;
    u.vy *= 0.98;
    if (u.x < 20 || u.x > 1260) u.vx *= -1;
    if (u.y < 20 || u.y > 780) u.vy *= -1;
    if (u.life <= 0) list.splice(i, 1);
  }
}

export function drawPowerups(ctx, list, time) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const u of list) {
    const blink = u.life < 2.5 ? (Math.floor(time * 8) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.globalAlpha = blink;
    ctx.shadowColor = u.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(8, 10, 26, 0.9)';
    ctx.strokeStyle = u.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(u.x, u.y, 15 + Math.sin(time * 4 + u.x) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = u.color;
    ctx.font = u.label.length > 1 ? 'bold 11px "Segoe UI", sans-serif' : 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText(u.label, u.x, u.y + 0.5);
  }
  ctx.restore();
}
