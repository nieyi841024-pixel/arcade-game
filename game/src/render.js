// The arena backdrop: a pre-rendered deep-space gradient with nebula blobs
// and a faint grid, plus a three-layer parallax starfield that drifts as the
// player moves. Pre-rendering the gradient once keeps every frame cheap.
export function createBackground(rng) {
  const W = 1280;
  const H = 800;
  const base = document.createElement('canvas');
  base.width = W;
  base.height = H;
  const b = base.getContext('2d');
  const grad = b.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a0c26');
  grad.addColorStop(0.55, '#070818');
  grad.addColorStop(1, '#04050f');
  b.fillStyle = grad;
  b.fillRect(0, 0, W, H);
  // Nebula blobs.
  const blobs = [
    { x: 220, y: 180, r: 260, c: 'rgba(90, 40, 180, 0.20)' },
    { x: 1050, y: 620, r: 300, c: 'rgba(20, 120, 160, 0.16)' },
    { x: 900, y: 140, r: 200, c: 'rgba(200, 40, 120, 0.12)' },
    { x: 300, y: 680, r: 220, c: 'rgba(40, 90, 200, 0.12)' },
  ];
  for (const blob of blobs) {
    const g = b.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
    g.addColorStop(0, blob.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = g;
    b.fillRect(blob.x - blob.r, blob.y - blob.r, blob.r * 2, blob.r * 2);
  }
  // Faint grid.
  b.strokeStyle = 'rgba(80, 140, 255, 0.06)';
  b.lineWidth = 1;
  for (let x = 0; x <= W; x += 64) { b.beginPath(); b.moveTo(x, 0); b.lineTo(x, H); b.stroke(); }
  for (let y = 0; y <= H; y += 64) { b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); }
  // Arena border glow.
  b.strokeStyle = 'rgba(55, 230, 255, 0.28)';
  b.lineWidth = 2;
  b.strokeRect(6, 6, W - 12, H - 12);

  // Stars in three depth layers.
  const layers = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = [60, 45, 30][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * W,
        y: rng() * H,
        size: [1, 1.6, 2.4][layer],
        twinkle: rng() * Math.PI * 2,
      });
    }
    layers.push({ stars, depth: [0.15, 0.35, 0.6][layer] });
  }

  function draw(ctx, time, player) {
    ctx.drawImage(base, 0, 0);
    const px = (player ? player.x - 640 : 0);
    const py = (player ? player.y - 400 : 0);
    ctx.save();
    for (const layer of layers) {
      const ox = -px * layer.depth * 0.06;
      const oy = -py * layer.depth * 0.06;
      for (const s of layer.stars) {
        const a = 0.5 + 0.5 * Math.sin(time * 1.5 + s.twinkle);
        ctx.globalAlpha = 0.35 + a * 0.55;
        ctx.fillStyle = '#dfeaff';
        ctx.fillRect(((s.x + ox) % W + W) % W, ((s.y + oy) % H + H) % H, s.size, s.size);
      }
    }
    ctx.restore();
  }

  return { draw };
}
