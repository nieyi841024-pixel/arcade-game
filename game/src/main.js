// Neon Void Arena: a neon wave arena shooter.
// Fly with WASD or arrows, aim with the mouse, hold click or Space to fire,
// dash with Shift or right click. Survive the waves, chain kills for combo,
// grab power-ups, and do not get touched: every death names its cause.
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createParticles } from './particles.js';
import { createProjectiles } from './projectiles.js';
import { createPlayer, updatePlayer, drawPlayer } from './player.js';
import { spawnEnemy, updateEnemy, drawEnemy, edgeSpawn } from './enemies.js';
import { dropPowerup, createPowerup, applyPowerup, updatePowerups, drawPowerups } from './powerups.js';
import { createWaves, startWave, updateWaves, drawPortals } from './waves.js';
import { drawHud, drawBanner, comboMultiplier } from './hud.js';
import { createBackground } from './render.js';
import { makeRng, clamp } from './rng.js';

const WORLD = { w: 1280, h: 800 };
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '20261202', 10) || 20261202;
const rng = makeRng(seed);
const shotMode = params.get('shot') || '';
const autoPlay = params.get('auto') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = WORLD.w * dpr;
  canvas.height = WORLD.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const input = createInput(canvas);
const audio = createAudio();
const particles = createParticles();
const shots = createProjectiles();
const background = createBackground(rng);
const waves = createWaves();

const game = {
  state: 'title', // title | playing | paused | over
  score: 0,
  best: 0,
  lives: 3,
  wave: 0,
  combo: 0,
  comboTimer: 0,
  time: 0,
  shake: 0,
  hitFlash: 0,
  banner: '',
  bannerSub: '',
  bannerAlpha: 0,
  bannerTimer: 0,
  betweenTimer: 0,
  lastHitReason: '',
  finalScore: 0,
  finalWave: 0,
  muted: false,
  player: createPlayer(WORLD.w / 2, WORLD.h / 2 + 80),
  enemies: [],
  powerups: [],
};

try { game.best = parseInt(localStorage.getItem('neon-void-arena-best') || '0', 10) || 0; } catch { game.best = 0; }

