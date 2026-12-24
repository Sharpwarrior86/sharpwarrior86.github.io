/* Two real simulations: balls that land on whatever the network has drawn, and double pendulums. */
{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const css = getComputedStyle(document.documentElement), tone = n => css.getPropertyValue('--' + n).trim(), q = Math.min(devicePixelRatio || 1, 2);

/* ── Gravity ──
   The network answers "how far is this point from the edge?", which is just what a collision needs.
   So the balls bounce off the model itself. Scramble it and the ground goes with it. */
{
  const cv = $('balls'), x = cv.getContext('2d'), top = $('top'), btn = $('gravity'), cols = ['hot', 'pale', 'mist'].map(tone);
  let B = [], g = 0, queue = 0, on = false, seen = true, W, H, r, mx = -999, my = -999, quiet = 0;
  const size = () => { const h = top.querySelector('.hole').getBoundingClientRect(), t = top.getBoundingClientRect(); W = t.width; H = h.bottom - t.top + 8; r = W < 720 ? 4.5 : 7; cv.style.height = H + 'px'; cv.width = W * q; cv.height = H * q; };
  const depth = (a, b) => { const P = window.probe; if (!P) return -1; const i = a / P.W * P.w | 0, j = (1 - b / P.V) * P.h | 0; return i < 0 || j < 0 || i >= P.w || j >= P.h ? -99 : P.data[(j * P.w + i) * 4] * P.V / 2; };
  const step = () => {
    const off = top.getBoundingClientRect().top, cell = r * 2.05, grid = new Map(); let moved = 0;
    for (let k = 0; k < 9 && queue > 0; k++, queue--) B.push({ x: W * (.06 + .88 * Math.random()), y: g > 0 ? -r - Math.random() * 60 : H + r + Math.random() * 60, u: (Math.random() - .5) * 2, v: 0, c: B.length % 3 });
    for (const b of B) { b.v += g * .16; b.u *= .999; const s = Math.hypot(b.u, b.v), m = r * 1.3; if (s > m) { b.u *= m / s; b.v *= m / s; } b.px = b.x; b.py = b.y; b.x += b.u; b.y += b.v; const k = (b.x / cell | 0) + ',' + (b.y / cell | 0); (grid.get(k) || grid.set(k, []).get(k)).push(b); }
    for (let pass = 0; pass < 3; pass++) for (const b of B) {
      const ci = b.x / cell | 0, cj = b.y / cell | 0;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of grid.get((ci + i) + ',' + (cj + j)) || []) { if (o === b) continue; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || .01; if (d < r * 2) { const p = (r * 2 - d) / d * .25; b.x += dx * p; b.y += dy * p; o.x -= dx * p; o.y -= dy * p; } }
      const d = depth(b.x, b.y + off) + r; // the network's own answer, and its slope for the direction out
      if (d > 0) { const e = 3; let nx = depth(b.x - e, b.y + off) - depth(b.x + e, b.y + off), ny = depth(b.x, b.y - e + off) - depth(b.x, b.y + e + off); const l = Math.hypot(nx, ny); if (l > .01) { const p = Math.min(d, r * .9) / l; b.x += nx * p; b.y += ny * p; } }
      const hx = b.x - mx, hy = b.y + off - my, h = Math.hypot(hx, hy) || 1, R = 34 + r; if (h < R) { b.x += hx / h * (R - h); b.y += hy / h * (R - h); }
      b.x = Math.min(W - r, Math.max(r, b.x)); if (g > 0) b.y = Math.min(H - r, b.y); else b.y = Math.max(r + 2, b.y);
    }
    for (const b of B) { const u = b.x - b.px, v = b.y - b.py; b.u = u * .985; b.v = v * .985; moved = Math.max(moved, Math.abs(u) + Math.abs(v)); }
    return moved;
  };
  const draw = () => { x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H); cols.forEach((c, i) => { x.fillStyle = c; x.beginPath(); for (const b of B) if (b.c === i) { x.moveTo(b.x + r, b.y); x.arc(b.x, b.y, r, 0, 7); } x.fill(); }); };
  const frame = () => { if (!on || !seen) return; requestAnimationFrame(frame); if (!window.probe) return; step(); step(); draw(); };
  btn.onclick = () => {
    if (!on) { on = window.wantProbe = true; window.repaint?.(); size(); g = 1; queue = W < 720 ? 260 : 620; btn.textContent = 'Flip gravity'; $('sweep').hidden = false; frame(); }
    else g = -g;
  };
  $('sweep').onclick = () => { B = []; queue = 0; on = window.wantProbe = false; draw(); btn.textContent = 'Turn on gravity'; $('sweep').hidden = true; };
  new IntersectionObserver(e => { const was = seen; seen = e[0].isIntersecting; if (seen && !was) frame(); }).observe(top);
  let last = innerWidth; addEventListener('resize', () => { if (on && innerWidth !== last) { last = innerWidth; size(); } });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });
}

