/* A Galton board. Every ball meets a peg on each row and goes left or right by chance.
   Nobody tells them to, but together they pile up into a bell curve. */
{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, cv = $('pegs'), x = cv.getContext('2d'), q = Math.min(devicePixelRatio || 1, 2);
const css = getComputedStyle(document.documentElement), tone = n => css.getPropertyValue('--' + n).trim(), ink = tone('pine'), hot = tone('hot'), leaf = tone('leaf');
let W, H, N, dx, dy, y0, b, floor, per, air = [], bins = [], down = 0, sum = 0, queue = 0, on = false, going = false, first = true, p = .5;
const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * q; cv.height = H * q; N = W < 720 ? 8 : 12; dx = Math.min((W - 20) / (N + 1), 74); b = W < 720 ? 3 : 4.5; dy = (H * (W < 720 ? .56 : .6)) / N; y0 = dy * .8; floor = H - 2; per = Math.max(3, Math.floor((dx - 5) / (b * 2))); };
const peg = (r, k) => [W / 2 + (k - r / 2) * dx, y0 + r * dy], clear = () => { air = []; bins = Array.from({ length: N + 1 }, () => 0); down = sum = queue = 0; };
const add = () => { const way = [0]; for (let r = 0; r < N; r++) way.push(way[r] + (Math.random() < p ? 1 : 0)); air.push({ way, t: 0, v: .08 + Math.random() * .02 }); };
const land = a => { const k = a.way[N]; bins[k]++; down++; sum += k; };
const spot = a => { const r = Math.floor(a.t), u = a.t - r; if (r >= N) { const [X] = peg(N, a.way[N]), Y = y0 + N * dy - 8; return [X, Y + (floor - Y) * u * u]; } const [X, Y] = peg(r, a.way[r]), [X2, Y2] = peg(r + 1, a.way[r + 1]); return [X + (X2 - X) * u, Y - 6 - b + (Y2 - Y) * (1.7 * u * u - .7 * u)]; };
const step = () => { for (let k = 0; k < 3 && queue > 0; k++, queue--) add(); air = air.filter(a => { a.t += a.v * (a.t >= N ? .9 : 1); if (a.t < N + 1) return true; land(a); return false; }); };
const draw = () => {
  x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H); const top = y0 + N * dy;
  x.fillStyle = ink; x.beginPath(); for (let r = 0; r < N; r++) for (let k = 0; k <= r; k++) { const [a, c] = peg(r, k); x.moveTo(a + 6, c); x.arc(a, c, W < 720 ? 3.5 : 6, 0, 7); } x.fill();
  for (let k = 0; k <= N + 1; k++) x.fillRect(W / 2 + (k - (N + 1) / 2) * dx - 1.5, top, 3, H - top); x.fillRect(W / 2 - (N + 1) / 2 * dx, H - 3, (N + 1) * dx, 3);
  x.fillStyle = hot; x.beginPath(); bins.forEach((n, k) => { const l = W / 2 + (k - N / 2) * dx - per * b; for (let i = 0; i < n; i++) { const a = l + (i % per * 2 + 1) * b, c = floor - 2 - b - Math.floor(i / per) * b * 1.9; x.moveTo(a + b * .92, c); x.arc(a, c, b * .92, 0, 7); } });
  for (const a of air) { const [c, e] = spot(a); x.moveTo(c + b, e); x.arc(c, e, b, 0, 7); } x.fill();
  if (down > 20) { const m = N * p, s2 = N * p * (1 - p); x.strokeStyle = ink; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= 120; i++) { const k = -.5 + i / 120 * (N + 1), h = down * Math.exp(-((k - m) ** 2) / (2 * s2)) / Math.sqrt(2 * Math.PI * s2); x.lineTo(W / 2 + (k - N / 2) * dx, floor - 2 - h / per * b * 1.9); } x.stroke(); }
};
const say = () => { $('bell').textContent = down ? `${down} balls down. They went right ${(sum / down).toFixed(2)} times out of ${N} on average. The maths says ${(N * p).toFixed(2)}.` : air.length || queue ? `${air.length + queue} balls on their way` : `${N} rows of pegs, ready`; };
const frame = () => { if (!on || !queue && !air.length) { going = false; draw(); say(); return; } requestAnimationFrame(frame); step(); draw(); say(); };
const go = () => { if (calm) { while (queue || air.length) step(); draw(); say(); } else if (!going) { going = true; frame(); } };
const pour = () => { const most = W < 720 ? 320 : 600, n = W < 720 ? 160 : 300; if (down + air.length + queue >= most) clear(); queue += n; go(); };
size(); clear(); draw(); say();
let w = W; new ResizeObserver(() => { if (cv.clientWidth === w) return; w = cv.clientWidth; size(); clear(); draw(); say(); }).observe(cv);
new IntersectionObserver(e => { on = e[0].isIntersecting; if (on && first) { first = false; pour(); } else if (on && (queue || air.length)) go(); }, { threshold: .35 }).observe(cv);
$('pour').onclick = pour; $('lean').oninput = e => { p = e.target.value / 100; $('odds').textContent = e.target.value + '%'; const n = down + air.length + queue; clear(); queue = n || 200; go(); };
window.galton = { route() { // the big ball's own way through, in page coordinates
  const t = cv.getBoundingClientRect(), X = t.left, Y = t.top + scrollY, way = [0], go = [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0]; for (let r = 0; r < N; r++) way.push(way[r] + go[r]); const out = [];
  for (let r = 0; r < N; r++) for (let i = 0; i < 10; i++) { const [a, c] = spot({ way, t: r + i / 10 }); out.push([X + a, Y + c - (W < 720 ? 8 : 18)]); }
  const [a] = peg(N, way[N]); out.push([X + a, Y + H * .8]); return out; } };
}