function saveBest() {
  if (game.score > game.best) {
    game.best = game.score;
    try { localStorage.setItem('neon-void-arena-best', String(game.best)); } catch { /* storage is optional */ }
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function setBanner(text, sub, seconds) {
  game.banner = text;
  game.bannerSub = sub || '';
  game.bannerAlpha = 1;
  game.bannerTimer = seconds || 2.2;
}

function startGame() {
  game.score = 0;
  game.lives = 3;
  game.combo = 0;
  game.comboTimer = 0;
  game.enemies = [];
  game.powerups = [];
  shots.clear();
  game.player = createPlayer(WORLD.w / 2, WORLD.h / 2 + 80);
  game.state = 'playing';
  audio.unlock();
  startWave(waves, 1, rng);
  setBanner('WAVE 1', 'HOSTILES INBOUND — GOOD HUNTING', 2.2);
  audio.waveHorn();
  announce('Wave 1. Good hunting.');
}

function endGame(reason) {
  game.state = 'over';
  game.finalScore = game.score;
  game.finalWave = game.wave;
  game.lastHitReason = reason;
  saveBest();
  audio.gameOver();
  announce(`Game over. Final score ${game.finalScore}. Wave ${game.finalWave}.`);
}

function hurtPlayer(reason) {
  const p = game.player;
  if (!p.alive || p.invulnerable > 0 || game.state !== 'playing') return;
  if (p.shield) {
    p.shield = false;
    p.shieldTimer = 0;
    p.invulnerable = 1.2;
    particles.burst(p.x, p.y, '#7df9ff', 24, 260, 0.5, 3.5);
    particles.popup(p.x, p.y - 30, 'SHIELD ABSORBED IT', '#7df9ff');
    audio.hit();
    game.shake = Math.max(game.shake, 8);
    return;
  }
  game.lives -= 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.hitFlash = 0.55;
  game.shake = Math.max(game.shake, 16);
  particles.explosion(p.x, p.y, '#37e6ff', true);
  audio.hit();
  if (game.lives <= 0) {
    p.alive = false;
    endGame(reason);
  } else {
    p.invulnerable = 2.2;
    p.x = WORLD.w / 2;
    p.y = WORLD.h / 2 + 80;
    p.vx = 0;
    p.vy = 0;
    particles.popup(p.x, p.y - 40, reason, '#ff5e8a');
  }
}

function killEnemy(index, awardScore) {
  const e = game.enemies[index];
  game.enemies.splice(index, 1);
  particles.explosion(e.x, e.y, e.color, e.kind === 'splitter' || e.kind === 'spitter');
  audio.explosion(e.kind === 'splitter' || e.kind === 'spitter');
  game.shake = Math.max(game.shake, e.kind === 'splitter' ? 7 : 4);
  if (awardScore) {
    game.combo += 1;
    game.comboTimer = 2.5;
    const mult = comboMultiplier(game.combo);
    const points = e.score * mult;
    game.score += points;
    particles.popup(e.x, e.y - 18, `+${points}`, mult >= 4 ? '#ffde59' : '#ffffff');
    const drop = dropPowerup(rng);
    if (drop) game.powerups.push(createPowerup(drop, e.x, e.y));
  }
  if (e.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const mini = spawnEnemy('mini', e.x + (i === 0 ? -18 : 18), e.y, rng);
      game.enemies.push(mini);
    }
  }
}

function firePlayerBullets(dt) {
  const p = game.player;
  p.fireTimer -= dt;
  if (!input.firing() || p.fireTimer > 0) return;
  p.fireTimer = 1 / p.fireRate;
  audio.laser();
  const base = p.angle;
  const angles = p.spread === 3 ? [base - 0.14, base, base + 0.14] : [base];
  for (const a of angles) {
    shots.fireMine(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, a, 760, 1);
  }
  particles.burst(p.x + Math.cos(base) * 22, p.y + Math.sin(base) * 22, '#7df9ff', 3, 120, 0.15, 2);
}

function updatePlaying(dt) {
  const p = game.player;
  updatePlayer(p, input, dt, WORLD, audio, particles);
  firePlayerBullets(dt);

  // Wave director: feed the roster in, detect the clear.
  updateWaves(waves, dt, WORLD, p, rng, (e) => game.enemies.push(e));
  if (waves.active && waves.queue.length === 0 && waves.portals.length === 0 && game.enemies.length === 0) {
    waves.active = false;
    const bonus = 500 + game.wave * 100;
    game.score += bonus;
    setBanner('WAVE CLEARED', `BONUS +${bonus}  ·  NEXT WAVE INCOMING`, 2.4);
    audio.waveClear();
    game.betweenTimer = 2.6;
  }
  if (!waves.active && game.state === 'playing') {
    game.betweenTimer -= dt;
    if (game.betweenTimer <= 0) {
      startWave(waves, game.wave + 1, rng);
      setBanner(`WAVE ${waves.wave}`, waves.wave >= 5 ? 'THE VOID IS ANGRY NOW' : 'HOSTILES INBOUND', 2.2);
      audio.waveHorn();
    }
  }
  game.wave = waves.wave;

  // Enemies.
  for (const e of game.enemies) {
    updateEnemy(e, dt, game.time, p, (x, y, a, s) => shots.fireTheirs(x, y, a, s), audio);
  }

  // Player bullets vs enemies.
  for (let i = shots.mine.length - 1; i >= 0; i--) {
    const b = shots.mine[i];
    let hit = false;
    for (let j = game.enemies.length - 1; j >= 0; j--) {
      const e = game.enemies[j];
      const rr = e.radius + b.radius;
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      if (dx * dx + dy * dy < rr * rr) {
        e.hp -= b.damage;
        e.hitFlash = 0.12;
        particles.burst(b.x, b.y, e.color, 4, 160, 0.25, 2.5);
        hit = true;
        if (e.hp <= 0) killEnemy(j, true);
        break;
      }
    }
    if (hit) shots.mine.splice(i, 1);
  }

  // Enemies vs player (ram) and enemy bullets vs player.
  if (p.alive && p.invulnerable <= 0) {
    for (let j = game.enemies.length - 1; j >= 0; j--) {
      const e = game.enemies[j];
      const rr = e.radius + p.radius - 4;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      if (dx * dx + dy * dy < rr * rr) {
        killEnemy(j, false);
        hurtPlayer(`RAMMED BY A ${e.kind.toUpperCase()}`);
        break;
      }
    }
    if (p.alive && p.invulnerable <= 0) {
      for (let i = shots.theirs.length - 1; i >= 0; i--) {
        const b = shots.theirs[i];
        const rr = p.radius + b.radius - 4;
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        if (dx * dx + dy * dy < rr * rr) {
          shots.theirs.splice(i, 1);
          hurtPlayer('HIT BY PLASMA BOLT');
          break;
        }
      }
    }
  }

  // Power-ups.
  updatePowerups(game.powerups, dt);
  for (let i = game.powerups.length - 1; i >= 0; i--) {
    const u = game.powerups[i];
    const rr = u.radius + p.radius;
    const dx = p.x - u.x;
    const dy = p.y - u.y;
    if (dx * dx + dy * dy < rr * rr) {
      const name = applyPowerup(p, u.kind, game);
      particles.popup(p.x, p.y - 30, name, u.color);
      particles.burst(u.x, u.y, u.color, 14, 200, 0.4, 3);
      audio.pickup();
      game.powerups.splice(i, 1);
    }
  }

  // Combo decay.
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }

  shots.update(dt, WORLD);
  particles.update(dt);
}