/* ── Double pendulums ──
   Sixty of them, released a hair apart. Equal arms and weights, exact equations, fourth-order Runge-Kutta. */
{
  const cv = $('swing'), x = cv.getContext('2d'), N = 60, G = 9.81, L = 1, apart = .01 * Math.PI / 180, ink = tone('pine'), pale = tone('pale');
  const f = ([a, b, u, v]) => { const d = a - b, s = Math.sin(d), c = Math.cos(d), k = 3 - Math.cos(2 * d); return [u, v, (-3 * G * Math.sin(a) - G * Math.sin(a - 2 * b) - 2 * s * (v * v * L + u * u * L * c)) / (L * k), 2 * s * (2 * u * u * L + 2 * G * Math.cos(a) + v * v * L * c) / (L * k)]; };
  const rk = (s, h) => { const A = f(s), B = f(s.map((v, i) => v + A[i] * h / 2)), C = f(s.map((v, i) => v + B[i] * h / 2)), D = f(s.map((v, i) => v + C[i] * h)); return s.map((v, i) => v + h / 6 * (A[i] + 2 * B[i] + 2 * C[i] + D[i])); };
  let P, t, on = false, held = false, W, H, K, ox, oy, next = 0;
  const mixed = (i => { const h = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)), a = h(ink), b = h(pale); return `rgb(${a.map((v, k) => v + (b[k] - v) * i / (N - 1) | 0)})`; }), shade = Array.from({ length: N }, (_, i) => mixed(i));
  const drop = (a = 2.2, b = 2.45) => { t = 0; P = shade.map((_, i) => ({ s: [a + apart * i / (N - 1), b, 0, 0], tail: [] })); };
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * q; cv.height = H * q; ox = W < 900 ? W / 2 : W * .68; oy = H * (W < 900 ? .45 : .5); K = Math.min(W < 900 ? W / 2 - 14 : W * .3, H * .46) / 2; };
  const ends = s => { const a = ox + Math.sin(s[0]) * K, b = oy + Math.cos(s[0]) * K; return [a, b, a + Math.sin(s[1]) * K, b + Math.cos(s[1]) * K]; };
  const move = dt => { for (const p of P) { for (let i = 0; i < 4; i++) p.s = rk(p.s, dt / 4); p.tail.push(ends(p.s).slice(2)); if (p.tail.length > 26) p.tail.shift(); } t += dt; };
  const deg = () => { let lo = 1e9, hi = -1e9; for (const p of P) { lo = Math.min(lo, p.s[1]); hi = Math.max(hi, p.s[1]); } const d = (hi - lo) * 180 / Math.PI; return d < 1 ? d.toFixed(3) + '°' : d < 360 ? Math.round(d) + '°' : (d / 360).toFixed(1) + ' full turns'; };
  const draw = () => {
    x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    P.forEach((p, i) => { x.strokeStyle = shade[i]; x.lineWidth = 1.5; x.globalAlpha = .55; x.beginPath(); p.tail.forEach(d => x.lineTo(...d)); x.stroke(); });
    x.globalAlpha = 1; P.forEach((p, i) => { const [a, b, c, d] = ends(p.s); x.strokeStyle = x.fillStyle = shade[i]; x.lineWidth = 3; x.beginPath(); x.moveTo(ox, oy); x.lineTo(a, b); x.lineTo(c, d); x.stroke(); x.beginPath(); x.arc(a, b, 5, 0, 7); x.arc(c, d, 9, 0, 7); x.fill(); });
    x.fillStyle = ink; x.beginPath(); x.arc(ox, oy, 9, 0, 7); x.fill();
  };
  const say = () => $('apart').textContent = t ? `${t.toFixed(0)} second${t.toFixed(0) === '1' ? '' : 's'} in, the tips are ${deg()} apart` : 'Let go to release them';
  const frame = () => { if (!on) return; requestAnimationFrame(frame); if (held || t > 75) return; move(1 / 60); draw(); if (performance.now() > next) { next = performance.now() + 250; say(); } };
  const still = () => { while (t < 14) move(1 / 60); draw(); say(); };
  size(); drop(); draw();
  new ResizeObserver(() => { size(); P.forEach(p => p.tail = []); draw(); }).observe(cv);
  new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !on) { on = true; if (calm) still(); else frame(); } else if (!v) on = false; }, { threshold: .25 }).observe(cv);
  $('again2').onclick = () => { drop(1.6 + Math.random() * 1.4, 1.6 + Math.random() * 1.6); if (calm) still(); };
  const aim = e => { const b = cv.getBoundingClientRect(), dx = e.clientX - b.left - ox, dy = e.clientY - b.top - oy, d = Math.min(1.98 * K, Math.max(20, Math.hypot(dx, dy))), a = Math.atan2(dx, dy), w = Math.acos(d / (2 * K)); drop(a - w, a + w); draw(); say(); };
  cv.addEventListener('pointerdown', e => { const b = cv.getBoundingClientRect(); if (Math.hypot(e.clientX - b.left - ox, e.clientY - b.top - oy) > 2.3 * K) return; held = true; cv.setPointerCapture(e.pointerId); aim(e); });
  cv.addEventListener('pointermove', e => { if (held) aim(e); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { if (held) { held = false; if (calm) still(); } });
}
/* ── Two slits ──
   One electron as a wave: the time-dependent Schrödinger equation on a 240 by 140 grid.
   Where it lands is drawn at random, weighted by how much of the wave reached each point of the screen. */
{
  const cv = $('slits'), x = cv.getContext('2d'), w = 240, h = 140, S = 34, wall = 84, far = 214, dt = .2, k0 = 1.1, M = w * h;
  const im = document.createElement('canvas'); im.width = w; im.height = h; const ix = im.getContext('2d'), px = ix.createImageData(w, h), rgb = n => { const c = tone(n); return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const none = rgb('pine'), plus = rgb('pink'), minus = rgb('mist'), brick = rgb('hot'), R = new Float32Array(M), I = new Float32Array(M), open = new Uint8Array(M), damp = new Float32Array(M);
  let two = true, n = 0, flying = false, seen = false, met = new Float64Array(h), known = null, hits = [], first = true;
  const build = () => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const inWall = i >= wall && i < wall + 3, gap = Math.abs(j - (h / 2 - 13)) < 3.5 || two && Math.abs(j - (h / 2 + 13)) < 3.5; open[j * w + i] = i && j && i < w - 1 && j < h - 1 && (!inWall || gap) ? 1 : 0; const e = Math.max(0, 14 - Math.min(i, j, w - 1 - i, h - 1 - j)) / 14; damp[j * w + i] = 1 - .06 * e * e; } };
  const load = () => { n = 0; met.fill(0); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i, g = open[o] * Math.exp(-((i - 40) ** 2) / (4 * 10 ** 2) - ((j - h / 2) ** 2) / (4 * 17 ** 2)); R[o] = g * Math.cos(k0 * i); I[o] = g * Math.sin(k0 * i); } };
  const half = (A, B, s) => { for (let j = 1; j < h - 1; j++) for (let o = j * w + 1, e = o + w - 2; o < e; o++) if (open[o]) A[o] = (A[o] + s * (2 * B[o] - .5 * (B[o - 1] + B[o + 1] + B[o - w] + B[o + w]))) * damp[o]; };
  const step = () => { half(R, I, dt); half(I, R, -dt); n++; for (let j = 0; j < h; j++) { const o = j * w + far; met[j] += R[o] * R[o] + I[o] * I[o]; } };
  const land = c => { let sum = 0; for (const v of known) sum += v; for (let k = 0; k < c; k++) { let r = Math.random() * sum, j = 0; while (j < h - 1 && (r -= known[j]) > 0) j++; hits.push([Math.random(), j + Math.random()]); } if (hits.length > 6000) hits = hits.slice(-6000); };
  const draw = () => {
    for (let o = 0; o < M; o++) { const v = Math.max(-1, Math.min(1, R[o] * 2.1)), a = Math.abs(v) ** .8, c = v > 0 ? plus : minus, i = o % w, solid = i >= wall && i < wall + 3 && !open[o]; for (let q = 0; q < 3; q++) px.data[o * 4 + q] = solid ? brick[q] : none[q] + (c[q] - none[q]) * a; px.data[o * 4 + 3] = 255; }
    ix.putImageData(px, 0, 0); const W = cv.width, H = cv.height, u = W / (w - 24 + S); x.imageSmoothingEnabled = true; x.drawImage(im, 0, 0, w - 24, h, 0, 0, (w - 24) * u, H); x.fillStyle = tone('pale'); x.fillRect((w - 24) * u, 0, S * u, H); x.fillStyle = tone('hot'); x.beginPath(); const r = Math.max(1.6, u * .42); for (const [a, b] of hits) { const X = (w - 24 + 2 + a * (S - 4)) * u, Y = b / h * H; x.moveTo(X + r, Y); x.arc(X, Y, r, 0, 7); } x.fill();
  };
  const say = () => $('landed').textContent = hits.length === 1 ? '1 electron has landed' : `${hits.length.toLocaleString('en-US')} electrons have landed`;
  const done = () => { flying = false; known = met.slice(); land(1); R.fill(0); I.fill(0); draw(); say(); };
  const frame = () => { if (!flying) return; if (seen) { for (let k = 0; k < 9; k++) step(); if (n > 1300) return done(); draw(); } requestAnimationFrame(frame); };
  const fire = () => { if (flying) return; load(); if (calm) { while (n < 1300) step(); return done(); } flying = true; frame(); };
  const size = () => { cv.width = cv.clientWidth * q; cv.height = cv.clientHeight * q; draw(); };
  build(); new ResizeObserver(size).observe(cv);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && first) { first = false; fire(); } }, { threshold: .3 }).observe(cv);
  $('fire').onclick = fire;
  $('many').onclick = () => { if (!known) { flying = false; load(); while (n < 1300) step(); done(); } land(500); draw(); say(); };
  $('cover').onclick = () => { two = !two; flying = false; known = null; hits = []; build(); R.fill(0); I.fill(0); say(); $('cover').textContent = two ? 'Cover one slit' : 'Open both slits'; setTimeout(fire, 30); };
}
}
