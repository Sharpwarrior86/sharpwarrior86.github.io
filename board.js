{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const css = getComputedStyle(document.documentElement), tone = n => css.getPropertyValue('--' + n).trim();
const stage = $('stage'), say = $('say');

/* ── The position: Morphy's Opera Game before 17.Rd8# ── */
const setup = { c1: 'K', d1: 'R', g5: 'B', a2: 'P', b2: 'P', c2: 'P', e4: 'P', f2: 'P', g2: 'P', h2: 'P', e8: 'k', b8: 'n', e6: 'q', f8: 'b', h8: 'r', a7: 'p', e5: 'p', f7: 'p', g7: 'p', h7: 'p' };
const names = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const at = (f, r) => 'abcdefgh'[f] + (r + 1), fr = s => [s.charCodeAt(0) - 97, s[1] - 1];
const inside = (f, r) => f >= 0 && r >= 0 && f < 8 && r < 8;
function moves(s) {
  const [f, r] = fr(s), p = setup[s], out = [];
  const slide = (dirs, far) => dirs.forEach(([a, b]) => { for (let i = 1; i <= far; i++) { const x = f + a * i, y = r + b * i; if (!inside(x, y)) return; const q = setup[at(x, y)]; if (q && q === q.toUpperCase()) return; out.push(at(x, y)); if (q) return; } });
  const R = [[1, 0], [-1, 0], [0, 1], [0, -1]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (p === 'R') slide(R, 7); if (p === 'B') slide(B, 7); if (p === 'K') slide(R.concat(B), 1);
  if (p === 'P' && !setup[at(f, r + 1)]) { out.push(at(f, r + 1)); if (r === 1 && !setup[at(f, 3)]) out.push(at(f, 3)); }
  return out;
}

let view, sel = null, busy = false, won = false;
const tell = (b, t) => { say.innerHTML = '<b></b> '; say.firstChild.textContent = b; say.append(t); };
function tap(s) {
  if (busy || won || !s) return;
  if (sel && moves(sel).includes(s)) return play(sel, s);
  const p = setup[s];
  if (p && p === p.toUpperCase()) { sel = sel === s ? null : s; view.mark(sel, sel ? moves(sel) : []); if (sel && !moves(sel).length) tell('That one is boxed in.', 'Try another pale piece.'); }
  else { sel = null; view.mark(null, []); if (p) tell('That one is mine.', 'You have the pale pieces.'); }
}
async function play(a, b) {
  busy = true; sel = null; view.mark(null, []);
  await view.go(a, b);
  if (a === 'd1' && b === 'd8') {
    won = true; tell('Checkmate.', 'Paul Morphy finished with the same move in Paris in 1858.');
    $('hint').hidden = true; $('again').hidden = false; view.mate();
  } else { tell('Legal, but not mate.', 'Look for a check the king can’t answer.'); await new Promise(r => setTimeout(r, 650)); await view.go(b, a); }
  busy = false;
}
$('hint').onclick = () => { if (!busy && !won) play('d1', 'd8'); };
$('again').onclick = () => { won = false; view.reset(); $('hint').hidden = false; $('again').hidden = true; tell('White to play, mate in one.', 'Pick a pale piece and find it.'); };

/* ── Plain board, used when WebGL is missing ── */
function flat() {
  $('board').remove(); document.querySelectorAll('canvas[data-piece]').forEach(c => c.style.visibility = 'hidden');
  const el = document.createElement('div'); el.className = 'flat'; stage.append(el);
  let pos = { ...setup }; const g = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const draw = (lit = []) => { el.innerHTML = ''; for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) { const s = at(f, r), p = pos[s], b = document.createElement('button'); b.className = [(f + r) % 2 ? '' : 'd', p ? p < 'a' ? 'w' : 'b' : '', lit.includes(s) ? 'on' : ''].join(' '); b.textContent = p ? g[p.toLowerCase()] + '\uFE0E' : ''; b.setAttribute('aria-label', s); b.onclick = () => tap(s); el.append(b); } };
  draw();
  return { mark: (s, m) => draw(s ? [s, ...m] : []), go: async (a, b) => { pos[b] = pos[a]; delete pos[a]; draw(); }, mate: () => draw(['e8', 'd8']), reset: () => { pos = { ...setup }; draw(); } };
}

/* ── 3D ── */
function solid() {
  const T = THREE, col = h => new T.Color(h).convertSRGBToLinear();
  const mk = canvas => { const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; return r; };
  const skin = (h, o) => new T.MeshPhysicalMaterial({ color: col(h), roughness: .42, clearcoat: .55, clearcoatRoughness: .3, ...o });
  const sides = { light: skin(tone('pale')), dark: skin(tone('pine'), { roughness: .32 }), red: skin(tone('hot')) };
  const cut = { light: skin(tone('hot')), dark: skin(tone('pink')), red: skin(tone('pine')) };

  /* turned profiles: each run is smoothed, joins between runs stay crisp */
  const turn = runs => { const pts = []; runs.forEach(r => { const v = r.map(p => new T.Vector2(Math.max(p[0], .0001), p[1])); pts.push(...(v.length > 2 ? new T.SplineCurve(v).getPoints(14) : v)); }); return new T.LatheGeometry(pts, 96); };
  const ball = (cy, r, from) => Array.from({ length: 9 }, (_, i) => { const a = from + (Math.PI / 2 - from) * i / 8; return [r * Math.cos(a), cy + r * Math.sin(a)]; });
  const foot = (r, top, y) => [[[0, 0], [r, 0]], [[r, 0], [r * 1.05, .05], [r, .11]], [[r, .11], [r * .84, .13]], [[r * .84, .13], [r * .86, .17], [r * .76, .2]], [[r * .76, .2], [r * .44, .34], [top, y]]];
  const collar = (r, y, w) => [[[r, y], [w, y + .015]], [[w, y + .015], [w * 1.06, y + .045], [w, y + .07]], [[w, y + .07], [r * .95, y + .09]]];
  const horse = () => { const s = new T.Shape(); s.moveTo(-.2, .17); s.bezierCurveTo(-.33, .45, -.27, .83, -.04, .95); s.lineTo(-.02, 1.07); s.quadraticCurveTo(.05, 1.03, .07, .94); s.bezierCurveTo(.15, .91, .22, .8, .35, .68); s.bezierCurveTo(.41, .62, .39, .53, .31, .52); s.lineTo(.245, .555); s.lineTo(.225, .5); s.bezierCurveTo(.16, .5, .08, .56, .03, .53); s.bezierCurveTo(.07, .46, .25, .42, .23, .17); s.closePath(); return s; };
  const mane = () => { const s = new T.Shape(); s.moveTo(-.2, .22); s.bezierCurveTo(-.36, .47, -.3, .87, -.03, .985); for (let i = 0; i < 5; i++) { const t = i / 5; s.lineTo(-.1 - .06 * Math.sin(t * 3) - .03 * t, .86 - t * .56); s.lineTo(-.14 - .055 * Math.sin(t * 3), .83 - t * .56); } s.closePath(); return s; };
  const ext = (shape, d, b) => { const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * .7, bevelOffset: -b * .7, bevelSegments: 5, curveSegments: 20 }); g.translate(0, 0, -d / 2); return g; };
  const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));
  const geo = {}, parts = {
    pawn: () => [[turn([...foot(.29, .1, .47), ...collar(.1, .47, .19), ball(.67, .155, -.9)])]],
    rook: () => { const a = [[turn([...foot(.33, .185, .62), [[.185, .62], [.25, .68]], [[.25, .68], [.265, .74]], [[.265, .74], [.265, .8]], [[.265, .8], [.17, .8]], [[.17, .8], [.17, .74]], [[.17, .74], [0, .74]]])]];
      ring(6, t => { const s = new T.Shape(), w = .36; s.absarc(0, 0, .265, t - w, t + w, false); s.absarc(0, 0, .17, t + w, t - w, true); const g = new T.ExtrudeGeometry(s, { depth: .11, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, .8, 0); a.push([g]); }); return a; },
    bishop: () => { const slit = new T.BoxGeometry(.13, .024, .15); slit.rotateZ(.85); slit.translate(.092, .975, 0); return [[turn([...foot(.32, .1, .64), ...collar(.1, .64, .2), [[.095, .73], [.17, .83], [.15, .96], [.05, 1.1]], ball(1.13, .05, -.8)])], [slit, 1]]; },
    knight: () => { const a = [[turn(foot(.33, .2, .24).concat([[[.2, .24], [0, .24]]]))], [ext(horse(), .14, .07)], [ext(mane(), .2, .03)]];
      for (const z of [-1, 1]) { const e = new T.SphereGeometry(.026, 14, 10); e.translate(.1, .8, z * .135); a.push([e, 1]); const n = new T.SphereGeometry(.016, 10, 8); n.translate(.325, .62, z * .125); a.push([n, 1]); } return a; },
    queen: () => [[turn([...foot(.35, .11, .8), ...collar(.11, .8, .22), [[.105, .89], [.13, 1.0], [.24, 1.16]], [[.24, 1.16], [.19, 1.18]], [[.19, 1.18], [.12, 1.23], [0, 1.25]]])], ...ring(9, t => { const g = new T.SphereGeometry(.044, 14, 10); g.translate(.215 * Math.cos(t), 1.18, .215 * Math.sin(t)); return [g]; }), (() => { const g = new T.SphereGeometry(.065, 18, 14); g.translate(0, 1.29, 0); return [g]; })()],
    king: () => { const c = new T.Shape(), a = .032, b = .1; [[-a, 0], [-a * 1.5, 0], [-a, .09], [-b, .075], [-b, .165], [-a, .15], [-a * 1.5, .25], [a * 1.5, .25], [a, .15], [b, .165], [b, .075], [a, .09], [a * 1.5, 0]].forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); const g = ext(c, .04, .014); g.translate(0, 1.29, 0);
      return [[turn([...foot(.36, .125, .86), ...collar(.125, .86, .235), [[.12, .95], [.14, 1.06], [.215, 1.2]], [[.215, 1.2], [.2, 1.235]], [[.2, 1.235], [.11, 1.29], [0, 1.31]]])], [g]]; }
  };
  const build = (name, side) => { if (!parts[name]) name = 'pawn'; geo[name] = geo[name] || parts[name](); const g = new T.Group(); geo[name].forEach(([q, c]) => { const m = new T.Mesh(q, (c ? cut : sides)[side] || sides.dark); m.castShadow = m.receiveShadow = true; g.add(m); }); return g; };
  const lights = (sc, size, lx = -6) => { sc.add(new T.HemisphereLight(0xffffff, col(tone('mist')), .5)); const k = new T.DirectionalLight(0xffffff, .88); k.position.set(lx, 10, 5); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: .5, far: 30 }); k.shadow.bias = -.0006; k.shadow.normalBias = .02; sc.add(k); const r = new T.DirectionalLight(col(tone('pink')), .5); r.position.set(7, 4, -5); sc.add(r); };

  /* Portraits: one offscreen renderer paints every standing piece on the page */
  const pr = mk(), ps = new T.Scene(), pc = new T.PerspectiveCamera(16, 1, .1, 60), cache = {};
  lights(ps, 1.8, -3);
  const ground = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ opacity: .28 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ps.add(ground);
  const paint = c => {
    const d = c.dataset, w = c.clientWidth, h = c.clientHeight, q = Math.min(devicePixelRatio || 1, 2); if (!w || !h) return;
    const key = d.piece + d.side, g = cache[key] = cache[key] || build(d.piece, d.side), fallen = d.pose === 'fallen';
    const p = c.turn || 0;
    g.rotation.set(0, 0, 0); g.position.set(0, 0, 0);
    if (fallen) { g.rotation.set(0, .22, -Math.PI / 2 + .02, 'YXZ'); g.position.set(-.75, .36, 0); } else g.rotation.y = d.piece === 'knight' ? -.3 + ('spin' in d ? p * .7 : 0) : -.45 + ('spin' in d ? p * 1.5 : 0);
    const H = fallen ? .95 : ({ pawn: .85, rook: .95, bishop: 1.2, knight: 1.1, queen: 1.38, king: 1.58 })[d.piece] || 1, W = fallen ? 1.9 : .95;
    // pieces on the tray and in the trio share a scale, so a pawn looks like a pawn
    const F = c.closest('.tray,.trio') ? 1.58 : H, tan = Math.tan(8 * Math.PI / 180), asp = w / h, D = Math.max(F * 1.12, W / asp) / (2 * tan) / (innerWidth > 820 && +d.zoom || 1);
    const seen = 2 * D * tan, cy = c.closest('.tray,.trio') ? seen / 2 - .1 : H / 2 - .02;
    pc.aspect = asp; pc.position.set(0, cy + D * .2, D * .98); pc.lookAt(0, cy, 0); pc.updateProjectionMatrix();
    pr.setPixelRatio(1); pr.setSize(w * q | 0, h * q | 0, false); ps.add(g); pr.render(ps, pc); ps.remove(g);
    c.width = w * q | 0; c.height = h * q | 0; c.getContext('2d').drawImage(pr.domElement, 0, 0);
  };
  const shots = [...document.querySelectorAll('canvas[data-piece]')]; let queued = false;
  shots.forEach(paint);
  shots.filter(c => 'spin' in c.dataset).forEach(c => c.addEventListener('pointermove', e => { c.turn = (e.offsetX / c.clientWidth - .5) * 1.8; if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(c); }); } }));
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => shots.forEach(paint), 150); });

  /* The board */
  const cv = $('board'), R = mk(cv), S = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 1, 120), world = new T.Group(); S.add(world); lights(S, 7.5);
  const mats = [skin(tone('leaf'), { roughness: .6, clearcoat: .2 }), skin(tone('pink'), { roughness: .6, clearcoat: .2 }), skin(tone('hot'), { roughness: .5 }), skin(tone('pale'))];
  const tile = new T.BoxGeometry(.985, .5, .985), tiles = {}, men = {};
  const plinth = new T.Mesh(new T.BoxGeometry(8.5, .5, 8.5), skin(tone('pine'))); plinth.position.y = -.52; plinth.castShadow = plinth.receiveShadow = true; world.add(plinth);
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .3 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.78; floor.receiveShadow = true; world.add(floor);
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const m = new T.Mesh(tile, mats[(f + r) % 2]); m.position.set(f - 3.5, -.25, 3.5 - r); m.receiveShadow = true; m.castShadow = true; m.userData = { s: at(f, r), base: mats[(f + r) % 2] }; tiles[at(f, r)] = m; world.add(m); }
  const seat = s => { const [f, r] = fr(s); return new T.Vector3(f - 3.5, 0, 3.5 - r); };
  const put = () => { Object.values(men).forEach(m => world.remove(m)); for (const k in men) delete men[k]; for (const s in setup) { const p = setup[s], g = build(names[p.toLowerCase()], p < 'a' ? 'light' : 'dark'); g.scale.setScalar(1.12); g.position.copy(seat(s)); g.rotation.y = p === 'n' ? -.9 : p < 'a' ? .5 : -.5; men[s] = g; world.add(g); } };
  put();

  const fade = () => cv.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 180 });
  const run = new Set(), ease = t => 1 - Math.pow(1 - t, 3);
  const tween = (ms, fn, wait = 0) => new Promise(done => { if (calm) { fn(1); fade(); return done(); } fn(0); run.add({ t: performance.now() + wait, ms, fn, done }); });
  let swing = 0, vis = true, still = 0;
  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; const k = 2 * Math.tan(10 * Math.PI / 180), D = Math.max(12.1 / (k * cam.aspect), 9.4 / k); cam.position.set(0, D * .68, D * .74); cam.lookAt(0, .1, 0); cam.updateProjectionMatrix(); };
  new ResizeObserver(() => { fit(); R.render(S, cam); }).observe(stage);
  new IntersectionObserver(e => { vis = e[0].isIntersecting; still = 0; }).observe(stage);
  const frame = now => { requestAnimationFrame(frame); if (!vis) return;
    run.forEach(a => { const t = Math.min(1, Math.max(0, (now - a.t) / a.ms)); a.fn(t); if (t === 1) { run.delete(a); a.done(); } });
    still = run.size ? 0 : still + 1; if (still > 2) return; world.rotation.y = .42 + swing; R.render(S, cam); };
  fit(); requestAnimationFrame(frame);
  const wave = (from, high, step) => { const [a, b] = fr(from); for (const s in tiles) { const [f, r] = fr(s), d = Math.hypot(f - a, r - b), m = tiles[s]; tween(620, t => { const y = Math.sin(t * Math.PI) * high; m.position.y = -.25 + y; if (men[s] && !men[s].userData.down) men[s].position.y = y; }, d * step); } };
  if (!calm) wave('d1', .5, 85);

  const ray = new T.Raycaster(), hit = e => { const b = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const h = ray.intersectObjects([...Object.values(tiles), ...Object.values(men)], true)[0]; if (!h) return null; if (h.object.userData.s) return h.object.userData.s; return Object.keys(men).find(s => men[s] === h.object.parent) || null; };
  cv.addEventListener('click', e => tap(hit(e)));
  cv.addEventListener('pointermove', e => { const s = hit(e), p = s && setup[s]; cv.style.cursor = s && !won && (p && p < 'a' || sel && moves(sel).includes(s)) ? 'pointer' : 'default'; });
  let up = null;
  return {
    mark(s, m) { still = 0; for (const k in tiles) tiles[k].material = k === s ? mats[3] : m.includes(k) ? mats[2] : tiles[k].userData.base; if (up && men[up]) { const g = men[up]; tween(160, t => g.position.y = .28 * (1 - t)); } up = s; if (s) { const g = men[s]; tween(180, t => g.position.y = .28 * ease(t)); } },
    async go(a, b) { up = null; const g = men[a], p = seat(a), q = seat(b); delete men[a]; men[b] = g; await tween(620, t => { const e = ease(t); g.position.lerpVectors(p, q, e); g.position.y = Math.sin(e * Math.PI) * .7; }); },
    mate() { const k = men.e8; k.userData.down = 1; tiles.e8.material = tiles.d8.material = mats[2]; wave('e8', .62, 95); const x = k.position.x, z = k.position.z;
      tween(900, t => { const e = t < .75 ? (t / .75) ** 2 : 1 - .06 * Math.sin((t - .75) / .25 * Math.PI); k.quaternion.setFromAxisAngle(new T.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), e * 1.5).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -.5)); k.position.set(x, .38 * e, z); }, 260);
      tween(1700, t => swing = -.3 * ease(t)); },
    reset() { still = 0; run.clear(); swing = 0; up = null; put(); for (const k in tiles) { tiles[k].material = tiles[k].userData.base; tiles[k].position.y = -.25; } }
  };
}
try { if (!window.THREE) throw 0; view = solid(); } catch (e) { console.warn('3D unavailable, using the plain board', e); view = flat(); }
}
