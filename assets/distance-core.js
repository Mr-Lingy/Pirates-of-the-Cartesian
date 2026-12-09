/* Distance module (manual 2.9): distance between two points using Pythagoras. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const D = (P.distance = {});
  D.PREFIX = 'DST';
  D.COUNT = 8;
  const N = P.n, PT = P.pt;

  const TITLES = ['Straight line', 'Range finder', 'Across the lines', 'Read the radar', 'Exact range', 'Rounded range', 'Which is closer?', 'Along the beam'];
  const CATS = ['distance along a horizontal or vertical line', 'distance (whole number)', 'distance (negative coordinates)', 'distance from a grid', 'distance as an exact surd',
    'distance to 1 decimal place', 'two distances from a target', 'distance between two points on a beam'];

  const br = (x) => (x < 0 ? '(' + N(x) + ')' : String(x));
  const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]];
  const isSq = (n) => Number.isInteger(Math.sqrt(n));
  const sqfree = (n) => { for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) return false; return true; };
  // split d2 = k^2 * n with n squarefree
  const simp = (d2) => { let k = 1, n = d2; for (let f = 2; f * f <= n; f++) while (n % (f * f) === 0) { n /= f * f; k *= f; } return { k, n }; };
  const surdText = (d2) => { const s = simp(d2); return s.n === 1 ? String(s.k) : (s.k > 1 ? s.k : '') + '√' + s.n; };
  D.surdText = surdText;
  const d1 = (d2) => Math.sqrt(d2).toFixed(1);

  /* ---------- generator ---------- */
  D.generate = function (seed) {
    seed = P.cleanSeed(seed);
    const R = P.makeRng(D.PREFIX + '|' + seed);
    const sg = () => (R.f() < 0.5 ? -1 : 1);
    const qs = [];
    const place = (lo, hi, dx, dy, sx, sy) => {   // random A so that B = A + (sx*dx, sy*dy) stays in [lo,hi]
      for (let t = 0; t < 400; t++) {
        const A = [R.int(lo, hi), R.int(lo, hi)], B = [A[0] + sx * dx, A[1] + sy * dy];
        if (Math.abs(B[0]) <= hi && Math.abs(B[1]) <= hi && B[0] >= lo && B[1] >= lo) return [A, B];
      }
      return [[0, 0], [sx * dx, sy * dy]];
    };
    const orient = (tr) => (R.f() < 0.5 ? [tr[0], tr[1]] : [tr[1], tr[0]]);

    // 1 horizontal / vertical
    { const L = R.int(2, 9), horiz = R.f() < 0.5, a = sg() * R.int(0, 5), b = sg() * R.int(0, 5), v = sg() * R.int(0, 6);
      const A = horiz ? [a, v] : [v, a], B = horiz ? [a + L, v] : [v, a + L];
      qs.push({ kind: 'calc', mode: 'int', A, B }); }
    // 2 triple, positive
    { const tr = R.pick(TRIPLES), [dx, dy] = orient(tr), [A, B] = place(1, 14, dx, dy, 1, 1);
      qs.push({ kind: 'calc', mode: 'int', A, B }); }
    // 3 triple, negatives
    { for (;;) {
        const tr = R.pick(TRIPLES.slice(0, 3)), [dx, dy] = orient(tr), [A, B] = place(-9, 9, dx, dy, sg(), sg());
        if ((A[0] < 0 || B[0] < 0) && (A[1] < 0 || B[1] < 0) && (A[0] * B[0] < 0 || A[1] * B[1] < 0)) { qs.push({ kind: 'calc', mode: 'int', A, B }); break; }
      } }
    // 4 graph (fits +-6)
    { const tr = R.pick([[3, 4, 5], [3, 4, 5], [6, 8, 10]]), [dx, dy] = orient(tr), [A, B] = place(-6, 6, dx, dy, sg(), sg());
      qs.push({ kind: 'graph', mode: 'int', A, B }); }
    // 5 exact surd (squarefree, not a perfect square)
    { for (;;) {
        const dx = R.int(1, 7), dy = R.int(1, 7), d2 = dx * dx + dy * dy;
        if (!isSq(d2) && sqfree(d2)) { const [A, B] = place(-8, 8, dx, dy, sg(), sg()); qs.push({ kind: 'calc', mode: 'surd', A, B }); break; }
      } }
    // 6 decimal, 1 d.p.
    { for (;;) {
        const dx = R.int(2, 9), dy = R.int(2, 9), d2 = dx * dx + dy * dy;
        if (!isSq(d2)) { const [A, B] = place(-9, 9, dx, dy, sg(), sg()); qs.push({ kind: 'calc', mode: 'dp1', A, B }); break; }
      } }
    // 7 two distances from a target
    { for (;;) {
        const T = [R.int(-6, 6), R.int(-6, 6)];
        const mk = () => { const dx = sg() * R.int(0, 7), dy = sg() * R.int(0, 7); return [T[0] + dx, T[1] + dy]; };
        const A = mk(), B = mk();
        const dA = Math.hypot(A[0] - T[0], A[1] - T[1]), dB = Math.hypot(B[0] - T[0], B[1] - T[1]);
        if (dA > 0 && dB > 0 && Math.abs(dA - dB) > 0.3 && A[0] !== B[0] && Math.abs(A[0]) <= 8 && Math.abs(B[0]) <= 8 && Math.abs(A[1]) <= 8 && Math.abs(B[1]) <= 8) { qs.push({ kind: 'two', mode: 'either', T, A, B }); break; }
      } }
    // 8 two points on a beam
    { for (;;) {
        const m = sg() * R.int(1, 3), c = sg() * R.int(1, 6), x1 = R.int(-5, 2), L = R.int(2, 4), x2 = x1 + L;
        const A = [x1, m * x1 + c], B = [x2, m * x2 + c];
        qs.push({ kind: 'beam', mode: 'either', m, c, A, B }); break;
      } }

    return qs.map((q, i) => {
      q.n = i + 1; q.title = TITLES[i]; q.cat = CATS[i];
      if (q.kind === 'two') {
        q.pairs = [[q.T, q.A], [q.T, q.B]];
      } else q.pairs = [[q.A, q.B]];
      q.d2s = q.pairs.map(([p, r]) => (r[0] - p[0]) ** 2 + (r[1] - p[1]) ** 2);
      q.prompt = D.prompt(q);
      q.solution = D.solution(q);
      return q;
    });
  };

  const eq = (m, c) => 'y = ' + (m === 1 ? 'x' : m === -1 ? '−x' : N(m) + 'x') + (c > 0 ? ' + ' + c : ' − ' + Math.abs(c));
  D.eq = eq;
  const modeNote = { int: '', surd: ' Leave your answer as a surd (a square root), like <span class="kbd">√13</span>.', dp1: ' Give your answer to 1 decimal place.', either: ' Give an exact surd (like <span class="kbd">2√5</span>) or a decimal to 1 decimal place.' };
  D.prompt = function (q) {
    switch (q.kind) {
      case 'calc': return `Ship A is at <b>A${PT(q.A)}</b> and ship B is at <b>B${PT(q.B)}</b>. Calculate the distance AB.${modeNote[q.mode]}`;
      case 'graph': return 'Two ships, A and B, are on the grid. Read their coordinates, then <b>calculate</b> the distance AB.' + modeNote[q.mode];
      case 'two': return `The target is at <b>T${PT(q.T)}</b>. Ship A is at <b>A${PT(q.A)}</b> and ship B is at <b>B${PT(q.B)}</b>. Calculate TA and TB.` + modeNote.either;
      case 'beam': return `Two ships sit on the beam <span class="kbd">${eq(q.m, q.c)}</span>, at x = <b>${N(q.A[0])}</b> and x = <b>${N(q.B[0])}</b>. Calculate the distance between the ships.` + modeNote.either;
    }
    return '';
  };

  /* ---------- parsing an answer: whole, decimal or surd ---------- */
  // returns {val, surd:{k,n}|null, decimal:bool} | null
  D.parseDist = function (raw) {
    let t = String(raw == null ? '' : raw).trim().toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/[*×]/g, '');
    t = t.replace(/^d=/, '').replace(/^ab=|^ta=|^tb=/, '');
    if (!t) return null;
    let m;
    if ((m = t.match(/^(\d*)(?:√|sqrt|root)\(?(\d+)\)?$/))) {
      const k = m[1] === '' ? 1 : parseInt(m[1], 10), n = parseInt(m[2], 10);
      return { val: k * Math.sqrt(n), surd: { k, n }, decimal: false };
    }
    const u = P.parseAnswer(t);
    if (u && u.kind === 'num') return { val: u.val, surd: null, decimal: !!(u.decimal), frac: u.frac };
    return null;
  };

  // check one distance answer. d2 = true squared distance. returns {ok, msg, note}
  D.checkOne = function (raw, d2, mode, ctx) {
    const u = D.parseDist(raw);
    if (!u) return { invalid: true };
    const tv = Math.sqrt(d2), perfect = isSq(d2);
    const exactSurd = u.surd && u.surd.k * u.surd.k * u.surd.n === d2;
    const tolOK = Math.abs(u.val - tv) <= 0.05 + 1e-9;
    const isInt = !u.surd && !u.decimal && !u.frac;
    let ok = false, note = '';
    if (mode === 'int') ok = !u.surd && u.val === tv;
    else if (mode === 'surd') {
      ok = !!exactSurd || (perfect && u.val === tv && isInt);
      if (ok && u.surd && u.surd.n !== simp(d2).n) note = ` Simplest form: ${surdText(d2)}.`;
    } else if (mode === 'dp1') ok = !u.surd && tolOK;
    else { ok = exactSurd || (!u.surd && tolOK) || (perfect && u.val === tv); if (ok && u.surd && (u.surd.n !== simp(d2).n)) note = ` Simplest form: ${surdText(d2)}.`; }
    if (ok) return { ok: true, note };
    return { ok: false, msg: D.diagnose(u, d2, mode, ctx) };
  };

  D.diagnose = function (u, d2, mode, ctx) {
    const tv = Math.sqrt(d2), v = u.val;
    const [p, r] = ctx.pair, dx = r[0] - p[0], dy = r[1] - p[1];
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    if (mode === 'surd' && !u.surd && !(isSq(d2))) return 'Leave the answer as an exact square root, like √13. Do not turn it into a decimal.';
    if (mode === 'dp1' && u.surd) return 'That is the exact value. Use a calculator to turn it into a decimal and round to 1 decimal place.';
    if (v < 0) return 'A distance can’t be negative. Squaring makes every term positive.';
    if (near(v, Math.abs(dx) + Math.abs(dy)) && dx !== 0 && dy !== 0) return 'You added the two differences. Square each one first, add the squares, then take the square root.';
    if (near(v, d2)) return 'That is d², before the square root. Take the square root to get d.';
    if (near(v, Math.hypot(p[0] + r[0], p[1] + r[1])) && (p[0] < 0 || r[0] < 0 || p[1] < 0 || r[1] < 0)) return 'Subtract the x-values and subtract the y-values. Watch the negatives: 3 − (−2) = 5.';
    if ((near(v, Math.abs(dx)) && dy !== 0) || (near(v, Math.abs(dy)) && dx !== 0)) return 'That is only the horizontal (or only the vertical) distance. You need both, then Pythagoras.';
    if (mode !== 'surd' && Math.abs(v - tv) < 0.2 && !u.surd) return 'Close. Check the rounding to 1 decimal place.';
    return 'Use d = √((x₂ − x₁)² + (y₂ − y₁)²). Subtract, square, add, then square root.';
  };

  D.fieldSpecs = function (q) {
    const ph = { int: 'e.g. 13', surd: 'e.g. √13', dp1: 'e.g. 6.4', either: 'e.g. 4.5 or 2√5' }[q.mode];
    if (q.kind === 'two') return [{ label: 'Distance TA', ph }, { label: 'Distance TB', ph }];
    return [{ label: 'Distance d', ph }];
  };
  D.evalTyped = function (q, raws) {
    const items = [];
    for (let i = 0; i < q.pairs.length; i++) {
      const r = D.checkOne(raws[i], q.d2s[i], q.mode, { pair: q.pairs[i] });
      if (r.invalid) return { status: 'invalid' };
      items.push({ ok: r.ok, diag: r.msg, note: r.note || '' });
    }
    return { status: items.every((i) => i.ok) ? 'correct' : 'wrong', items };
  };
  D.missMessage = function (q, r) {
    if (r.items.length === 1) return r.items[0].diag;
    return r.items.map((it, i) => `${['TA', 'TB'][i]}: ${it.ok ? 'correct.' : it.diag}`).join('<br>');
  };
  D.nudge = function (q) {
    const [p, r] = q.pairs[0];
    if (q.kind === 'beam') return 'Step 1: substitute each x into the equation to get the two y-values. Step 2: use the distance formula on the two points.';
    if (q.kind === 'two') return `For TA: x₂ − x₁ = ${N(q.A[0])} − ${br(q.T[0])} and y₂ − y₁ = ${N(q.A[1])} − ${br(q.T[1])}. Square both, add, then square root. Do the same for TB.`;
    return `x-difference = ${N(r[0])} − ${br(p[0])} and y-difference = ${N(r[1])} − ${br(p[1])}. Square both, add them, then take the square root.`;
  };

  /* ---------- worked solutions ---------- */
  const row = (l, t) => ({ l, t });
  const ansText = (d2, mode) => {
    if (isSq(d2)) return `<b>${Math.sqrt(d2)}</b>`;
    if (mode === 'surd') return `<b>${surdText(d2)}</b>`;
    if (mode === 'dp1') return `√${d2} = <b>${d1(d2)}</b> (1 d.p.)`;
    return `<b>${surdText(d2)}</b> ≈ ${d1(d2)} (1 d.p.)`;
  };
  function workFor(p, r, d2, mode, name) {
    const [x1, y1] = p, [x2, y2] = r, dx = x2 - x1, dy = y2 - y1;
    const L = [];
    L.push(`${name ? name + ': ' : ''}x₂ − x₁ = ${N(x2)} − ${br(x1)} = <b>${N(dx)}</b>, y₂ − y₁ = ${N(y2)} − ${br(y1)} = <b>${N(dy)}</b>`);
    L.push(`d = √(${br(dx)}² + ${br(dy)}²) = √(${dx * dx} + ${dy * dy}) = √${d2}`);
    const s = simp(d2);
    if (!isSq(d2) && s.k > 1) L.push(`√${d2} = √(${s.k * s.k} × ${s.n}) = ${s.k}√${s.n}`);
    return { L, ans: ansText(d2, mode) };
  }
  D.solutionLines = function (q) {
    const L = [];
    const formula = 'd = √((x₂ − x₁)² + (y₂ − y₁)²)';
    const W = (t) => L.push(row(L.some((x) => x.l === 'Working') ? '' : 'Working', t));
    if (q.kind === 'graph') L.push(row('Given', `Reading the grid: A${PT(q.A)} and B${PT(q.B)}`));
    else if (q.kind === 'two') L.push(row('Given', `T${PT(q.T)}, A${PT(q.A)}, B${PT(q.B)}`));
    else if (q.kind === 'beam') L.push(row('Given', `${eq(q.m, q.c)}, ships at x = ${N(q.A[0])} and x = ${N(q.B[0])}`));
    else L.push(row('Given', `A${PT(q.A)} and B${PT(q.B)}`));
    L.push(row('Method', q.kind === 'beam' ? 'Substitute each x to find y. Then ' + formula : formula));
    if (q.kind === 'beam') {
      W(`x = ${N(q.A[0])}: y = ${N(q.m)} × ${br(q.A[0])} ${q.c > 0 ? '+ ' + q.c : '− ' + Math.abs(q.c)} = <b>${N(q.A[1])}</b>, so A${PT(q.A)}`);
      W(`x = ${N(q.B[0])}: y = ${N(q.m)} × ${br(q.B[0])} ${q.c > 0 ? '+ ' + q.c : '− ' + Math.abs(q.c)} = <b>${N(q.B[1])}</b>, so B${PT(q.B)}`);
    }
    const names = q.kind === 'two' ? ['TA', 'TB'] : [''];
    q.pairs.forEach(([p, r], i) => {
      const w = workFor(p, r, q.d2s[i], q.mode, q.kind === 'two' ? names[i] : '');
      w.L.forEach((t) => W(t));
      L.push(row(i === 0 ? 'Answer' : '', (q.kind === 'two' ? names[i] + ' = ' : 'd = ') + w.ans));
    });
    if (q.kind === 'two') { const dA = Math.sqrt(q.d2s[0]), dB = Math.sqrt(q.d2s[1]); L.push(row('', `${dA < dB ? 'Ship A' : 'Ship B'} is closer`)); }
    return L;
  };
  D.solution = (q) => D.solutionLines(q).map((r) => `<span class="lbl">${r.l}</span><span class="tx">${r.t}</span>`);

  D.describe = function (q) {
    const given = q.kind === 'two' ? `T${PT(q.T)}<br>A${PT(q.A)}<br>B${PT(q.B)}` : q.kind === 'beam' ? `${eq(q.m, q.c)}<br>x = ${N(q.A[0])}, ${N(q.B[0])}` : `A${PT(q.A)}<br>B${PT(q.B)}`;
    const t = (d2) => (isSq(d2) ? String(Math.sqrt(d2)) : surdText(d2) + ' ≈ ' + d1(d2));
    const answer = q.kind === 'two' ? `TA = ${t(q.d2s[0])}<br>TB = ${t(q.d2s[1])}` : t(q.d2s[0]);
    return { given, answer, how: q.kind === 'graph' ? 'read from grid' : 'typed distance' };
  };

  /* warm-up / scaffold practice: a pair with a mix of whole and surd distances */
  D.practice = function () {
    const R = P.makeRng('PRAC|' + Math.random() + '|' + Date.now());
    const sg = () => (R.f() < 0.5 ? -1 : 1);
    let A, B;
    for (;;) {
      const dx = sg() * R.int(1, 8), dy = sg() * R.int(1, 8);
      A = [R.int(-6, 6), R.int(-6, 6)]; B = [A[0] + dx, A[1] + dy];
      if (Math.abs(B[0]) <= 9 && Math.abs(B[1]) <= 9) break;
    }
    const q = { kind: 'calc', mode: 'either', A, B, pairs: [[A, B]] };
    q.d2s = [(B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2];
    q.solution = D.solution(q);
    return q;
  };
})(typeof window !== 'undefined' ? window : globalThis);
