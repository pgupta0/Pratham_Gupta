/* loaderbg.js: the loading screen's background, a slow field of floating toy bricks with depth.
   They drift upward, turn gently and lean away from the pointer (parallax). Plain 2D canvas. */
// a quiet, warm palette: a few bricks drifting in the dark, not confetti
const COLORS = ['#FF8A4C', '#E9C46A', '#F2F3F2', '#C9B79C', '#8A94A3'];
export function brickField(canvas) {
  const g = canvas.getContext('2d'), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, px = 0, py = 0, tx = 0, ty = 0, on = true;
  const bricks = [];
  const sprite = new Map();
  function spr(color, w, h) {
    const key = color + w + h; if (sprite.has(key)) return sprite.get(key);
    const s = 24, c = document.createElement('canvas'); c.width = (w * s + 8) * 2; c.height = (h * s + 14) * 2;
    const x = c.getContext('2d'); x.scale(2, 2);
    const shade = k => { const n = parseInt(color.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255; return `rgb(${Math.min(255, r * k) | 0},${Math.min(255, gg * k) | 0},${Math.min(255, b * k) | 0})`; };
    const bw = w * s, bh = h * s * .62;
    x.fillStyle = shade(.7); rr(x, 4, 12, bw, bh, 5); x.fill();
    x.fillStyle = shade(1); rr(x, 4, 6, bw, bh, 5); x.fill();
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const cx = 4 + (i + .5) * s, cy = 6 + (j + .5) * (bh / h);
      x.fillStyle = shade(.8); x.beginPath(); x.ellipse(cx, cy + 2, s * .28, s * .2, 0, 0, 7); x.fill();
      x.fillStyle = shade(1.15); x.beginPath(); x.ellipse(cx, cy, s * .28, s * .2, 0, 0, 7); x.fill();
    }
    sprite.set(key, c); return c;
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const n = Math.round(Math.min(16, W * H / 70000));
    while (bricks.length < n) bricks.push(make(true)); bricks.length = n;
  }
  function make(anywhere) {
    const z = Math.random(), w = [1, 2, 2, 3, 4][Math.floor(Math.random() * 5)], h = Math.random() < .7 ? 1 : 2;
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : H + 60, z, w, h, c: COLORS[Math.floor(Math.random() * COLORS.length)],
      vy: -(6 + z * 22), rot: Math.random() * 6.28, vr: (Math.random() - .5) * .25, s: .35 + z * .75 };
  }
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => { tx = (e.clientX / W - .5) * 2; ty = (e.clientY / H - .5) * 2; });
  function loop(now) {
    if (!on) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    px += (tx - px) * Math.min(1, dt * 2.5); py += (ty - py) * Math.min(1, dt * 2.5);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    bricks.sort((a, b) => a.z - b.z);
    for (const b of bricks) {
      if (!reduced) { b.y += b.vy * dt; b.rot += b.vr * dt; }
      if (b.y < -80) Object.assign(b, make(false));
      const s = spr(b.c, b.w, b.h), k = b.s * .5, ox = -px * 30 * (b.z + .2), oy = -py * 20 * (b.z + .2);
      // far bricks just fade (no blur filter: it is slow on phones)
      g.save(); g.globalAlpha = .1 + b.z * .5; g.translate(b.x + ox, b.y + oy); g.rotate(b.rot);
      g.drawImage(s, -s.width * k / 4, -s.height * k / 4, s.width * k / 2, s.height * k / 2);
      g.restore();
    }
  }
  raf = requestAnimationFrame(loop);
  return { stop() { on = false; cancelAnimationFrame(raf); } };
}
