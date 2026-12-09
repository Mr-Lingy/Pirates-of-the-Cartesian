/* Midpoints module (manual 2.8): midpoint formula, read/plot, find a missing endpoint. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const M = (P.midpoints = {});
  M.PREFIX = 'MID';
  M.COUNT = 8;
  const N = P.n, PT = P.pt;

  const TITLES = ['Halfway there', 'Behind the lines', 'Spot the ships', 'Mark the rendezvous', 'Half a square', 'Dead centre', 'Other end of the line', 'Meet on the beam'];
  const CATS = ['midpoint (positive, whole number)', 'midpoint (negative coordinates)', 'midpoint from a grid', 'plot the midpoint', 'midpoint with a half',
    'midpoint on an axis', 'find the missing endpoint', 'midpoint of two points on a beam'];

  /* ---------- numbers ---------- */
  const dec = (v) => N(v);                                   // v in halves: 2.5 -> "2.5", -3 -> "−3"
  const ptD = (x, y) => '(' + dec(x) + ', ' + dec(y) + ')';
  const br = (x) => (x < 0 ? '(' + N(x) + ')' : String(x));
  const plus = (a, b) => `${N(a)} + ${br(b)}`;
  const F = (n, d) => P.reduce(n, d || 1);
  const eqF = (a, b) => a.n === b.n && a.d === b.d;
  const rat = (v) => F(Math.round(v * 2), 2);                 // halves only

  /* ---------- generator ---------- */
  M.generate = function (seed) {
    seed = P.cleanSeed(seed);
    const R = P.makeRng(M.PREFIX + '|' + seed);
    const sg = () => (R.f() < 0.5 ? -1 : 1);
    // two values in [lo,hi] with an even sum (parity same) and distinct
    const evenPair = (lo, hi) => {
      for (;;) { const a = R.int(lo, hi), b = R.int(lo, hi); if (a !== b && (a + b) % 2 === 0) return [a, b]; }
    };
    const oddPair = (lo, hi) => {
      for (;;) { const a = R.int(lo, hi), b = R.int(lo, hi); if (a !== b && Math.abs(a + b) % 2 === 1) return [a, b]; }
    };
    const mk = (xs, ys) => ({ A: [xs[0], ys[0]], B: [xs[1], ys[1]] });
    const qs = [];

    qs.push(Object.assign({ kind: 'calc' }, mk(evenPair(1, 9), evenPair(1, 9))));
    { for (;;) { const o = mk(evenPair(-8, 8), evenPair(-8, 8));
        if ((o.A[0] < 0 || o.B[0] < 0) && (o.A[1] < 0 || o.B[1] < 0)) { qs.push(Object.assign({ kind: 'calc' }, o)); break; } } }
    { for (;;) { const o = mk(evenPair(-6, 6), evenPair(-6, 6)); if (Math.abs(o.A[0] - o.B[0]) + Math.abs(o.A[1] - o.B[1]) >= 4) { qs.push(Object.assign({ kind: 'graph' }, o)); break; } } }
    { for (;;) { const o = mk(evenPair(-6, 6), evenPair(-6, 6)); const mx = (o.A[0] + o.B[0]) / 2, my = (o.A[1] + o.B[1]) / 2;
        if (!(mx === 0 && my === 0) && Math.abs(o.A[0] - o.B[0]) + Math.abs(o.A[1] - o.B[1]) >= 4) { qs.push(Object.assign({ kind: 'plot', labels: ['M'] }, o)); break; } } }
    { const xs = R.f() < 0.5 ? oddPair(-9, 9) : evenPair(-9, 9), ys = xs[0] % 2 === 0 || Math.abs(xs[0] + xs[1]) % 2 === 0 ? oddPair(-9, 9) : (R.f() < 0.5 ? oddPair(-9, 9) : evenPair(-9, 9));
      qs.push(Object.assign({ kind: 'calc' }, mk(xs, ys))); }
    { const axis = R.pick(['x', 'y']);
      const sym = () => { const a = R.int(1, 8); return [-a, a]; };
      const other = R.f() < 0.5 ? oddPair(-8, 8) : evenPair(-8, 8);
      const xs = axis === 'x' ? sym() : other, ys = axis === 'x' ? other : sym();
      qs.push(Object.assign({ kind: 'calc' }, mk(R.shuffle(xs.slice()), R.shuffle(ys.slice())))); }
    { for (;;) { const mid = [sg() * R.int(0, 6), sg() * R.int(0, 6)], A = [R.int(-8, 8), R.int(-8, 8)], B = [2 * mid[0] - A[0], 2 * mid[1] - A[1]];
        if (Math.abs(B[0]) <= 12 && Math.abs(B[1]) <= 12 && A[0] !== mid[0] && A[1] !== mid[1] && (A[0] !== B[0] || A[1] !== B[1])) { qs.push({ kind: 'missing', A, B, mid }); break; } } }
    { for (;;) { const m = sg() * R.int(1, 4), c = sg() * R.int(1, 6), xs = evenPair(-6, 6).sort((a, b) => a - b);
        const A = [xs[0], m * xs[0] + c], B = [xs[1], m * xs[1] + c];
        if (Math.abs(A[1]) <= 24 && Math.abs(B[1]) <= 24) { qs.push({ kind: 'beam', A, B, m, c }); break; } } }

    return qs.map((q, i) => {
      q.n = i + 1; q.title = TITLES[i]; q.cat = CATS[i];
      if (q.kind !== 'missing') q.mid = [(q.A[0] + q.B[0]) / 2, (q.A[1] + q.B[1]) / 2];
      q.ans = q.kind === 'missing' ? q.B : q.mid;
      if (q.kind === 'plot') q.targets = [q.mid];
      q.ansR = [rat(q.ans[0]), rat(q.ans[1])];
      q.prompt = M.prompt(q);
      q.solution = M.solution(q);
      return q;
    });
  };

  const eq = (m, c) => 'y = ' + (m === 1 ? 'x' : m === -1 ? '−x' : N(m) + 'x') + (c > 0 ? ' + ' + c : ' − ' + Math.abs(c));
  M.eq = eq;
  M.prompt = function (q) {
    switch (q.kind) {
      case 'calc': return `Two ships are at <b>A${PT(q.A)}</b> and <b>B${PT(q.B)}</b>. Find the midpoint of AB.`;
      case 'graph': return 'Two ships, A and B, are on the grid. Read their coordinates, then <b>calculate</b> the midpoint of AB.';
      case 'plot': return `Ships at <b>A${PT(q.A)}</b> and <b>B${PT(q.B)}</b> will meet halfway. Calculate the midpoint on paper, then click that spot on the grid.`;
      case 'missing': return `<b>M${PT(q.mid)}</b> is the midpoint of AB. Ship A is at <b>A${PT(q.A)}</b>. Find the coordinates of B.`;
      case 'beam': return `Two ships sit on the beam <span class="kbd">${eq(q.m, q.c)}</span>, at x = <b>${N(q.A[0])}</b> and x = <b>${N(q.B[0])}</b>. Find the midpoint of the two ships.`;
    }
    return '';
  };

  /* ---------- parsing a point (fractions and decimals) ---------- */
  M.parsePoint = function (raw) {
    let t = String(raw == null ? '' : raw).trim().replace(/[−–—]/g, '-');
    if (!t) return null;
    t = t.replace(/^[\(\[]\s*/, '').replace(/\s*[\)\]]$/, '').replace(/\s*\/\s*/g, '/');
    const parts = t.split(/\s*[,;]\s*|\s+/).filter(Boolean);
    if (parts.length !== 2) return null;
    const out = [];
    for (const p of parts) {
      const u = P.parseAnswer(p);
      if (!u || u.kind !== 'num') return null;
      out.push({ n: u.r.n, d: u.r.d });
    }
    return out;
  };

  /* ---------- diagnostics ---------- */
  const val = (f) => f.n / f.d;
  M.diagnose = function (q, u) {
    const ux = val(u[0]), uy = val(u[1]), [tx, ty] = q.ans;
    if (ux === tx && uy === ty) return null;
    const [x1, y1] = q.A, [x2, y2] = q.B;
    if (q.kind === 'missing') {
      const [mx, my] = q.mid;
      if (ux === mx - x1 && uy === my - y1) return 'That is the step from A to M. B is a step of the same size <b>beyond</b> M, so double it.';
      if (ux === x1 + mx && uy === y1 + my) return 'You added A and M. Use the midpoint formula backwards: (x₁ + x₂) ÷ 2 = x of M.';
      if (ux === mx && uy === my) return 'That is the midpoint M, which was given. B is the other end.';
      if (ux === 2 * mx + x1 && uy === 2 * my + y1) return 'Check the sign: x₂ = 2 × (x of M) − x₁.';
      if (ux === tx) return 'Your x is right. Check y: (y₁ + y₂) ÷ 2 = y of M, so y₂ = 2 × (y of M) − y₁.';
      if (uy === ty) return 'Your y is right. Check x: (x₁ + x₂) ÷ 2 = x of M, so x₂ = 2 × (x of M) − x₁.';
      return 'Write the midpoint formula for x: (x₁ + x₂) ÷ 2 = x of M. Fill in what you know and solve for x₂. Do the same for y.';
    }
    if (ux === x1 + x2 && uy === y1 + y2) return 'You added the coordinates but didn’t halve them. Divide each sum by 2.';
    if ((ux === (x2 - x1) / 2 && uy === (y2 - y1) / 2) || (ux === (x1 - x2) / 2 && uy === (y1 - y2) / 2)) return 'You subtracted. The midpoint is the <b>average</b>: add the two x-values and halve, then add the two y-values and halve.';
    if (ux === ty && uy === tx && tx !== ty) return 'You have swapped x and y. The x-coordinate of the midpoint comes from the two x-values.';
    if (ux === x1 + x2 / 2 || uy === y1 + y2 / 2) return 'Add first, then halve: (x₁ + x₂) ÷ 2. Use brackets so the 2 divides the whole sum.';
    if (ux === tx) return 'Your x is right. Check y: (y₁ + y₂) ÷ 2. Watch the signs when a coordinate is negative.';
    if (uy === ty) return 'Your y is right. Check x: (x₁ + x₂) ÷ 2. Watch the signs when a coordinate is negative.';
    if (ux === -tx && uy === -ty) return 'Both signs are flipped. Check each addition, especially with negative numbers.';
    if (q.kind === 'beam' && (uy === (y1 + y2) / 2 + 0) === false && Math.abs(uy - ty) > 0) return 'Find the y-value of each ship first by substituting its x into the equation. Then average the two y-values.';
    return 'Use M = ((x₁ + x₂) ÷ 2, (y₁ + y₂) ÷ 2). Add the two x-values and halve, then do the same for y. Watch the signs.';
  };

  M.fieldSpecs = () => [{ label: 'Coordinates', ph: '(x, y)' }];
  M.evalTyped = function (q, raw) {
    const u = M.parsePoint(raw[0]);
    if (!u) return { status: 'invalid' };
    const ok = eqF(u[0], q.ansR[0]) && eqF(u[1], q.ansR[1]);
    return { status: ok ? 'correct' : 'wrong', items: [{ ok, diag: ok ? null : M.diagnose(q, u) }] };
  };

  /* plot: placed [[x,y]|null] for the single target */
  M.evalPlot = function (q, placed) {
    const u = placed[0];
    if (!u) return { status: 'invalid' };
    const ok = u[0] === q.mid[0] && u[1] === q.mid[1];
    return { status: ok ? 'correct' : 'wrong', items: [{ ok, diag: ok ? null : M.diagnose(q, [F(u[0]), F(u[1])]) }] };
  };

  M.nudge = function (q) {
    if (q.kind === 'missing') return 'Midpoint formula for x: (x₁ + x₂) ÷ 2 = x of M. Put in x of A and x of M, then solve for x₂. Repeat for y.';
    if (q.kind === 'beam') return 'Step 1: substitute each x into the equation to get the two y-values. Step 2: average the x-values and average the y-values.';
    return `x of M = (${N(q.A[0])} + ${br(q.B[0])}) ÷ 2 and y of M = (${N(q.A[1])} + ${br(q.B[1])}) ÷ 2. Work out the top line first.`;
  };

  /* ---------- worked solutions ---------- */
  const row = (l, t) => ({ l, t });
  M.solutionLines = function (q) {
    const L = [];
    const [x1, y1] = q.A, [x2, y2] = q.B;
    const formula = 'M = ((x₁ + x₂) ÷ 2, (y₁ + y₂) ÷ 2)';
    if (q.kind === 'missing') {
      const [mx, my] = q.mid;
      L.push(row('Given', `A${PT(q.A)}, midpoint M${PT(q.mid)}. Find B`));
      L.push(row('Method', 'M = ((x₁ + x₂) ÷ 2, (y₁ + y₂) ÷ 2). Put in what you know, then solve for x₂ and y₂'));
      L.push(row('Working', `x: (${N(x1)} + x₂) ÷ 2 = ${N(mx)}, so ${N(x1)} + x₂ = ${N(2 * mx)}, x₂ = ${N(2 * mx)} − ${br(x1)} = <b>${N(q.B[0])}</b>`));
      L.push(row('', `y: (${N(y1)} + y₂) ÷ 2 = ${N(my)}, so ${N(y1)} + y₂ = ${N(2 * my)}, y₂ = ${N(2 * my)} − ${br(y1)} = <b>${N(q.B[1])}</b>`));
      L.push(row('', `Check: (${N(x1)} + ${br(q.B[0])}) ÷ 2 = ${dec((x1 + q.B[0]) / 2)} and (${N(y1)} + ${br(q.B[1])}) ÷ 2 = ${dec((y1 + q.B[1]) / 2)} ✓`));
      L.push(row('Answer', `B<b>${PT(q.B)}</b>`));
      return L;
    }
    if (q.kind === 'graph') L.push(row('Given', `Reading the grid: A${PT(q.A)} and B${PT(q.B)}`));
    else if (q.kind === 'beam') {
      L.push(row('Given', `${eq(q.m, q.c)}, ships at x = ${N(x1)} and x = ${N(x2)}`));
    } else L.push(row('Given', `A${PT(q.A)} and B${PT(q.B)}`));
    L.push(row('Method', q.kind === 'beam' ? 'Substitute each x to find y. Then M = ((x₁ + x₂) ÷ 2, (y₁ + y₂) ÷ 2)' : formula));
    if (q.kind === 'beam') {
      L.push(row('Working', `x = ${N(x1)}: y = ${N(q.m)} × ${br(x1)} ${q.c > 0 ? '+ ' + q.c : '− ' + Math.abs(q.c)} = <b>${N(y1)}</b>, so A${PT(q.A)}`));
      L.push(row('', `x = ${N(x2)}: y = ${N(q.m)} × ${br(x2)} ${q.c > 0 ? '+ ' + q.c : '− ' + Math.abs(q.c)} = <b>${N(y2)}</b>, so B${PT(q.B)}`));
    }
    L.push(row(q.kind === 'beam' ? '' : 'Working', `x = (${plus(x1, x2)}) ÷ 2 = ${N(x1 + x2)} ÷ 2 = <b>${dec(q.mid[0])}</b>`));
    L.push(row('', `y = (${plus(y1, y2)}) ÷ 2 = ${N(y1 + y2)} ÷ 2 = <b>${dec(q.mid[1])}</b>`));
    L.push(row('Answer', q.kind === 'plot' ? `Mark <b>M${ptD(q.mid[0], q.mid[1])}</b> on your axes and label it` : `M<b>${ptD(q.mid[0], q.mid[1])}</b>`));
    return L;
  };
  M.solution = (q) => M.solutionLines(q).map((r) => `<span class="lbl">${r.l}</span><span class="tx">${r.t}</span>`);

  M.describe = function (q) {
    const given = q.kind === 'beam' ? `${eq(q.m, q.c)}<br>x = ${N(q.A[0])}, ${N(q.B[0])}` : q.kind === 'missing' ? `A${PT(q.A)}<br>M${PT(q.mid)}` : `A${PT(q.A)}<br>B${PT(q.B)}`;
    const answer = q.kind === 'missing' ? 'B' + PT(q.B) : q.kind === 'plot' ? 'click ' + ptD(q.mid[0], q.mid[1]) : 'M' + ptD(q.mid[0], q.mid[1]);
    return { given, answer, how: q.kind === 'plot' ? 'click on grid' : q.kind === 'graph' ? 'read from grid' : 'typed point' };
  };

  /* warm-up */
  M.practice = function () {
    const R = P.makeRng('PRAC|' + Math.random() + '|' + Date.now());
    let A, B;
    for (;;) { A = [R.int(-8, 8), R.int(-8, 8)]; B = [R.int(-8, 8), R.int(-8, 8)]; if (A[0] !== B[0] || A[1] !== B[1]) break; }
    const q = { kind: 'calc', A, B, mid: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] };
    q.ans = q.mid; q.ansR = [rat(q.mid[0]), rat(q.mid[1])];
    q.solution = M.solution(q);
    return q;
  };
})(typeof window !== 'undefined' ? window : globalThis);
