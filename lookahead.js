/**
 * Lookahead: a game tree built as one object. A chessboard at the back, three
 * boards after a move, nine pillars in front, each as tall as its line is good.
 * The pointer picks the line that ends under it: that pillar rises, its
 * neighbours rise less, in turn, and the whole line takes the bright stroke.
 * At rest the tree has settled on its tallest pillar. The slider is the lift.
 */
{ // a block of its own, so its names stay out of the other scripts
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, seg, run,
  tdone, tset, tval, tween, disposer, mk, put, register, pointer, solid,
} = HL;

const D = [-64, 2, 60], GAP = 11.6, ROOT = 34, MID = 18, LEAF = 9.4;
const HEIGHT = [9, 17, 6, 13, 34, 20, 8, 24, 12], BEST = 4, STEP = 45;

/** World point at depth d (towards the viewer) and s across the screen. */
const at = (d, s) => [d + s, d - s];
const across = (i) => (i - 4) * GAP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[...at(D[0], 0), 34], [...at(D[2] + 6, across(0) - 6), 0], [...at(D[2] + 6, across(8) + 6), 0], [...at(D[2] + 8, 0), 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (d, s, w, r, b) => { const [x, y] = at(d, s), h = w / 2; return rings(x - h, y - h, x + h, y + h, r, b); };

  // the lines of play, painted before the boards they join
  const link = (a, b) => mk("path", { d: seg(P(...a, 0), P(...b, 0)), class: "nf lo" }, g);
  const join = (el, yes) => { el.classList.toggle("hi", yes); el.classList.toggle("lo", !yes); };
  const first = [0, 1, 2].map((m) => link(at(D[0], 0), at(D[1], across(m * 3 + 1))));
  const second = HEIGHT.map((_, i) => link(at(D[1], across(Math.floor(i / 3) * 3 + 1)), at(D[2], across(i))));

  /** The seams of an n by n board on a lid at height z. */
  const seams = (d, s, w, n, z) => {
    const [x, y] = at(d, s), h = w / 2 - 2.2; let out = "";
    for (let k = 1; k < n; k++) { const t = -h + (2 * h * k) / n; out += seg(P(x + t, y - h, z), P(x + t, y + h, z)) + seg(P(x - h, y + t, z), P(x + h, y + t, z)); }
    return out;
  };

  // the position on the board now, with one pawn standing on it
  const root = solid(g), [rr, ri] = box(D[0], 0, ROOT, 3, 1.4);
  put(root, prism(P, front, rr, ri, 0, 6));
  mk("path", { d: seams(D[0], 0, ROOT, 4, 6), class: "nf lo" }, g);
  const [px, py] = at(D[0], 0), disc = (R) => circ(R, 28).map((q) => ({ ...q, u: q.u + px, v: q.v + py }));
  const pawn = solid(g), neck = solid(g);
  put(pawn, prism(P, front, disc(6.4), disc(5.4), 6, 9.5));
  put(neck, { sil: poly(hull(ringAt(P, disc(4.6), 9.5).concat(ringAt(P, disc(2), 20)))), crease: open(ringAt(P, run(disc(4.6), front), 9.5)) });
  const [hx, hy] = P(px, py, 23.5), head = mk("path", { d: poly(Array.from({ length: 32 }, (_, k) => [hx + 8 * Math.cos((k / 16) * Math.PI), hy + 8 * Math.sin((k / 16) * Math.PI)])), class: "sil" }, g);

  // three boards, one move later
  const mids = [0, 1, 2].map((m) => {
    const s = across(m * 3 + 1), el = solid(g), [ring, inner] = box(D[1], s, MID, 2.4, 1.1);
    put(el, prism(P, front, ring, inner, 0, 5));
    mk("path", { d: seams(D[1], s, MID, 2, 5), class: "nf lo" }, g);
    return el;
  });

  // nine pillars, one more move on
  const leaves = HEIGHT.map((h, i) => {
    const [ring, inner] = box(D[2], across(i), LEAF, 2.4, 0.9);
    return { ring, inner, h, el: solid(g), z: tween(h), drawn: NaN };
  });

  const light = (i) => {
    const m = Math.floor(i / 3), on = (el, yes) => el.classList.toggle("hi", yes);
    first.forEach((el, k) => join(el, k === m)); mids.forEach((el, k) => on(el.sil, k === m));
    second.forEach((el, k) => join(el, k === i)); leaves.forEach((l, k) => on(l.el.sil, k === i));
    [root.sil, pawn.sil, neck.sil, head].forEach((el) => on(el, true));
  };

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of leaves) {
      const z = tval(l.z, now);
      if (z !== l.drawn) { l.drawn = z; put(l.el, prism(P, front, l.ring, l.inner, 0, z)); }
      if (!tdone(l.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the pillar whose resting centre is nearest the pointer across the screen; it never moves
  const xs = HEIGHT.map((_, i) => P(...at(D[2], across(i)), 0)[0]);
  const nearest = (x) => xs.reduce((b, v, i) => (Math.abs(v - x) < Math.abs(xs[b] - x) ? i : b), 0);

  let act = -1;
  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? act : a;
    act = a;
    leaves.forEach((l, i) => {
      const u = Math.abs(i - a), rise = a < 0 ? 0 : lift * clamp(1 - u * 0.42, 0, 1);
      tset(l.z, l.h + rise, now, Math.abs(i - from) * STEP);
    });
    light(a < 0 ? BEST : a);
    read.textContent = a < 0 ? "rest" : "line " + (a + 1);
    B.wake();
  }
  light(BEST);

  bag.add(pointer(stage, { move: ([x]) => choose(nearest(x)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; }, destroy: bag.dispose };
}

hairline({
  name: "lookahead",
  means: "A game tree: one board, three moves, nine replies. The line that ends under the pointer rises and lights up.",
  rules: [1, 2, 4, 5],
  range: [8, 18, 28],
  tour: [[90, 240], [200, 240], [310, 240], null],
  mount,
});
}
