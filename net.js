/* A small neural network, written out in full. No library.
   It takes a point (x, y) and a shape number, and answers one question:
   how far is this point from the edge of the drawing?
   Loaded by the page as a script, and again as a worker that does the training. */
class Net {
  constructor({ H = 48, K = 5, w0 = 16, lr = 4e-3 } = {}) {
    Object.assign(this, { H, K, w0, lr, t: 0 });
    // name: [rows, columns]. Z layers tell each layer which shape is wanted
    const S = { W0: [H, 2], b0: [H, 1], Z0: [H, K], W1: [H, H], b1: [H, 1], Z1: [H, K], W2: [H, H], b2: [H, 1], Z2: [H, K], W3: [1, H], b3: [1, 1] };
    this.size = 0; this.at = {};
    for (const k in S) { this.at[k] = [this.size, S[k][0] * S[k][1]]; this.size += S[k][0] * S[k][1]; }
    this.p = new Float32Array(this.size); this.m = new Float32Array(this.size); this.v = new Float32Array(this.size); this.g = new Float32Array(this.size);
    this.dead = new Uint8Array(H); // neurons in the last layer that a visitor switched off
    const r = (k, a) => { const [o, n] = this.at[k]; for (let i = o; i < o + n; i++) this.p[i] = (Math.random() * 2 - 1) * a; };
    r('W0', w0); r('b0', Math.PI); r('Z0', 1); r('W1', Math.sqrt(6 / H)); r('b1', 1); r('Z1', 1); r('W2', Math.sqrt(6 / H)); r('b2', 1); r('Z2', 1); r('W3', Math.sqrt(6 / H) / 3);
  }
  part(k, from = this.p) { const [o, n] = this.at[k]; return from.subarray(o, o + n); }

  // xy: 2 per point, z: K per point, y: the right answers. One step of Adam; returns the mean squared error
  step(xy, z, y, n, rate = 1) {
    const { H, K } = this, q = this.buf?.n === n ? this.buf : (this.buf = { n, a: [0, 1, 2].map(() => new Float32Array(n * H)), c: [0, 1, 2].map(() => new Float32Array(n * H)), d: [0, 1, 2].map(() => new Float32Array(n * H)) });
    const P = k => this.part(k), G = k => this.part(k, this.g), W = [P('W0'), P('W1'), P('W2'), P('W3')], b = [P('b0'), P('b1'), P('b2'), P('b3')], Z = [P('Z0'), P('Z1'), P('Z2')];
    const gW = [G('W0'), G('W1'), G('W2'), G('W3')], gb = [G('b0'), G('b1'), G('b2'), G('b3')], gZ = [G('Z0'), G('Z1'), G('Z2')];
    this.g.fill(0); q.d.forEach(d => d.fill(0)); let loss = 0;
    for (let s = 0; s < n; s++) {
      // forward: three layers of sines
      for (let l = 0; l < 3; l++) {
        const w = W[l], inp = l ? q.a[l - 1] : xy, N = l ? H : 2, io = s * N, A = q.a[l], C = q.c[l], o = s * H;
        for (let i = 0; i < H; i++) {
          let u = b[l][i]; const r = i * N;
          for (let j = 0; j < N; j++) u += w[r + j] * inp[io + j];
          for (let j = 0; j < K; j++) { const c = z[s * K + j]; if (c) u += Z[l][i * K + j] * c; }
          if (l === 2 && this.dead[i]) { A[o + i] = C[o + i] = 0; } else { A[o + i] = Math.sin(u); C[o + i] = Math.cos(u); }
        }
      }
      let out = b[3][0]; const a2 = q.a[2], o = s * H;
      for (let i = 0; i < H; i++) out += W[3][i] * a2[o + i];
      // backward
      const e = out - y[s]; loss += e * e; const de = 2 * e / n;
      gb[3][0] += de;
      for (let i = 0; i < H; i++) { gW[3][i] += de * a2[o + i]; q.d[2][o + i] = de * W[3][i] * q.c[2][o + i]; }
      for (let l = 2; l >= 0; l--) {
        const D = q.d[l], inp = l ? q.a[l - 1] : xy, N = l ? H : 2, io = s * N, back = l ? q.d[l - 1] : null;
        for (let i = 0; i < H; i++) {
          const d = D[o + i]; if (!d) continue; const r = i * N, w = W[l], gw = gW[l];
          gb[l][i] += d;
          for (let j = 0; j < K; j++) { const c = z[s * K + j]; if (c) gZ[l][i * K + j] += d * c; }
          if (back) for (let j = 0; j < N; j++) { gw[r + j] += d * inp[io + j]; back[io + j] += d * w[r + j]; }
          else for (let j = 0; j < N; j++) gw[r + j] += d * inp[io + j];
        }
        if (back) for (let j = 0; j < H; j++) back[o + j] *= q.c[l - 1][o + j];
      }
    }
    this.t++; const c1 = 1 - .9 ** this.t, c2 = 1 - .99 ** this.t, { p, g, m, v } = this, first = this.at.W0[1];
    for (let i = 0; i < p.length; i++) {
      m[i] = .9 * m[i] + .1 * g[i]; v[i] = .99 * v[i] + .01 * g[i] * g[i];
      p[i] -= this.lr * rate * (i < first ? this.w0 / 4 : 1) * (m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8);
    }
    return loss / n;
  }

