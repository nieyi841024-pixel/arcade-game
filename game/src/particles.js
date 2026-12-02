// Particles, floating score text and shockwave rings: the juice that makes
// every kill feel like something. All drawing is plain canvas 2D with glow.
export function createParticles() {
  const parts = [];
  const texts = [];
  const rings = [];

  function burst(x, y, color, count, speed, life, size) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: life * (0.5 + Math.random() * 0.5),
        maxLife: life,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        drag: 0.92,
      });
    }
  }

  function explosion(x, y, color, big) {
    burst(x, y, color, big ? 42 : 22, big ? 340 : 240, big ? 0.9 : 0.6, big ? 4.5 : 3.5);
    burst(x, y, '#ffffff', big ? 10 : 6, big ? 200 : 140, 0.35, 2.5);
    rings.push({ x, y, r: 6, maxR: big ? 130 : 80, life: 0.45, maxLife: 0.45, color });
  }

  function thrust(x, y, angle) {
    parts.push({
      x: x - Math.cos(angle) * 16,
      y: y - Math.sin(angle) * 16,
      vx: -Math.cos(angle) * 120 + (Math.random() - 0.5) * 60,
      vy: -Math.sin(angle) * 120 + (Math.random() - 0.5) * 60,
      life: 0.28, maxLife: 0.28,
      size: 3, color: '#ff9a3d', drag: 0.9,
    });
  }

  function popup(x, y, text, color) {
    texts.push({ x, y, text, color: color || '#ffffff', life: 0.9, maxLife: 0.9 });
  }

  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.life -= dt;
      t.y -= 42 * dt;
      if (t.life <= 0) texts.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      r.r += (r.maxR - r.r) * dt * 9;
      if (r.life <= 0) rings.splice(i, 1);
    }
  }

  function draw(ctx) {
    ctx.save();
    for (const p of parts) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const r of rings) {
      const a = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = a * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Segoe UI", sans-serif';
    for (const t of texts) {
      const a = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }

  return { burst, explosion, thrust, popup, update, draw, count: () => parts.length };
}
