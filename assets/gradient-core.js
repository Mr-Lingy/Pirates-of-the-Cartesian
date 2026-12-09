/* Gradient module: question generator, answer checking, hints, worked solutions.
   Pure logic: used by the student page and the teacher decoder. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const G = (P.gradient = {});
  G.PREFIX = 'GRD';
  G.COUNT = 8;
  const { n: N, np: NP, pt: PT } = P;

  const SHIPS = ['Destroyer', 'Cruiser', 'Submarine', 'Patrol boat', 'Carrier', 'Battleship'];
  const POOLS = {
    posInt: [[1, 1], [2, 1], [3, 1]],           // [rise, run] steps
    negInt: [[-1, 1], [-2, 1], [-3, 1]],
    posFrac: [[1, 2], [1, 3], [2, 3], [3, 2], [3, 4], [4, 3], [2, 5]],
    negFrac: [[-1, 2], [-1, 3], [-2, 3], [-3, 2], [-3, 4], [-4, 3], [-2, 5]],
  };
  const TITLES = [
    'First light', 'Leaning down', 'Between the squares', 'Down and fractional',
    'Camera offline', 'Below the waterline', 'Holding formation', 'Straight up',
  ];

  // place two lattice points on a line with step (dy,dx), inside -6..6
  function place(R, dy, dx) {
    for (const k of R.shuffle([1, 2])) {
      const sx = k * dx, sy = k * dy, opts = [];
      for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) {
        const x2 = x + sx, y2 = y + sy;
        if (x2 <= 6 && y2 >= -6 && y2 <= 6) opts.push([[x, y], [x2, y2]]);
      }
      if (opts.length) return R.pick(opts);
    }
    return [[0, 0], [dx, dy]];
  }

  function coordsPair(R, allPositive) {
    for (let i = 0; i < 2000; i++) {
      const lo = allPositive ? 1 : -9;
      const p1 = [R.int(lo, 9), R.int(lo, 9)], p2 = [R.int(lo, 9), R.int(lo, 9)];
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
      if (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) continue;
      if (Math.abs(dx) < 2 || Math.abs(dx) > 10 || Math.abs(dy) > 10) continue;
      const m = P.reduce(dy, dx);
      if (m.d > 5 || Math.abs(m.n) > 6) continue;
      if (!allPositive) {
        const negX = p1[0] < 0 || p2[0] < 0, negY = p1[1] < 0 || p2[1] < 0;
        if (!(negX && negY)) continue;
        if (!(p1[0] < 0 && p2[1] < 0) && !(p2[0] < 0 && p1[1] < 0)) continue; // at least one double-negative subtraction
      }
      return [p1, p2];
    }
    return [[1, 2], [4, 8]];
  }

  G.generate = function (seed) {
    seed = P.cleanSeed(seed);
    const R = P.makeRng(G.PREFIX + '|' + seed);
    const qs = [];
    const names = () => { const a = R.pick(SHIPS); let b = R.pick(SHIPS); while (b === a) b = R.pick(SHIPS); return [a, b]; };
    const add = (kind, cat, p1, p2) => {
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
      const m = dx === 0 ? { undef: true } : P.reduce(dy, dx);
      qs.push({ n: qs.length + 1, title: TITLES[qs.length], kind, cat, p1, p2, names: names(), m });
    };
    // graph questions, ordered left to right
    const graphQ = (cat, pool) => { const [dy, dx] = R.pick(POOLS[pool]); const [a, b] = place(R, dy, dx); add('graph', cat, a, b); };
    graphQ('positive whole', 'posInt');
    graphQ('negative whole', 'negInt');
    graphQ('positive fraction', 'posFrac');
    graphQ('negative fraction', 'negFrac');
    // coordinates only
    let c = coordsPair(R, true); if (R.f() < 0.5) c = [c[1], c[0]]; add('coords', 'coordinates, first quadrant', c[0], c[1]);
    c = coordsPair(R, false); if (R.f() < 0.5) c = [c[1], c[0]]; add('coords', 'coordinates with negatives', c[0], c[1]);
    // zero and undefined gradient (shown either way round)
    const row = R.int(-6, 6), xa = R.int(-6, 4), xb = R.int(xa + 2, 6);
    const zp = R.f() < 0.5 ? [[xa, row], [xb, row]] : [[xb, row], [xa, row]];
    add(R.f() < 0.5 ? 'graph' : 'coords', 'zero gradient', zp[0], zp[1]);
    if (qs[6].kind === 'graph' && zp[0][0] > zp[1][0]) { qs[6].p1 = zp[1]; qs[6].p2 = zp[0]; }
    const col = R.int(-6, 6), ya = R.int(-6, 4), yb = R.int(ya + 2, 6);
    const up = R.f() < 0.5 ? [[col, ya], [col, yb]] : [[col, yb], [col, ya]];
    add(R.f() < 0.5 ? 'graph' : 'coords', 'undefined gradient', up[0], up[1]);

    qs.forEach((q) => {
      const [A, B] = q.names;
      q.prompt = q.kind === 'graph'
        ? `A laser beam passes through the ${A} (A) and the ${B} (B). Find the gradient of the beam.`
        : `The camera feed is down, but radar has both ships. ${A} (A): ${PT(q.p1)}. ${B} (B): ${PT(q.p2)}. Find the gradient of the beam through both.`;
      q.solution = G.solution(q);
    });
    return qs;
  };

  /* ---------- checking ---------- */
  const isRepeating = (m) => { let d = m.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d !== 1; };

  G.isCorrect = function (q, u) {
    if (!u) return false;
    if (q.m.undef) return u.kind === 'undef';
    if (u.kind !== 'num') return false;
    if (u.r.n === q.m.n && u.r.d === q.m.d) return true;
    // rounded decimals for non-terminating gradients like 2/3
    if (u.decimal && u.dp >= 2 && isRepeating(q.m) && Math.abs(u.val - q.m.n / q.m.d) <= 0.0051) return true;
    return false;
  };

  /* A short, specific nudge based on the most common slips. Never gives the answer. */
  G.diagnose = function (q, u) {
    const [x1, y1] = q.p1, [x2, y2] = q.p2, rise = y2 - y1, run = x2 - x1;
    if (u.kind === 'divzero') {
      return q.m.undef
        ? 'You can’t divide by zero. Check the run for this beam. What do we call a gradient when the run is 0?'
        : 'A zero on the bottom can’t be right here. Re-check your run (the sideways change).';
    }
    if (q.m.undef) {
      if (u.kind === 'num' && u.val === 0) return 'Zero goes on the bottom here, not the top. When the run is 0 the fraction can’t be worked out. What word describes that?';
      return 'Look at the run between the ships. When the run is 0 you can’t divide by it. What word describes that?';
    }
    if (u.kind === 'undef') {
      return q.m.n === 0
        ? 'Not undefined. This beam is flat, so the rise is 0, and 0 divided by anything is a number you know.'
        : 'This beam is not straight up and down, so the run isn’t 0. The gradient can be worked out. Re-check your run.';
    }
    if (q.m.n === 0) return 'This beam doesn’t go up or down at all. What is the rise?';
    const mv = q.m.n / q.m.d, uv = u.val;
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    if (near(uv, -mv)) {
      return q.kind === 'graph'
        ? 'Right size, wrong sign. Reading left to right, does the beam go up or down?'
        : 'Right size, wrong sign. Did you subtract in the same order on the top and the bottom?';
    }
    if (near(uv * mv, 1)) return 'That’s run ÷ rise, upside down. Gradient is rise over run. Which one goes on top?';
    if (near(uv * mv, -1)) return 'Upside down and the wrong sign. Gradient is rise over run, and the sign comes from whether the beam goes up or down.';
    if (near(Math.abs(uv), Math.abs(rise)) || near(Math.abs(uv), Math.abs(run))) return 'That looks like only the rise or only the run. Gradient compares them: rise ÷ run.';
    if (q.kind === 'coords' && x1 + x2 !== 0 && near(uv, (y1 + y2) / (x1 + x2))) {
      return 'It looks like you added the coordinates. Gradient uses the change between them, so subtract.';
    }
    return null;
  };

  G.nudgeCoords = function (q) {
    return q.kind === 'graph'
      ? `Check your readings: A is at ${PT(q.p1)} and B is at ${PT(q.p2)}. Now find the rise and run from A to B.`
      : `Set it out on paper: point 1 = ${PT(q.p1)}, point 2 = ${PT(q.p2)}. Rise = y₂ − y₁ and run = x₂ − x₁.`;
  };

  /* ---------- worked solution: the same four-line set-out students use on paper ----------
     Given / Method / Working / Answer. Each entry is {l: label, t: html}. */
  G.solutionLines = function (q) {
    const [x1, y1] = q.p1, [x2, y2] = q.p2, rise = y2 - y1, run = x2 - x1;
    const L = [];
    L.push({ l: 'Given', t: `A${PT(q.p1)} and B${PT(q.p2)}` });
    L.push({ l: 'Method', t: 'm = rise \u00F7 run = (y\u2082 \u2212 y\u2081) \u00F7 (x\u2082 \u2212 x\u2081)' });
    L.push({ l: 'Working', t: `rise = ${NP(y2)} \u2212 ${NP(y1)} = <b>${N(rise)}</b>` });
    L.push({ l: '', t: `run = ${NP(x2)} \u2212 ${NP(x1)} = <b>${N(run)}</b>` });
    if (run === 0) {
      L.push({ l: '', t: `m = ${N(rise)} \u00F7 0, which can\u2019t be calculated` });
      L.push({ l: 'Answer', t: 'm is <b>undefined</b> (a vertical line)' });
    } else if (rise === 0) {
      L.push({ l: '', t: `m = 0 \u00F7 ${N(run)} = 0` });
      L.push({ l: 'Answer', t: 'm = <b>0</b> (a flat line)' });
    } else {
      const fr = (rise < 0) !== (run < 0) ? P.MINUS + P.fracHTML(Math.abs(rise), Math.abs(run)) : P.fracHTML(Math.abs(rise), Math.abs(run));
      L.push({ l: '', t: `m = ${rise < 0 && run < 0 ? NP(rise) + ' \u00F7 ' + NP(run) + ' = ' : ''}${fr}` });
      L.push({ l: 'Answer', t: `m = <b>${P.gHTML(q.m)}</b>${P.gcd(rise, run) > 1 ? ' (simplified)' : ''}` });
    }
    return L;
  };
  G.solution = function (q) {
    return G.solutionLines(q).map((r) => (r.l ? `<span class="lbl">${r.l}</span>` : '<span class="lbl"></span>') + `<span class="tx">${r.t}</span>`);
  };

  /* a single coordinates-only question for the briefing practice (random each time) */
  G.practice = function () {
    const R = P.makeRng('PRAC|' + Math.random() + '|' + Date.now());
    let c = coordsPair(R, R.f() < 0.4);
    if (R.f() < 0.5) c = [c[1], c[0]];
    const kind = R.f();
    if (kind < 0.12) c = [[c[0][0], c[0][1]], [c[1][0], c[0][1]]];       // flat
    else if (kind < 0.24) c = [[c[0][0], c[0][1]], [c[0][0], c[1][1]]];  // vertical
    const dx = c[1][0] - c[0][0], dy = c[1][1] - c[0][1];
    const q = { kind: 'coords', p1: c[0], p2: c[1], names: ['A', 'B'], m: dx === 0 ? { undef: true } : P.reduce(dy, dx) };
    if (dx === 0 && dy === 0) return G.practice();
    q.solution = G.solution(q);
    return q;
  };

  G.describe = function (q) {
    return { given: `A${PT(q.p1)}<br>B${PT(q.p2)}`, answer: P.gHTML(q.m), how: q.kind === 'graph' ? 'shown on graph' : 'no graph' };
  };

  G.fireMessage = { hit1: 'Direct hit.', hit2: 'Hit on the second shot.', hit3: 'Hit on the last shot.' };
})(typeof window !== 'undefined' ? window : globalThis);
