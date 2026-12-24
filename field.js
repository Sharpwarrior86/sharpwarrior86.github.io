/* Paints the network. The graphics card runs it once per pixel, so what you see is the model itself, not a picture of it. */
{
const $ = id => document.getElementById(id), C = window.CONTENT, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const css = getComputedStyle(document.documentElement), rgb = n => { const h = css.getPropertyValue('--' + n).trim().slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const cv = $('field'), H = 48, K = 5;
const start = async () => {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw Error('no WebGL2');

  /* ── two passes: run the network at low resolution, then draw crisp edges and contour lines from its answer ── */
  const vs = '#version 300 es\nin vec2 q;out vec2 uv;void main(){uv=q*.5+.5;gl_Position=vec4(q,0,1);}';
  const R = H / 4, think = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 uv;out vec4 o;uniform sampler2D W;uniform vec4 b0[${R}],b1[${R}],b2[${R}],w3[${R}];uniform vec4 cam;uniform float A,b3,asp;
void main(){vec2 p=((uv*2.-1.)*vec2(asp,1.)-cam.xy)/cam.z,e=vec2(A,1.),c=clamp(p,-e,e);vec4 a[${R}],h[${R}];
for(int i=0;i<${R};i++){vec4 x=texelFetch(W,ivec2(0,i),0),y=texelFetch(W,ivec2(1,i),0);a[i]=sin(x*c.x+y*c.y+b0[i]);}
for(int i=0;i<${R};i++){vec4 s=b1[i];for(int j=0;j<${R};j++){int k=2+j*4;s+=texelFetch(W,ivec2(k,i),0)*a[j].x+texelFetch(W,ivec2(k+1,i),0)*a[j].y+texelFetch(W,ivec2(k+2,i),0)*a[j].z+texelFetch(W,ivec2(k+3,i),0)*a[j].w;}h[i]=sin(s);}
float r=b3;
for(int i=0;i<${R};i++){vec4 s=b2[i];for(int j=0;j<${R};j++){int k=${2 + H}+j*4;s+=texelFetch(W,ivec2(k,i),0)*h[j].x+texelFetch(W,ivec2(k+1,i),0)*h[j].y+texelFetch(W,ivec2(k+2,i),0)*h[j].z+texelFetch(W,ivec2(k+3,i),0)*h[j].w;}r+=dot(sin(s),w3[i]);}
r=clamp(r,-.93,.93);float d=.25*r/(1.-abs(r));o=vec4((d-length(p-c))*cam.z);}`;
  const ink = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D F;uniform vec2 px;uniform vec3 dot_,bg,line,fg,deep;uniform float asp;
float cub(vec2 u){vec2 s=vec2(textureSize(F,0)),t=u*s-.5,f=fract(t);t=(floor(t)+.5);f=f*f*(3.-2.*f);return texture(F,(t+f)/s).r;}
void main(){vec2 p=(uv*2.-1.)*vec2(asp,1.);float d=mix(texture(F,uv).r,cub(uv),.5);
float m=dot_.z-length(p-dot_.xy),k=.12,h=max(k-abs(d-m),0.)/k;if(dot_.z>0.)d=max(d,m)+h*h*k*.25;
float w=2./px.y;vec3 c=bg;
float g=-d/.055,l=abs(fract(g)-.5),fw=max(fwidth(g),1e-4);if(d<0.)c=mix(bg,line,(1.-smoothstep(0.,1.4,(.5-l)/fw))*exp(d*1.1)*.95*(1.-smoothstep(.25,.6,fw)));
float n=d/.03,ln=abs(fract(n)-.5),fn=max(fwidth(n),1e-4);vec3 f=mix(fg,deep,(1.-smoothstep(0.,1.2,(.5-ln)/fn))*.55*step(.02,d)*(1.-smoothstep(.25,.6,fn)));
float aa=clamp(fwidth(d),w*.3,w*1.5);c=mix(c,f,smoothstep(-aa,aa,d));o=vec4(c,1.);}`;
  const prog = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); const u = {}; return { p, u: n => u[n] ??= gl.getUniformLocation(p, n) }; };
  const P1 = prog(think), P2 = prog(ink), tex = f => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const wt = tex(gl.NEAREST), ft = tex(gl.LINEAR), fb = gl.createFramebuffer(), cols = 2 + H * 2, pack = new Float32Array(cols * R * 4);

  /* ── the network: trained in a worker, so the page never waits for it ── */
  const net = new Net({ H, K, w0: 16, lr: 8e-3 }); let worker, local, dirty = true, fresh = true;
  const opts = { H, K, w0: 16, lr: 8e-3 }, seen = [];
  const got = r => { net.p.set(r.p); net.dead.set(r.dead); fresh = dirty = true; seen.forEach(f => f(r)); };
  const byHand = () => { local = new Trainer(opts); sent.forEach(m => local.hear(m)); setInterval(() => { if (document.hidden || local.idle && !local.nudge) return; const t = performance.now(); while (performance.now() - t < 12) local.once(); got(local.report()); }, 40); };
  const sent = []; const tell = m => { if (m.do === 'teach' || m.do === 'focus') sent.push(m); worker ? worker.postMessage(m) : local?.hear(m); };
  try { worker = new Worker('net.js'); worker.onmessage = e => got(e.data); worker.onerror = () => { if (!local) { worker = null; byHand(); } }; worker.postMessage({ do: 'start', o: opts }); } catch { byHand(); }
  document.addEventListener('visibilitychange', () => worker?.postMessage({ do: 'run', on: !document.hidden }));

  /* ── the drawings it has to learn, as distances to the nearest edge ── */
  const narrow = innerWidth < 720, A = narrow ? 1.12 : 2.15, gh = 200, gw = Math.round(gh * A), S = 3;
  const face = px => `900 ${narrow ? 'condensed' : 'expanded'} ${px}px Anybody, "Arial Black", sans-serif`;
  await Promise.race([Promise.all([document.fonts.load(face(80), 'I TEACH MACHINES')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  const board = document.createElement('canvas'); board.width = gw * S; board.height = gh * S; const x = board.getContext('2d', { willReadFrequently: true });
  const words = t => { // each line fills the width, like a poster
    const L = t.trim().toUpperCase().split(/\n|\s*\/\s*/).filter(Boolean), W = gw * S * .92, most = gh * S * .9; let hs = [], ms = [];
    L.forEach((s, i) => { x.font = face(200); const m = ms[i] = x.measureText(s), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; hs[i] = Math.min((m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * W / w, most * .78) * (narrow ? 1.12 : 1); });
    const gap = gh * S * .055, sum = hs.reduce((a, b) => a + b, 0), k = Math.min(1, (most - gap * (L.length - 1)) / sum); let y = (gh * S - sum * k - gap * (L.length - 1)) / 2;
    L.forEach((s, i) => { const m = ms[i], w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, sy = hs[i] * k / h, sx = Math.min(W / w, sy * 1.5); x.save(); x.translate(gw * S / 2 - w * sx / 2, y); x.scale(sx, sy); x.font = face(200); x.fillText(s, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); x.restore(); y += hs[i] * k + gap; });
  };
  const fit = (w, h, f) => { const s = Math.min(gw * S * .9 / w, gh * S * .9 / h); x.save(); x.translate(gw * S / 2 - w * s / 2, gh * S / 2 - h * s / 2); x.scale(s, s); f(); x.restore(); };
  const draw = {
    word: () => words(narrow && C.field.phone || C.field.word), hi: () => words(C.field.bye),
    and: () => { x.font = face(200); const m = x.measureText('&'); fit(m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, () => x.fillText('&', m.actualBoundingBoxLeft, m.actualBoundingBoxAscent)); },
    knight: () => fit(100, 116, () => { x.fill(new Path2D('M8 116V102H92V116ZM18 97C22 70 44 66 42 46C34 50 28 54 20 60C12 64 4 56 6 48C10 36 22 30 28 16L26 2L42 11C72 10 92 34 90 70C89 82 86 90 84 97Z')); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(37, 29, 5, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; }),
    check: () => fit(120, 120, () => { const n = 12; x.beginPath(); for (let i = 0; i <= 360; i++) { const a = i / 180 * Math.PI, r = 55 + 5 * Math.cos(n * a); x.lineTo(60 + r * Math.cos(a), 60 + r * Math.sin(a)); } x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 13; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(35, 62); x.lineTo(53, 80); x.lineTo(86, 42); x.stroke(); x.globalCompositeOperation = 'source-over'; })
  };
  // exact distance transform, one axis at a time (Felzenszwalb and Huttenlocher)
  const edt = m => { const n = Math.max(gw, gh), f = new Float64Array(n), v = new Int32Array(n), q = new Float64Array(n + 1), d = Float64Array.from(m, b => b ? 0 : 1e9);
    const run = (o, st, len) => { for (let i = 0; i < len; i++) f[i] = d[o + i * st]; let k = 0; v[0] = 0; q[0] = -1e20; q[1] = 1e20; for (let i = 1; i < len; i++) { let s; while ((s = (f[i] + i * i - f[v[k]] - v[k] * v[k]) / (2 * i - 2 * v[k])) <= q[k]) k--; v[++k] = i; q[k] = s; q[k + 1] = 1e20; } k = 0; for (let i = 0; i < len; i++) { while (q[k + 1] < i) k++; d[o + i * st] = (i - v[k]) ** 2 + f[v[k]]; } };
    for (let c = 0; c < gw; c++) run(c, gw, gh); for (let r = 0; r < gh; r++) run(r * gw, 1, gw); return d; };
  const target = f => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, board.width, board.height); x.fillStyle = '#000'; f(); const px = x.getImageData(0, 0, board.width, board.height).data, on = new Uint8Array(gw * gh); for (let r = 0; r < gh; r++) for (let c = 0; c < gw; c++) on[r * gw + c] = px[((r * S + 1) * gw * S + c * S + 1) * 4 + 3] > 127; const a = edt(on), b = edt(on.map(v => 1 - v)); return Float32Array.from(a, (v, i) => { const d = (Math.sqrt(b[i]) - Math.sqrt(v) + (on[i] ? -.5 : .5)) / (gh / 2); return d / (Math.abs(d) + .25); }); };
  const teach = (k, f) => tell({ do: 'teach', k, grid: target(f), gw, gh, A });
  const order = ['word', 'and', 'knight', 'check', 'hi']; order.forEach((n, k) => teach(k, draw[n]));

  /* ── the camera: every section says which drawing it wants and where ── */
  let W = 1, V = 1, asp = 1; const scenes = [...document.querySelectorAll('[data-shape]')].map(el => ({ el, k: order.indexOf(el.dataset.shape) }));
  const size = () => { const q = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; V = cv.clientHeight; asp = W / V; cv.width = W * q; cv.height = V * q; const low = Math.min(1, 620 / Math.max(W, V)); gl.bindTexture(gl.TEXTURE_2D, ft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, fb.w = W * low | 0, fb.h = V * low | 0, 0, gl.RED, gl.HALF_FLOAT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ft, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); dirty = true; };
  const spot = s => { // where the drawing sits: the empty .hole of the section, in screen units
    const h = s.el.querySelector('.hole').getBoundingClientRect(), t = s.el.getBoundingClientRect();
    const cx = h.left + h.width / 2, cy = h.top + h.height / 2, a = s.k === 0 || s.k === 4 ? A : Math.min(A, s.k === 1 ? 1.5 : 1);
    return { x: (cx / W * 2 - 1) * asp, y: 1 - cy / V * 2, z: Math.min(h.width / W * asp / a, h.height / V), mid: (Math.max(t.top, 0) + Math.min(t.bottom, V)) / 2, seen: Math.max(0, Math.min(t.bottom, V) - Math.max(t.top, 0)) / V };
  };
  const z = new Float32Array(K), cam = [0, 0, 1]; let focus = -1, dot = [9, 9, 0], want = [9, 9, 0];
  const look = () => { // blend neighbouring sections by how much of the screen each one covers
    const all = scenes.map(s => ({ ...spot(s), k: s.k })), live = all.filter(s => s.seen > 0); if (!live.length) return false;
    let sum = 0; const w = live.map(s => { const v = calm ? +(s.seen === Math.max(...live.map(q => q.seen))) : Math.min(1, Math.max(0, (s.seen - .18) / .64)) ** 2 + 1e-4; sum += v; return v; });
    z.fill(0); cam[0] = cam[1] = cam[2] = 0; live.forEach((s, i) => { const v = w[i] / sum; z[s.k] += v; cam[0] += s.x * v; cam[1] += s.y * v; cam[2] += s.z * v; });
    const f = live[w.indexOf(Math.max(...w))].k; if (f !== focus) { focus = f; tell({ do: 'focus', k: f }); } return true;
  };
  const paint = () => {
    if (!look()) return;
    if (fresh) { fresh = false; const a = net.part('W0'), b = net.part('W1'), c = net.part('W2'); for (let i = 0; i < H; i++) { const r = (i >> 2) * cols * 4 + (i & 3); pack[r] = a[i * 2]; pack[r + 4] = a[i * 2 + 1]; for (let j = 0; j < H; j++) { pack[r + (2 + j) * 4] = b[i * H + j]; pack[r + (2 + H + j) * 4] = c[i * H + j]; } } gl.bindTexture(gl.TEXTURE_2D, wt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, cols, R, 0, gl.RGBA, gl.FLOAT, pack); }
    const bias = l => { const b = net.part('b' + l).slice(), Zl = net.part('Z' + l); for (let i = 0; i < H; i++) for (let j = 0; j < K; j++) b[i] += Zl[i * K + j] * z[j]; return b; };
    const last = net.part('W3').slice(); net.dead.forEach((d, i) => { if (d) last[i] = 0; });
    gl.useProgram(P1.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, fb.w, fb.h); gl.bindTexture(gl.TEXTURE_2D, wt);
    for (let l = 0; l < 3; l++) gl.uniform4fv(P1.u('b' + l), bias(l)); gl.uniform4fv(P1.u('w3'), last); gl.uniform1f(P1.u('b3'), net.part('b3')[0]); gl.uniform1f(P1.u('A'), A); gl.uniform1f(P1.u('asp'), asp); gl.uniform4f(P1.u('cam'), cam[0], cam[1], Math.max(cam[2], .05), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (window.wantProbe) { const P = window.probe?.w === fb.w && window.probe.h === fb.h ? window.probe : (window.probe = { w: fb.w, h: fb.h, data: new Float32Array(fb.w * fb.h * 4) }); P.W = W; P.V = V; gl.readPixels(0, 0, fb.w, fb.h, gl.RGBA, gl.FLOAT, P.data); } // physics.js stands its balls on this
    gl.useProgram(P2.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.bindTexture(gl.TEXTURE_2D, ft);
    gl.uniform2f(P2.u('px'), cv.width, cv.height); gl.uniform1f(P2.u('asp'), asp); gl.uniform3f(P2.u('dot_'), ...dot); for (const [u, n] of [['bg', 'pine'], ['line', 'leaf'], ['fg', 'pink'], ['deep', 'hot']]) gl.uniform3f(P2.u(u), ...rgb(n)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = () => { requestAnimationFrame(frame); if (!calm && Math.hypot(want[0] - dot[0], want[1] - dot[1], want[2] - dot[2]) > .001) { dot = dot.map((v, i) => v + (want[i] - v) * .22); dirty = true; } if (dirty) { dirty = false; paint(); } };
  size(); new ResizeObserver(size).observe(cv); addEventListener('scroll', () => dirty = true, { passive: true });
  if (!calm) { addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const x = (e.clientX / W * 2 - 1) * asp, y = 1 - e.clientY / V * 2; if (want[2] === 0) dot = [x, y, 0]; want = [x, y, .07]; }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => want = [want[0], want[1], 0]); }
  requestAnimationFrame(frame);

  /* ── what each of the 48 last neurons sees ── */
  const tiles = $('neurons'), tw = 64, th = Math.round(tw / A), eye = [], pos = rgb('pink'), neg = rgb('pine'), mid = rgb('leaf');
  tiles.innerHTML = Array.from({ length: H }, (_, i) => `<button id="n${i}" aria-pressed="false" aria-label="Neuron ${i + 1}, switch off"><canvas width="${tw}" height="${th}"></canvas></button>`).join('');
  [...tiles.children].forEach((b, i) => { const c = b.firstChild.getContext('2d'); eye.push({ c, d: c.createImageData(tw, th) }); });
  let tv = false; new IntersectionObserver(e => { tv = e[0].isIntersecting; if (tv) peek(); }).observe(tiles);
  const peek = () => { const say = new Float32Array(H); for (let r = 0; r < th; r++) for (let c = 0; c < tw; c++) { net.ask(((c + .5) / tw * 2 - 1) * A, 1 - (r + .5) / th * 2, z, say); const o = (r * tw + c) * 4; for (let i = 0; i < H; i++) { const v = say[i], D = eye[i].d.data; for (let q = 0; q < 3; q++) D[o + q] = 255 * (v > 0 ? mid[q] + (pos[q] - mid[q]) * v : mid[q] + (neg[q] - mid[q]) * -v); D[o + 3] = 255; } } eye.forEach(e => e.c.putImageData(e.d, 0, 0)); [...tiles.children].forEach((b, i) => { const off = !!net.dead[i]; b.setAttribute('aria-pressed', off); b.setAttribute('aria-label', `Neuron ${i + 1}, switch ${off ? 'on' : 'off'}`); }); };
  let next = 0; seen.push(() => { if (tv && performance.now() > next) { next = performance.now() + 260; peek(); } });
  tiles.addEventListener('click', e => { const b = e.target.closest('button'); if (b) tell({ do: 'kill', i: [...tiles.children].indexOf(b) }); });

  /* ── read-outs and controls ── */
  const n = v => v.toLocaleString('en-US'); document.querySelectorAll('[data-weights]').forEach(e => e.textContent = n(net.size));
  seen.push(r => { const pc = (r.right * 100).toFixed(1); document.querySelectorAll('[data-live]').forEach(e => e.textContent = `Practice round ${n(r.steps)}, ${pc}% of the picture right`); const off = r.dead.reduce((a, b) => a + b, 0); $('off').textContent = off ? `${off} of ${H} switched off` : `All ${H} working`; });
  const smash = () => tell({ do: 'hurt', share: .5 }); document.querySelectorAll('[data-smash]').forEach(b => b.onclick = smash);
  const write = t => { t = String(t || '').trim().slice(0, 24); if (!t) return; const w = t.split(/\s+/), L = w.length > 3 ? [w.slice(0, w.length >> 1).join(' '), w.slice(w.length >> 1).join(' ')] : w.length === 3 && w[0].length < 4 ? [w[0] + ' ' + w[1], w[2]] : w; teach(0, () => words(L.join('\n'))); };
  $('teach').onsubmit = e => { e.preventDefault(); $('word-in').value.trim() ? write($('word-in').value) : teach(0, draw.word); };
  window.repaint = () => dirty = true;
  window.net = { learn: write, break: (s = .5) => tell({ do: 'hurt', share: s }), forget: () => tell({ do: 'forget' }), get weights() { return net.p.slice(); }, get neurons() { return H; } };
  console.log('%cThe headline is a neural network, and you can talk to it.', 'font:700 16px sans-serif'); console.log("net.learn('your name')   teach it a new word\nnet.break(0.8)           scramble 80% of its weights\nnet.forget()             start again from random\nnet.weights              all " + n(net.size) + ' of them');
};
start().catch(e => { console.warn('Showing the plain headline:', e.message); document.documentElement.classList.add('plain'); });
}