function updateTitle(dt) {
  // Ambient drifting creatures behind the title, for life.
  if (game.enemies.length < 7 && Math.random() < dt * 1.2) {
    const kinds = ['drifter', 'weaver', 'splitter'];
    const pos = edgeSpawn(rng, WORLD, game.player);
    game.enemies.push(spawnEnemy(kinds[Math.floor(rng() * kinds.length)], pos.x, pos.y, rng));
  }
  for (const e of game.enemies) {
    e.x += e.vx * dt * 0.4;
    e.y += e.vy * dt * 0.4;
    e.angle += dt * 0.6;
    if (e.x < -40) e.x = WORLD.w + 40;
    if (e.x > WORLD.w + 40) e.x = -40;
    if (e.y < -40) e.y = WORLD.h + 40;
    if (e.y > WORLD.h + 40) e.y = -40;
  }
  particles.update(dt);
}

function drawTitle() {
  ctx.save();
  ctx.textAlign = 'center';
  // Title with neon glow.
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ff4fd8';
  ctx.shadowBlur = 32;
  ctx.font = 'bold 84px "Segoe UI", sans-serif';
  ctx.fillText('NEON VOID', 640, 250);
  ctx.shadowColor = '#37e6ff';
  ctx.fillText('ARENA', 640, 340);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#bfe9ff';
  ctx.font = 'bold 21px "Segoe UI", sans-serif';
  ctx.fillText('A WAVE ARENA SHOOTER  ·  SURVIVE THE VOID, CHAIN THE COMBO', 640, 392);
  // Controls card.
  ctx.fillStyle = 'rgba(8, 12, 30, 0.72)';
  ctx.strokeStyle = 'rgba(55, 230, 255, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(400, 430, 480, 132, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px "Segoe UI", sans-serif';
  ctx.fillText('WASD / ARROWS — FLY        MOUSE — AIM', 640, 468);
  ctx.fillText('HOLD CLICK / SPACE — FIRE        SHIFT — DASH', 640, 500);
  ctx.fillText('P — PAUSE        M — SOUND        GRAB S / R / H ORBS', 640, 532);
  // Start prompt, pulsing.
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffde59';
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO START', 640, 620);
  ctx.globalAlpha = 1;
  if (game.best > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText(`BEST SCORE  ${game.best}`, 640, 662);
  }
  ctx.restore();
}

function drawGameOver() {
  ctx.save();
  // Dim the field.
  ctx.fillStyle = 'rgba(4, 5, 12, 0.66)';
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5e8a';
  ctx.shadowColor = '#ff3b3b';
  ctx.shadowBlur = 28;
  ctx.font = 'bold 68px "Segoe UI", sans-serif';
  ctx.fillText('GAME OVER', 640, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffb3c6';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.fillText(game.lastHitReason || 'THE VOID CLAIMS ANOTHER SHIP', 640, 296);
  // Final score, big.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillText('FINAL SCORE', 640, 372);
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 20;
  ctx.font = 'bold 64px "Segoe UI", sans-serif';
  ctx.fillText(String(game.finalScore), 640, 448);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#bfe9ff';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.fillText(`REACHED WAVE ${game.finalWave}  ·  BEST ${game.best}`, 640, 496);
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffde59';
  ctx.font = 'bold 24px "Segoe UI", sans-serif';
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, 580);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPaused() {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 5, 12, 0.6)';
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 20;
  ctx.font = 'bold 56px "Segoe UI", sans-serif';
  ctx.fillText('PAUSED', 640, 380);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#bfe9ff';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.fillText('PRESS P TO RESUME  ·  ENTER TO RESTART', 640, 428);
  ctx.restore();
}

