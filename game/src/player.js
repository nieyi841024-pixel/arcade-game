// The player's ship: neon dart with thrust, aim, fire, dash and a shield.
// Movement is acceleration-based so it answers in the same frame but still
// feels like it has weight; the dash is a short burst with a cooldown.
import { clamp } from './rng.js';

export const PLAYER_RADIUS = 14;

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER_RADIUS,
    speed: 360,
    fireTimer: 0,
    fireRate: 8, // shots per second
    spread: 1, // 1 = single shot, 3 = triple spread
    spreadTimer: 0,
    rapidTimer: 0,
    shield: false,
    shieldTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirection: { x: 0, y: -1 },
    invulnerable: 0,
    alive: true,
    thrusting: false,
  };
}

export function updatePlayer(p, input, dt, world, audio, particles) {
  if (!p.alive) return;
  const move = input.moveVector();
  const accel = 2600;
  p.vx += move.x * accel * dt;
  p.vy += move.y * accel * dt;
  // Drag: the ship glides to a stop instead of halting dead.
  p.vx *= Math.pow(0.12, dt);
  p.vy *= Math.pow(0.12, dt);
  const sp = Math.hypot(p.vx, p.vy);
  const maxSp = p.dashTimer > 0 ? 950 : p.speed;
  if (sp > maxSp) { p.vx = (p.vx / sp) * maxSp; p.vy = (p.vy / sp) * maxSp; }
  p.x = clamp(p.x + p.vx * dt, 24, world.w - 24);
  p.y = clamp(p.y + p.vy * dt, 24, world.h - 24);
  p.thrusting = move.x !== 0 || move.y !== 0;

  // Aim at the mouse.
  p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);

  // Dash on Shift or right mouse button.
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.dashTimer > 0) p.dashTimer -= dt;
  if ((input.wasPressed('Shift') || input.mouse.rightDown) && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    const dx = move.x !== 0 || move.y !== 0 ? move.x : Math.cos(p.angle);
    const dy = move.x !== 0 || move.y !== 0 ? move.y : Math.sin(p.angle);
    p.dashDirection = { x: dx, y: dy };
    p.dashTimer = 0.16;
    p.dashCooldown = 1.6;
    p.invulnerable = Math.max(p.invulnerable, 0.25);
    p.vx = dx * 950;
    p.vy = dy * 950;
    audio.dash();
    particles.burst(p.x, p.y, '#7df9ff', 10, 200, 0.3, 3);
  }

  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.spreadTimer > 0) { p.spreadTimer -= dt; if (p.spreadTimer <= 0) p.spread = 1; }
  if (p.rapidTimer > 0) { p.rapidTimer -= dt; if (p.rapidTimer <= 0) p.fireRate = 8; }
  if (p.shieldTimer > 0) { p.shieldTimer -= dt; if (p.shieldTimer <= 0) p.shield = false; }

  if (p.thrusting && Math.random() < 0.6) {
    particles.thrust(p.x, p.y, p.angle + Math.PI);
  }
}

export function drawPlayer(ctx, p, time) {
  if (!p.alive) return;
  // Blink while the grace period runs down, so the player can see it — but
  // only in its last two seconds, so a long staged invulnerability (used by
  // the screenshot scenes) never hides the ship.
  if (p.invulnerable > 0 && p.invulnerable < 2 && Math.floor(time * 14) % 2 === 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Glow.
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 18;
  // Hull: a dart with swept wings.
  ctx.fillStyle = '#0e2a3d';
  ctx.strokeStyle = '#37e6ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#bff6ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shield ring.
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
