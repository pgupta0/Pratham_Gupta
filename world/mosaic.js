/* mosaic.js: the loading-screen portrait, built out of bricks as the film loads, then dissolving into the
   real, sharp photo. Move over it and the bricks come back under the pointer; click (or tap) and they jump
   loose, snap back, and melt into the photo again.
   Plain 2D canvas, no three.js, so it shows while the film is still downloading. */
export function brickPortrait(canvas, src, { cols = 40, crop = .7, onSnap } = {}) {
  const g = canvas.getContext('2d'), img = new Image(), cells = [];
  let W = 0, H = 0, cs = 0, rows = 0, dpr = 1, target = 0, shown = 0, ready = false, mx = -1e4, my = -1e4, raf = 0, last = 0, built = false, reveal = 0, revealAt = 0, photo = null, crops = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const api = { progress(p) { target = Math.max(target, Math.min(1, p)); }, done() { target = 1; ready = true; }, get count() { return cells.length; }, get placed() { return Math.round(shown * cells.length); }, burst, stop() { cancelAnimationFrame(raf); } };

  img.onload = () => { layout(img); loop(0); };
  img.onerror = () => { canvas.style.display = 'none'; };
  img.src = src;

  function layout(im) {
    // sample the photo into a grid: one brick per cell, skipping the transparent background
    // head and shoulders: the top `crop` of the photo
    const sh = im.height * crop; crops = sh; rows = Math.round(cols * sh / im.width);
    const s = document.createElement('canvas'); s.width = cols; s.height = rows;
    const sg = s.getContext('2d', { willReadFrequently: true }); sg.imageSmoothingQuality = 'high'; sg.drawImage(im, 0, 0, im.width, sh, 0, 0, cols, rows);
    const d = sg.getImageData(0, 0, cols, rows).data;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4; if (d[i + 3] < 110) continue;
      // a touch more saturation and a gentle posterise, so it reads as plastic
      let [r, gg, b] = [d[i], d[i + 1], d[i + 2]]; const m = (r + gg + b) / 3; r = m + (r - m) * 1.25; gg = m + (gg - m) * 1.25; b = m + (b - m) * 1.25;
      const q = v => Math.max(34, Math.min(255, Math.round(v / 12) * 12));   // darks stay charcoal so their bevels show
      cells.push({ x, y, c: [q(r), q(gg), q(b)], order: 0, t: -1, lift: 0, vx: 0, vy: 0, ox: 0, oy: 0, rot: 0, vr: 0 });
    }
    // build from the bottom up, with a little shuffle so it looks hand-placed
    for (const c of cells) c.order = (rows - c.y) / rows + Math.random() * .18;
    cells.sort((a, b) => a.order - b.order);
    cells.forEach((c, i) => c.order = i / cells.length);
    resize(); addEventListener('resize', resize);
  }
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect(); W = r.width; H = W * rows / cols; canvas.style.height = H + 'px';
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); cs = W / cols;
    // cache: one sprite per brick and one for the baseplate, so a frame is just drawImage calls
    const S = Math.ceil(cs * dpr * 1.2) + 2;
    for (const c of cells) { const o = c.spr || (c.spr = document.createElement('canvas')); o.width = o.height = S; const og = o.getContext('2d'); g0 = og; og.setTransform(dpr, 0, 0, dpr, 0, 0); brick(c, 0, 0, cs, 1, og); }
    plate = document.createElement('canvas'); plate.width = canvas.width; plate.height = canvas.height;
    const pg = plate.getContext('2d'); pg.setTransform(dpr, 0, 0, dpr, 0, 0);
    const R = cs * .9; pg.fillStyle = '#E4E0D6'; pg.beginPath(); pg.roundRect ? pg.roundRect(0, 0, W, H, R) : pg.rect(0, 0, W, H); pg.fill();
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { pg.fillStyle = '#D3CEC2'; pg.beginPath(); pg.arc((x + .5) * cs, (y + .5) * cs + cs * .04, cs * .27, 0, 7); pg.fill(); pg.fillStyle = '#ECE9E1'; pg.beginPath(); pg.arc((x + .5) * cs, (y + .5) * cs, cs * .27, 0, 7); pg.fill(); }
    // the real photo at full resolution, for the reveal
    photo = document.createElement('canvas'); photo.width = canvas.width; photo.height = canvas.height;
    const phg = photo.getContext('2d'); phg.imageSmoothingQuality = 'high'; phg.drawImage(img, 0, 0, img.width, crops, 0, 0, photo.width, photo.height);
  }
  let plate = null, g0 = null;
  const shade = (c, k) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
  function brick(c, x, y, s, a, g = g0) {
    const p = s * .06, w = s - p * 2, r = s * .12;
    g.globalAlpha = a;
    g.fillStyle = shade(c.c, .72); rr(x + p, y + p + s * .07, w, w, r, g); g.fill();             // side
    g.fillStyle = shade(c.c, 1); rr(x + p, y + p, w, w, r, g); g.fill();                         // top
    const gr = g.createLinearGradient(x, y, x + s, y + s); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(.6, 'rgba(255,255,255,0)'); g.fillStyle = gr; rr(x + p, y + p, w, w, r, g); g.fill();
    g.fillStyle = shade(c.c, .8); g.beginPath(); g.arc(x + s / 2, y + s / 2 + s * .05, s * .27, 0, 7); g.fill();   // stud shadow
    g.fillStyle = shade(c.c, 1.12); g.beginPath(); g.arc(x + s / 2, y + s / 2, s * .27, 0, 7); g.fill();          // stud
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x + s * .43, y + s * .42, s * .09, 0, 7); g.fill();
    g.globalAlpha = 1;
  }
  function rr(x, y, w, h, r, g = g0) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.25, (now - last) / 1000 || .016); last = now;   // wall-clock, so slow devices still finish
    // never stall: creep toward the real progress, and finish quickly once the film is ready
    shown += Math.max(0, target - shown) * Math.min(1, dt * (ready ? 4 : 2.2)) + (shown < target ? dt * (ready ? .25 : .02) : 0);
    if (ready && target - shown < .004) shown = 1;
    if (shown > .999 && !built) { built = true; revealAt = now + 700; canvas.dispatchEvent(new Event('built')); }
    // once every brick is in, the bricks melt into the photo
    if (built && now > revealAt) reveal = Math.min(1, reveal + dt / 1.4); else if (!built) reveal = 0;
    const rv = reveal * reveal * (3 - 2 * reveal);
    if (!W) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); if (plate) g.drawImage(plate, 0, 0);
    if (photo && rv > 0) { g.globalAlpha = rv; g.drawImage(photo, 0, 0); g.globalAlpha = 1; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const R = cs * (rv > .5 ? 4.6 : 3.2);
    for (const c of cells) {
      if (c.order > shown) continue;
      if (c.t < 0) { c.t = now; if (onSnap && Math.random() < .05) onSnap(); }
      const k = reduced ? 1 : Math.min(1, (now - c.t) / 380), e = 1 - Math.pow(1 - k, 3);
      // pointer lift
      const cx = (c.x + .5) * cs, cy = (c.y + .5) * cs, d = Math.hypot(cx - mx, cy - my), want = d < R ? (1 - d / R) : 0;
      c.lift += (want - c.lift) * Math.min(1, dt * 10);
      // loose bricks fall back with a spring
      if (c.vx || c.vy || c.ox || c.oy) {
        c.vx += -c.ox * 26 * dt; c.vy += -c.oy * 26 * dt; c.vx *= Math.pow(.02, dt); c.vy *= Math.pow(.02, dt); c.vr *= Math.pow(.05, dt);
        c.ox += c.vx * dt; c.oy += c.vy * dt; c.rot += c.vr * dt - c.rot * 4 * dt;
        if (Math.abs(c.ox) + Math.abs(c.oy) < .3 && Math.abs(c.vx) + Math.abs(c.vy) < 4) { c.ox = c.oy = c.vx = c.vy = c.rot = c.vr = 0; }
      }
      const lift = c.lift * cs * .35, x = c.x * cs + c.ox, y = c.y * cs - (1 - e) * cs * 3 - lift + c.oy;
      const sz = cs * 1.2 * (1 + c.lift * .1);
      // after the reveal a brick shows only near the pointer, or while it is flying loose
      const loose = c.ox || c.oy ? 1 : 0, a = e * Math.max(1 - rv, Math.min(1, c.lift * 1.6), loose);
      if (a < .02) continue;
      g.globalAlpha = a;
      if (c.lift > .05) { g.fillStyle = `rgba(0,0,0,${.25 * c.lift})`; g.fillRect(x + cs * .15, y + lift + cs * .25, cs * .8, cs * .8); }
      if (c.rot) { g.save(); g.translate(x + cs / 2, y + cs / 2); g.rotate(c.rot); g.drawImage(c.spr, -sz / 2.4, -sz / 2.4, sz, sz); g.restore(); }
      else g.drawImage(c.spr, x - c.lift * cs * .05, y - c.lift * cs * .05, sz, sz);
      g.globalAlpha = 1;
    }
  }
  function burst(px, py) {
    if (reduced) return;
    if (built) { reveal = 0; revealAt = performance.now() + 1500; }
    for (const c of cells) {
      const cx = (c.x + .5) * cs, cy = (c.y + .5) * cs, dx = cx - px, dy = cy - py, d = Math.hypot(dx, dy) + 1, f = Math.max(0, 1 - d / (W * .7));
      c.vx += dx / d * 520 * f * (.6 + Math.random() * .8); c.vy += (dy / d * 520 - 260) * f * (.6 + Math.random() * .8); c.vr += (Math.random() - .5) * 14 * f;
    }
  }
  const pt = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointermove', e => { [mx, my] = pt(e); });
  canvas.addEventListener('pointerleave', () => { mx = my = -1e4; });
  canvas.addEventListener('pointerdown', e => { const [x, y] = pt(e); burst(x, y); canvas.dispatchEvent(new Event('poke')); });
  return api;
}