function render() {
  ctx.save();
  // Screen shake.
  if (game.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  background.draw(ctx, game.time, game.player);
  drawPortals(ctx, waves.portals, game.time);
  drawPowerups(ctx, game.powerups, game.time);
  for (const e of game.enemies) drawEnemy(ctx, e, game.time);
  shots.draw(ctx);
  if (game.state !== 'title') drawPlayer(ctx, game.player, game.time);
  particles.draw(ctx);
  if (game.state === 'playing' || game.state === 'paused') {
    drawHud(ctx, game, game.time);
    if (game.bannerAlpha > 0) drawBanner(ctx, game.banner, game.bannerSub, game.bannerAlpha);
  }
  if (game.state === 'title') drawTitle();
  if (game.state === 'over') drawGameOver();
  if (game.state === 'paused') drawPaused();
  // Red damage flash.
  if (game.hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 40, 70, ${Math.min(0.35, game.hitFlash * 0.5)})`;
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  }
  ctx.restore();
}

function step(dt) {
  game.time += dt;
  game.shake = Math.max(0, game.shake - dt * 34);
  game.hitFlash = Math.max(0, game.hitFlash - dt);
  if (game.bannerTimer > 0) {
    game.bannerTimer -= dt;
    game.bannerAlpha = clamp(game.bannerTimer / 0.6, 0, 1);
    if (game.bannerTimer <= 0) game.bannerAlpha = 0;
  }
  if (game.state === 'title') updateTitle(dt);
  else if (game.state === 'playing') updatePlaying(dt);
  else if (game.state === 'over') particles.update(dt);
}

// ---- Autopilot: flies the ship itself so the game can be play-tested
// end to end with no human at the keyboard. ----
function autopilot(dt) {
  const p = game.player;
  if (!p.alive || game.state !== 'playing') return;
  // Aim at the nearest enemy and hold fire.
  let nearest = null;
  let nearestD = Infinity;
  for (const e of game.enemies) {
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < nearestD) { nearestD = d; nearest = e; }
  }
  if (nearest) {
    input.mouse.x = nearest.x;
    input.mouse.y = nearest.y;
    input.mouse.down = true;
  } else {
    input.mouse.x = 640;
    input.mouse.y = 400;
    input.mouse.down = false;
  }
  // Flee the nearest threat, drift back toward the centre otherwise.
  let mx = 0;
  let my = 0;
  if (nearest && nearestD < 220 * 220) {
    mx = p.x < nearest.x ? -1 : 1;
    my = p.y < nearest.y ? -1 : 1;
  } else {
    mx = p.x < 640 ? 0.5 : -0.5;
    my = p.y < 400 ? 0.5 : -0.5;
  }
  // Dodge incoming plasma: sidestep when one is close.
  for (const b of shots.theirs) {
    const d = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
    if (d < 110 * 110) { mx = b.vy > 0 ? 1 : -1; my = b.vx > 0 ? -1 : 1; break; }
  }
  // Drive the keys directly: input.moveVector reads this set.
  input.keys.clear();
  if (mx < -0.2) input.keys.add('a');
  if (mx > 0.2) input.keys.add('d');
  if (my < -0.2) input.keys.add('w');
  if (my > 0.2) input.keys.add('s');
  // Dash when boxed in.
  if (nearest && nearestD < 130 * 130 && p.dashCooldown <= 0) {
    input.keys.add('Shift');
  }
}

// ---- Staged scenes for screenshots: the game's own code renders each one. ----
function stageScene() {
  if (shotMode === 'start') {
    game.state = 'title';
    return;
  }
  if (shotMode === 'end') {
    game.score = 12750;
    game.wave = 6;
    game.finalScore = 12750;
    game.finalWave = 6;
    game.best = 12750;
    game.lastHitReason = 'RAMMED BY A RUSHER';
    game.state = 'over';
    game.player.alive = false;
    for (let i = 0; i < 5; i++) {
      particles.explosion(300 + rng() * 680, 200 + rng() * 380, '#ff4fd8', false);
    }
    return;
  }
  // play / action: a live mid-wave fight. Any other value (including no
  // ?shot= at all) leaves the title screen untouched.
  if (shotMode !== 'play' && shotMode !== 'action') return;
  const action = shotMode === 'action';
  game.state = 'playing';
  game.score = action ? 8930 : 2450;
  game.lives = action ? 2 : 3;
  game.wave = action ? 5 : 3;
  game.combo = action ? 14 : 7;
  game.comboTimer = 2.5;
  game.player.x = 640;
  game.player.y = 480;
  game.player.angle = -0.6;
  // Untouchable while the scene is staged, so the screenshot never catches
  // the ship mid-death.
  game.player.invulnerable = 5;
  waves.wave = game.wave;
  waves.active = true;
  waves.queue = [];
  const kinds = action
    ? ['drifter', 'drifter', 'weaver', 'weaver', 'spitter', 'splitter', 'rusher', 'rusher', 'mini', 'mini']
    : ['drifter', 'drifter', 'weaver', 'spitter', 'splitter', 'mini'];
  const spots = action
    ? [[300, 220], [900, 180], [1050, 420], [250, 560], [760, 180], [520, 300], [1100, 600], [180, 380], [640, 150], [980, 680]]
    : [[320, 240], [940, 200], [1080, 460], [280, 580], [700, 180], [560, 620]];
  kinds.forEach((kind, i) => {
    const e = spawnEnemy(kind, spots[i][0], spots[i][1], rng);
    e.angle = Math.atan2(game.player.y - e.y, game.player.x - e.x);
    game.enemies.push(e);
  });
  if (action) {
    game.powerups.push(createPowerup('spread', 760, 560));
    game.powerups.push(createPowerup('shield', 480, 620));
    game.player.spread = 3;
    game.player.spreadTimer = 9;
    game.player.shield = true;
    game.player.shieldTimer = 14;
  } else {
    game.powerups.push(createPowerup('rapid', 980, 580));
  }
  // Let the scene run a few beats so bullets, particles and motion are live.
  for (let i = 0; i < 25; i++) {
    input.mouse.x = 900;
    input.mouse.y = 260;
    input.mouse.down = true;
    step(1 / 60);
    input.mouse.down = false;
  }
  // A fresh volley and two fresh bursts right before the first frame, so the
  // screenshot catches bolts and explosions mid-flight instead of aftermath.
  const pa = game.player.angle;
  for (const a of [-0.35, -0.12, 0.12, 0.35]) {
    shots.fireMine(game.player.x + Math.cos(pa + a) * 20, game.player.y + Math.sin(pa + a) * 20, pa + a, 760, 1);
  }
  particles.explosion(820, 300, '#ff4fd8', false);
  particles.explosion(420, 620, '#37e6ff', false);
  game.banner = '';
  game.bannerAlpha = 0;
  input.mouse.down = false;
}

stageScene();

let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;

  // Global keys.
  if (input.wasPressed('m') || input.wasPressed('M')) {
    game.muted = audio.toggleMute();
  }
  if (game.state === 'title' && (input.wasPressed('Enter') || input.mouse.clicked)) {
    audio.unlock();
    startGame();
  } else if (game.state === 'over' && (input.wasPressed('Enter') || input.mouse.clicked)) {
    audio.unlock();
    startGame();
  } else if (game.state === 'playing' && (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape'))) {
    game.state = 'paused';
    announce('Paused.');
  } else if (game.state === 'paused' && (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape'))) {
    game.state = 'playing';
    announce('Resumed.');
  } else if (game.state === 'paused' && input.wasPressed('Enter')) {
    startGame();
  }

  if (autoPlay) autopilot(dt);
  if (game.state !== 'paused') step(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: the play-test driver reads this, never the DOM.
window.__game = {
  get state() { return game.state; },
  get score() { return game.score; },
  get wave() { return game.wave; },
  get lives() { return game.lives; },
  get enemies() { return game.enemies.length; },
  get combo() { return game.combo; },
  get best() { return game.best; },
  start() { if (game.state === 'title' || game.state === 'over') startGame(); },
};
