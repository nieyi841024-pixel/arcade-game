// Bullets, both the player's and the enemies'. Kept in one place so the
// collision pass in main.js can treat them as two simple arrays.
export function createProjectiles() {
  const mine = [];
  const theirs = [];

  function fireMine(x, y, angle, speed, damage) {
    mine.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: 4, damage, life: 1.1 });
  }

  function fireTheirs(x, y, angle, speed) {
    theirs.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: 6, life: 4 });
  }

  function update(dt, world) {
    for (let i = mine.length - 1; i >= 0; i--) {
      const b = mine[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > world.w + 20 || b.y < -20 || b.y > world.h + 20) mine.splice(i, 1);
    }
    for (let i = theirs.length - 1; i >= 0; i--) {
      const b = theirs[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > world.w + 20 || b.y < -20 || b.y > world.h + 20) theirs.splice(i, 1);
    }
  }

  function draw(ctx) {
    ctx.save();
    ctx.shadowBlur = 10;
    // Player bolts: cyan-white streaks.
    ctx.shadowColor = '#7df9ff';
    ctx.strokeStyle = '#d9fbff';
    ctx.lineWidth = 3;
    for (const b of mine) {
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    // Enemy plasma: hot orange orbs.
    ctx.shadowColor = '#ff5a3c';
    ctx.fillStyle = '#ffb03d';
    for (const b of theirs) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb03d';
    }
    ctx.restore();
  }

  function clear() {
    mine.length = 0;
    theirs.length = 0;
  }

  return { mine, theirs, fireMine, fireTheirs, update, draw, clear };
}
