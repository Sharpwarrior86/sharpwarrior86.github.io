/* The marble run. The dot of the "i" in the headline drops out of the name, rolls along the top edge of every
   section, down the shelves in the journey and through the peg board, and ends as the dot of "hi".
   Everything is measured from the page itself, so it follows the layout at any width. */
{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, NS = 'http://www.w3.org/2000/svg';
const css = getComputedStyle(document.documentElement), tone = n => css.getPropertyValue('--' + n).trim();
const run = $('run'), ball = $('ball'), skin = ball.firstElementChild, end = $('ball-end');
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
const top = el => el.getBoundingClientRect().top + scrollY;

/* the shape of each edge: how high the ground stands, from where the ball lands (u = 0) to where it leaves (u = 1) */
const ground = {
  hill: u => .14 + .86 * (1 - ease(Math.min(1, u * 1.15))) + .2 * Math.exp(-(((u - .8) / .07) ** 2)),
  wave: u => 1 - .82 * u + .12 * Math.sin(u * Math.PI * 6) * (1 - .4 * u),
  steps: u => 1 - .18 * Math.min(4, Math.floor(u * 5)) ,
  loop: u => .16 + .84 * (1 - ease(Math.min(1, u / .42))),
  slope: u => 1 - .8 * u
};
let W, H, V, E, R, slot, lane, rolls = [], track = [], spin = 0, first, last;

const svg = (y, h, inner) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 ${y} ${W} ${h}`); s.style.cssText = `top:${y}px;height:${h}px`; s.innerHTML = inner; run.append(s); return s; };
const d = p => 'M' + p.map(a => a[0].toFixed(1) + ' ' + a[1].toFixed(1)).join('L');
const lift = (p, hop = 0) => p.map((a, i) => { // the ball's centre sits one radius off the surface; it bounces a little after landing
  const b = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], x = c[0] - b[0], y = c[1] - b[1], l = Math.hypot(x, y) || 1, s = x < 0 ? -1 : 1, u = i / (p.length - 1) / .16;
  return [a[0] + s * y / l * R, a[1] - s * x / l * R - (u < 1 ? hop * (1 - u) * Math.abs(Math.sin(u * Math.PI * 2)) : 0)];
});
const roll = (path, o = {}) => { const len = [0]; for (let i = 1; i < path.length; i++) len[i] = len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); const r = { path, len, all: len[len.length - 1], ya: path[0][1], yb: path[path.length - 1][1], ...o }; rolls.push(r); return r; };
const chute = (x, y0, y1, dark) => { if (y1 > y0) svg(y0, y1 - y0, `<rect x="${x - R - slot}" y="${y0}" width="${2 * (R + slot)}" height="${y1 - y0}" fill="${dark ? tone('leaf') : tone('pine')}" opacity="${dark ? .38 : .13}"/>`); };
const paint = s => { const p = s.querySelector('.paint'); if (p) { p.setAttribute('pathLength', 1); p.style.strokeDasharray = '1 1'; p.style.strokeDashoffset = 1; } return p; };

const build = () => {
  W = document.documentElement.clientWidth; V = innerHeight; run.textContent = ''; rolls = []; run.style.height = 0;
  H = document.documentElement.scrollHeight; run.style.height = H + 'px';
  R = W < 720 ? 10 : W < 1100 ? 17 : 23; E = clamp(W * .1, 56, 150);
  const g = parseFloat(getComputedStyle($('projects')).paddingLeft); slot = W < 720 ? 2 : 5; lane = clamp(g / 2, R + 1, 56);
  const side = l => l ? lane : W - lane, plain = document.documentElement.classList.contains('plain');
  first = !plain && window.dotAt?.('top') || null; last = !plain && window.dotAt?.('contact') || null;
  let x = first ? clamp(first.x, lane, W * .7) : side(true), left = true, from = null; // from: where the current chute starts
  const drop = (x, y) => { if (from) { chute(from.x, from.y, y, from.dark); from = null; } };

  for (const el of document.querySelectorAll('[data-edge]')) {
    if (!el.offsetHeight) continue;
    const y0 = top(el), kind = el.dataset.edge, col = tone(el.dataset.ground), dark = el.dataset.ground === 'pine';
    if (kind === 'funnel') {
      const f = a => y0 - E * (.04 + .92 * Math.min(1, Math.abs(a / W * 2 - 1))), n = 70, xe = W / 2, pts = Array.from({ length: n + 1 }, (_, i) => { const a = lerp(x, xe, i / n); return [a, f(a)]; });
      const s = svg(y0 - E, E + 2, `<path fill="${col}" d="M0 ${y0 + 2}L0 ${f(0)}L${W / 2 - R - 5} ${f(W / 2 - R - 5)}V${y0 + 2}ZM${W} ${y0 + 2}V${f(W)}L${W / 2 + R + 5} ${f(W / 2 + R + 5)}V${y0 + 2}Z"/><path class="paint" d="${d(pts.slice(0, -2))}"/>`);
      drop(x, pts[0][1]); roll(lift(pts, 22), { paint: paint(s) }); x = xe;
      const board = window.galton?.route(); // through the pegs, one hop at a time
      if (board) { const last = board[board.length - 1]; roll(board, { ya: board[0][1] + V * .04, yb: last[1] - V * .06, hops: true });
        if (W > 900) from = { x, y: top($('chaos')), dark: true };
        else { const y1 = top($('chaos')) - 26, a = [x - 40, y1 - 12], b = [W - lane * 2 - R, y1]; const p = Array.from({ length: 21 }, (_, i) => [lerp(x, b[0], i / 20), lerp(lerp(a[1], b[1], 40 / (b[0] - a[0])), b[1], i / 20)]); const s = svg(y1 - 20, 40, `<path fill="${tone('pine')}" d="M${a}L${b}l0 8L${a[0]} ${a[1] + 8}Z"/><path class="paint" d="${d(p)}"/>`); roll(lift(p, 8), { paint: paint(s) }); left = false; x = W - lane; from = { x, y: top($('chaos')), dark: false }; } }
      continue;
    }
    const mid = Math.abs(x - W / 2) < 2, dir = mid || x < W / 2 || el.id === 'projects' ? 1 : -1, xe = dir > 0 ? W - lane : lane, x0 = mid || el.id === 'projects' ? lane : x, F = ground[kind], edge = xe - dir * (R + slot);
    const uu = a => clamp((a - x0) / (xe - x0), 0, 1), f = a => y0 - E * F(uu(a)), wall = dir > 0 ? 0 : W, n = 160;
    const all = Array.from({ length: n + 1 }, (_, i) => { const a = lerp(wall, edge, i / n); return [a, f(a)]; });
    let line; // what the ball follows
    if (kind === 'steps') { line = []; const w = Math.abs(xe - x0) / 5; for (let i = 0; i <= n; i++) { const a = lerp(x, xe, i / n), u = uu(a), k = Math.min(4, Math.floor(u * 5)), v = (u * 5 - k) * w / Math.min(w, R * 5); line.push([a, f(a) - (k && v < 1 ? E * .18 * (1 - v * v) + R * .5 * 4 * v * (1 - v) : 0)]); } }
    else line = Array.from({ length: n + 1 }, (_, i) => { const a = lerp(x, xe - dir * R, i / n); return [a, f(a)]; });
    let path = lift(line, kind === 'steps' ? 0 : 24), extra = '';
    if (kind === 'steps') path = line.map(a => [a[0], a[1] - R]);
    if (kind === 'loop') { // a full loop: in at the bottom, round the inside, out again
      const Q = Math.max(R * 2.7, E * .56), cx = lerp(x0, xe, .66), cy = f(cx) - Q, i = path.findIndex(a => dir > 0 ? a[0] >= cx : a[0] <= cx), ring = []; for (let k = 0; k <= 60; k++) { const a = Math.PI / 2 - dir * k / 60 * Math.PI * 2; ring.push([cx + Math.cos(a) * (Q - R), cy + Math.sin(a) * (Q - R)]); }
      path.splice(i, 0, ...ring); extra = `<circle cx="${cx}" cy="${cy}" r="${Q + 6}" fill="none" stroke="${col}" stroke-width="12"/><path class="paint loop" d="${d(Array.from({ length: 61 }, (_, k) => { const a = Math.PI / 2 - dir * k / 60 * Math.PI * 2; return [cx + Math.cos(a) * (Q + 3), cy + Math.sin(a) * (Q + 3)]; }))}"/>`;
    }
    const high = E * 1.3 + (kind === 'loop' ? E * 1.4 + R * 6 : 0), s = svg(y0 - high, high + 2, `<path fill="${col}" d="M${wall} ${y0 + 2}L${d(all).slice(1)}V${y0 + 2}Z"/>${extra}<path class="paint main" d="${d(all.filter(a => dir > 0 ? a[0] >= x - 1 : a[0] <= x + 1))}"/>`);
    const paints = [...s.querySelectorAll('.paint')].map(p => (p.setAttribute('pathLength', 1), p.style.strokeDasharray = '1 1', p.style.strokeDashoffset = 1, p)), main = paints.find(p => p.classList.contains('main')), loop = paints.find(p => p.classList.contains('loop'));
    drop(x, line[0][1]); roll(path, { paint: main, loop, at: kind === 'loop' ? .66 : 0 }); x = xe; left = dir < 0; from = { x, y: y0, dark };

    if (el.id === 'path') { // the shelves: one for every step of the journey
      from = null; const li = [...document.querySelectorAll('#steps li')], tilt = Math.min(34, W * .022), th = W < 720 ? 8 : 14;
      li.forEach((e, i) => { const b = top(e) + e.offsetHeight - th - tilt - 4, l = left, a0 = l ? 0 : W, a1 = l ? W - lane - R - 6 : lane + R + 6, xs = side(l), y = a => b + tilt * (a - a0) / (a1 - a0), p = Array.from({ length: 41 }, (_, k) => { const a = lerp(xs, a1, k / 40); return [a, y(a)]; }), later = e.classList.contains('later');
        const s = svg(b - 6, tilt + th + 12, `<path ${later ? `fill="none" stroke="${tone('pine')}" stroke-width="2" stroke-dasharray="10 8"` : `fill="${tone('pine')}"`} d="M${a0} ${b}L${a1} ${b + tilt}v${th}L${a0} ${b + th}Z"/><path class="paint" d="${d(p)}"/>`);
        roll(lift(p, 9), { paint: paint(s), li: e }); left = !l; x = side(left); });
    }
  }
  /* the last jump, off a small ledge and up onto the "i" of hi */
  if (last) { const l = x < W / 2, y = last.y + last.r * (W < 720 ? 3.4 : 2.2), xs = side(l), a = l ? 0 : W, reach = R * (W < 720 ? .8 : 2.4), b = l ? xs + reach : xs - reach, s = svg(y - 10, 40, `<path fill="${tone('pink')}" d="M${a} ${y}H${b}v12H${a}Z"/><path class="paint" d="M${xs} ${y}H${b}"/>`); drop(x, y); roll(Array.from({ length: 12 }, (_, i) => [lerp(xs, b, i / 11), y - R]), { paint: paint(s) }); }

  /* which part of the scroll belongs to which part of the run. The ball stays near the middle of the screen */
  track = []; let s = 0; const most = H - V;
  rolls.forEach((r, i) => { const p = rolls[i - 1], n = rolls[i + 1], room = Math.min(p ? r.ya - p.yb : 1e9, n ? n.ya - r.yb : 1e9), w = clamp(room * .7, 24, V * .36); r.s0 = Math.max(r.ya - V * .5 - w / 2, s + 12); r.s1 = Math.max(r.yb - V * .5 + w / 2, r.s0 + 24); s = r.s1; });
  const stop = last ? Math.min(most - 2, Math.max(last.y - V * .4, 0)) : most, tail = rolls[rolls.length - 1];
  if (last && tail.s1 > stop - V * .22) { const over = tail.s1 - (stop - V * .22); tail.s1 -= over; tail.s0 -= over; const p = rolls[rolls.length - 2]; if (p.s1 > tail.s0 - 40) { const k = p.s1 - tail.s0 + 40; p.s1 -= k; p.s0 -= k; } }
  const a = first ? [first.x, first.y] : rolls[0].path[0];
  rolls.forEach((r, i) => { const q = i ? rolls[i - 1].path.at(-1) : a; track.push({ s0: i ? rolls[i - 1].s1 : 0, s1: r.s0, a: q, b: r.path[0], big: i ? 0 : first?.r }, r); });
  if (last) track.push({ s0: tail.s1, s1: stop, a: tail.path.at(-1), b: [last.x, last.y], up: V * .16, grow: last.r });
  if (last) { end.style.cssText = `left:${last.x}px;top:${last.y}px;--r:${last.r}px`; }
  now = -1; wake();
};

const at = s => { // where the ball is for this much scrolling
  if (!track.length) return null; let t = track.find(t => s < t.s1) || track[track.length - 1]; const u = clamp((s - t.s0) / (t.s1 - t.s0 || 1), 0, 1);
  if (t.path) { const g = u * t.all; let i = 1; while (i < t.len.length - 1 && t.len[i] < g) i++; const k = clamp((g - t.len[i - 1]) / (t.len[i] - t.len[i - 1] || 1), 0, 1), a = t.path[i - 1], b = t.path[i]; return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), r: R, t, u }; }
  const dy = t.b[1] - t.a[1]; // falling: slow to start, then faster
  return { x: lerp(t.a[0], t.b[0], t.up ? u : Math.min(1, u * 1.6)), y: lerp(t.a[1], t.b[1], u) - 4 * u * (1 - u) * (t.up || Math.min(V * .14, Math.abs(dy) * .16)), r: t.big ? lerp(t.big, R, ease(u)) : t.grow ? lerp(R, t.grow, ease(u)) : R, t, u };
};
let now = -1, going = false, was = 0, px, born = 0;
const color = s => track.forEach(t => { if (!t.path) return; const u = clamp((s - t.s0) / (t.s1 - t.s0), 0, 1);
  if (t.loop) { const x0 = t.path[0][0], span = t.path.at(-1)[0] - x0, p = at(clamp(s, t.s0, t.s1 - .01)), q = 2 * Math.PI, i = t.path.length; const ringStart = t.len[t.path.findIndex((a, k) => k && Math.abs(a[0] - t.path[k - 1][0]) < Math.abs(span) / 300 && t.len[k] > t.all * .2)] ?? 0; t.paint.style.strokeDashoffset = 1 - clamp((p.x - x0) / span, 0, 1); const g = u * t.all, whole = t.all - Math.abs(span) * 1.02; t.loop.style.strokeDashoffset = 1 - clamp((g - ringStart) / whole, 0, 1); }
  else if (t.paint) t.paint.style.strokeDashoffset = 1 - u;
  t.li?.classList.toggle('past', u > .02); });
const frame = time => {
  const dt = Math.min(.05, (time - was) / 1000 || .016); was = time; const goal = clamp(scrollY, 0, H); if (now < 0) now = goal;
  if (Math.abs(goal - now) > V * 2.5) now = goal - Math.sign(goal - now) * V * 1.2;
  now += (goal - now) * (1 - Math.exp(-dt * 8)); if (Math.abs(goal - now) < .15) now = goal;
  const p = at(now); if (!p) { going = false; return; }
  let y = p.y, intro = 1; if (born) { intro = clamp((time - born) / 1100, 0, 1); const k = intro < .5 ? (intro / .5) ** 2 : 1 - (intro < .8 ? .16 * (1 - ((intro - .65) / .15) ** 2) : .04 * (1 - ((intro - .9) / .1) ** 2)); if (intro < 1) y = lerp(-p.r * 2, p.y, k); else born = 0; }
  if (px !== undefined) spin += (p.x - px) / p.r * 57.3; px = p.x;
  ball.style.transform = `translate(${p.x}px,${y}px) scale(${p.r / 50})`; skin.style.transform = `rotate(${spin % 360}deg)`; ball.style.opacity = 1; color(now);
  if (now !== goal || intro < 1) requestAnimationFrame(frame); else going = false;
};
const wake = () => { if (going || calm) return; going = true; was = performance.now(); requestAnimationFrame(frame); };
if (calm) { ball.hidden = false; }
let wait, entered = false; const later = () => { clearTimeout(wait); wait = setTimeout(() => { build(); if (calm) { ball.style.transition = 'none'; if (first) { ball.style.transform = `translate(${first.x}px,${first.y}px) scale(${first.r / 50})`; ball.style.opacity = 1; } end.style.opacity = last ? 1 : 0; } }, 120); };
addEventListener('dots', () => { if (!entered && !calm && scrollY < 40) born = performance.now() + 150; entered = true; clearTimeout(wait); later(); });
addEventListener('scroll', wake, { passive: true }); new ResizeObserver(later).observe(document.querySelector('main')); addEventListener('resize', later); document.fonts.ready.then(later);
if (document.documentElement.classList.contains('plain')) later();
}