  // answer for one point; pass `seen` to also get what each last-layer neuron says
  ask(x, y, z, seen) {
    const { H, K } = this; let inp = [x, y];
    for (let l = 0; l < 3; l++) {
      const w = this.part('W' + l), b = this.part('b' + l), Z = this.part('Z' + l), N = inp.length, a = new Float32Array(H);
      for (let i = 0; i < H; i++) { let u = b[i]; for (let j = 0; j < N; j++) u += w[i * N + j] * inp[j]; for (let j = 0; j < K; j++) u += Z[i * K + j] * z[j]; a[i] = l === 2 && this.dead[i] ? 0 : Math.sin(u); }
      inp = a;
    }
    seen?.set(inp); const w = this.part('W3'); let o = this.part('b3')[0]; for (let i = 0; i < H; i++) o += w[i] * inp[i]; return o;
  }

  hurt(share) { for (let i = 0; i < this.size; i++) if (Math.random() < share) this.p[i] += (Math.random() * 2 - 1) * (i < this.at.W0[1] ? this.w0 * .5 : .9); this.calm(); }
  calm() { this.m.fill(0); this.v.fill(0); this.t = 0; }
}

/* The teacher: keeps the target drawings and trains until the picture is right */
class Trainer {
  constructor(o) { this.net = new Net(o); this.focus = 0; this.steps = 0; this.since = 0; this.err = 1; this.right = .5; }
  // grids: one Float32Array per shape, holding squashed distances; gw x gh points over [-A, A] x [-1, 1]
  teach(k, grid, gw, gh, A) {
    this.t = this.t || []; const near = []; for (let i = 0; i < grid.length; i++) if (Math.abs(grid[i]) < .22) near.push(i);
    this.t[k] = { grid, gw, gh, A, near }; this.wake();
  }
  wake() { this.since = 0; this.err = 1; }
  get idle() { return !this.t || this.since > 9000 || this.since > 2500 && this.err < 6e-4; }
  once(n = 192) {
    const K = this.net.K, xy = this.xy = this.xy || new Float32Array(n * 2), z = this.z = this.z || new Float32Array(n * K), y = this.y = this.y || new Float32Array(n);
    z.fill(0);
    const early = this.since < 3000 ? .8 : .45; // most of the practice goes on the shape being looked at
    for (let s = 0; s < n; s++) {
      const k = !this.t[this.focus] || Math.random() > early ? Math.random() * this.t.length | 0 : this.focus, T = this.t[k]; if (!T) { s--; continue; }
      const i = s % 2 && T.near.length ? T.near[Math.random() * T.near.length | 0] : Math.random() * T.grid.length | 0;
      xy[s * 2] = ((i % T.gw + .5) / T.gw * 2 - 1) * T.A; xy[s * 2 + 1] = 1 - ((i / T.gw | 0) + .5) / T.gh * 2; z[s * K + k] = 1; y[s] = T.grid[i];
    }
    const e = this.net.step(xy, z, y, n, Math.max(.12, 1 / (1 + this.since / 900)));
    this.err += (e - this.err) * .03; this.steps++; this.since++;
  }
  score(n = 300) { const T = this.t?.[this.focus]; if (!T) return 0; const z = new Float32Array(this.net.K); z[this.focus] = 1; let ok = 0; for (let s = 0; s < n; s++) { const i = Math.random() * T.grid.length | 0; ok += (this.net.ask(((i % T.gw + .5) / T.gw * 2 - 1) * T.A, 1 - ((i / T.gw | 0) + .5) / T.gh * 2, z) > 0) === (T.grid[i] > 0); } return ok / n; }
  // messages from the page
  hear({ do: what, ...o }) {
    const N = this.net;
    if (what === 'teach') this.teach(o.k, o.grid, o.gw, o.gh, o.A);
    if (what === 'focus' && o.k !== this.focus) { this.focus = o.k; if (this.err > 1e-3) this.since = Math.min(this.since, 300); }
    if (what === 'hurt') { N.hurt(o.share); this.wake(); }
    if (what === 'kill') { N.dead[o.i] = N.dead[o.i] ? 0 : 1; N.calm(); this.wake(); }
    if (what === 'forget') { const f = new Net(N); N.p.set(f.p); N.dead.fill(0); N.calm(); this.steps = 0; this.wake(); }
  }
  report() { this.right = this.score(); return { p: this.net.p.slice(), dead: this.net.dead.slice(), steps: this.steps, right: this.right, idle: this.idle }; }
}

if (typeof WorkerGlobalScope !== 'undefined') {
  let T, on = true, told = false;
  onmessage = e => { if (e.data.do === 'start') { T = new Trainer(e.data.o); loop(); } else if (e.data.do === 'run') on = e.data.on; else { T.hear(e.data); told = false; } };
  const loop = () => {
    if (on && T.t && !T.idle) { const t = performance.now(); while (performance.now() - t < 34) T.once(); postMessage(T.report()); told = false; setTimeout(loop, 4); }
    else { if (T.t && !told) { told = true; postMessage(T.report()); } setTimeout(loop, 80); }
  };
}
if (typeof module !== 'undefined') module.exports = { Net, Trainer };
