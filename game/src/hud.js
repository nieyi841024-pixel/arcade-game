// The heads-up display, drawn on the canvas so it is part of every
// screenshot: score at the top, lives in the top-left corner, wave number
// top-right, combo and active power-ups underneath. All text is high
// contrast so it stays readable when the contact sheet shrinks it.
export function drawHud(ctx, game, time) {
  const w = 1280;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Top bar: a dim strip so the HUD reads over any background.
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(5, 6, 15, 0.85)');
  grad.addColorStop(1, 'rgba(5, 6, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, 64);

  // Score, top centre, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 12;
  ctx.font = 'bold 30px "Segoe UI", sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), w / 2, 38);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(180, 200, 255, 0.75)';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.fillText('S C O R E', w / 2, 56);

  // Lives, top-left: little ships plus a count.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText('SHIPS', 22, 30);
  for (let i = 0; i < game.lives; i++) {
    const x = 30 + i * 26;
    const y = 48;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#37e6ff';
    ctx.shadowColor = '#37e6ff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.shadowBlur = 0;

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText('WAVE', w - 22, 30);
  ctx.fillStyle = '#ff9a3d';
  ctx.shadowColor = '#ff9a3d';
  ctx.shadowBlur = 10;
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.fillText(String(game.wave), w - 22, 56);
  ctx.shadowBlur = 0;

  // Combo meter under the score.
  if (game.combo > 1) {
    const mult = comboMultiplier(game.combo);
    ctx.textAlign = 'center';
    ctx.fillStyle = mult >= 4 ? '#ffde59' : '#ffffff';
    ctx.font = 'bold 17px "Segoe UI", sans-serif';
    ctx.fillText(`COMBO x${mult}  ·  ${game.combo} CHAIN`, w / 2, 82);
    // Combo timer bar.
    const frac = Math.max(0, game.comboTimer / 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(w / 2 - 60, 88, 120, 4);
    ctx.fillStyle = '#ffde59';
    ctx.fillRect(w / 2 - 60, 88, 120 * frac, 4);
  }

  // Active power-ups, bottom-left.
  let py = 800 - 24;
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  if (game.player.spread > 1) {
    ctx.fillStyle = '#ff9a3d';
    ctx.fillText(`TRIPLE SHOT ${Math.ceil(game.player.spreadTimer)}s`, 22, py);
    py -= 22;
  }
  if (game.player.fireRate > 8) {
    ctx.fillStyle = '#37e6ff';
    ctx.fillText(`RAPID FIRE ${Math.ceil(game.player.rapidTimer)}s`, 22, py);
    py -= 22;
  }
  if (game.player.shield) {
    ctx.fillStyle = '#7df9ff';
    ctx.fillText(`SHIELD ${Math.ceil(game.player.shieldTimer)}s`, 22, py);
    py -= 22;
  }
  // Dash cooldown, bottom-right.
  const dashFrac = 1 - game.player.dashCooldown / 1.6;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.fillText('DASH [SHIFT]', 1280 - 22, 800 - 44);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(1280 - 122, 800 - 36, 100, 5);
  ctx.fillStyle = dashFrac >= 1 ? '#59ff7a' : '#37e6ff';
  ctx.fillRect(1280 - 122, 800 - 36, 100 * Math.max(0, dashFrac), 5);

  // Mute hint.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.fillText(game.muted ? 'SOUND OFF [M]' : 'SOUND ON [M]  ·  PAUSE [P]', 1280 - 22, 800 - 56);

  ctx.restore();
}

export function comboMultiplier(combo) {
  return Math.min(8, 1 + Math.floor(combo / 5));
}

// Centre-screen banner text (wave announcements, "WAVE CLEARED", ...).
export function drawBanner(ctx, text, sub, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ff4fd8';
  ctx.shadowBlur = 24;
  ctx.font = 'bold 54px "Segoe UI", sans-serif';
  ctx.fillText(text, 640, 350);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#bfe9ff';
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.fillText(sub, 640, 392);
  }
  ctx.restore();
}
