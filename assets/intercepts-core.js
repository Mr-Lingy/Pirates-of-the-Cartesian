/* Intercepts module (manual 2.4): read, calculate and plot x- and y-intercepts. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const I = (P.intercepts = {});
  I.PREFIX = 'INT';
  I.COUNT = 8;
  const N = P.n;

  const TITLES = ['Where it crosses y', 'Where it crosses x', 'Set x to zero', 'Set y to zero', 'Mark both crossings', 'Between the squares', 'Both crossings', 'Hidden rule'];
  const CATS = ['read y-intercept from graph', 'read x-intercept from graph', 'calculate y-intercept', 'calculate x-intercept (whole number)',
    'calculate and plot both intercepts', 'calculate x-intercept (fraction)', 'calculate both intercepts', 'challenge: ay = bx + d'];

  /* ---------- number formatting ---------- */
  const fr = (f) => (f.d === 1 ? N(f.n) : N(f.n) + '/' + f.d);
  const frH = (f) => P.gHTML(f);
  const br = (x) => (x < 0 ? '(' + N(x) + ')' : String(x));
  const ptT = (x, y) => '(' + fr(x) + ', ' + fr(y) + ')';
  const F = (n, d) => P.reduce(n, d || 1);
  I.eqText = function (m, c) {
    let s = 'y = ' + (m === 1 ? 'x' : m === -1 ? '−x' : N(m) + 'x');
    if (c > 0) s += ' + ' + c; else if (c < 0) s += ' − ' + Math.abs(c);
    return s;
  };
  const eq2 = (a, b, d) => `${a}y = ${b === 1 ? '' : b === -1 ? '−' : N(b)}x${d > 0 ? ' + ' + d : ' − ' + Math.abs(d)}`;

  /* ---------- generator ---------- */
  I.generate = function (seed) {
    seed = P.cleanSeed(seed);
    const R = P.makeRng(I.PREFIX + '|' + seed);
    const sg = () => (R.f() < 0.5 ? -1 : 1);
    const qs = [];
    const base = (o) => Object.assign({ a: 1 }, o);

    // 1 read y-intercept from graph (lattice-friendly slopes)
    { const m = R.pick([1, 2, 3, -1, -2, -3, 0.5, -0.5]), c = sg() * R.int(1, 6);
      qs.push(base({ kind: 'readY', m, c })); }
    // 2 read x-intercept from graph: line through (x0, 0)
    { for (;;) {
        const m = R.pick([1, 2, 3, -1, -2, -3, 0.5, -0.5]), x0 = sg() * R.int(1, 5), c = -m * x0;
        if (Math.abs(c) <= 6 && Number.isInteger(c) && c !== 0) { qs.push(base({ kind: 'readX', m, c, x0 })); break; }
      } }
    // 3 calculate y-intercept
    { const m = sg() * R.int(1, 6), c = sg() * R.int(1, 9);
      qs.push(base({ kind: 'calcY', m, c })); }
    // 4 calculate x-intercept, whole number
    { const m = sg() * R.int(2, 5), x0 = sg() * R.int(1, 5), c = -m * x0;
      qs.push(base({ kind: 'calcX', m, c })); }
    // 5 calculate and plot both (integer, on the grid)
    { for (;;) {
        const m = sg() * R.int(1, 3), x0 = sg() * R.int(1, 5), c = -m * x0;
        if (Math.abs(c) <= 6) { qs.push(base({ kind: 'plot', m, c, targets: [[0, c], [x0, 0]], labels: ['Y', 'X'] })); break; }
      } }
    // 6 x-intercept is a fraction
    { for (;;) {
        const m = sg() * R.int(2, 6), c = sg() * R.int(1, 9);
        if (c % m !== 0) { qs.push(base({ kind: 'calcX', m, c, frac: true })); break; }
      } }
    // 7 both intercepts (any)
    { for (;;) {
        const m = sg() * R.int(2, 5), c = sg() * R.int(1, 9);
        if (c % m !== 0 || R.f() < 0.3) { qs.push(base({ kind: 'both', m, c })); break; }
      } }
    // 8 challenge: a y = b x + d
    { const a = R.pick([2, 3, 4, 5]), m = sg() * R.int(1, 5), c = sg() * R.int(1, 6);
      qs.push(base({ kind: 'both', m, c, a, b: a * m, d: a * c, chal: true })); }

    return qs.map((q, i) => {
      q.n = i + 1; q.title = TITLES[i]; q.cat = CATS[i]; q.lite = q.kind === 'readY' || q.kind === 'readX';
      q.yi = F(q.c, 1);                      // y-intercept y-value
      q.xi = q.m === 0 ? null : F(-q.c, q.m); // x-intercept x-value
      q.answers = [];
      if (q.kind === 'readY' || q.kind === 'calcY') q.answers = [[F(0), q.yi]];
      else if (q.kind === 'readX' || q.kind === 'calcX') q.answers = [[q.xi, F(0)]];
      else if (q.kind === 'both') q.answers = [[F(0), q.yi], [q.xi, F(0)]];
      if (q.kind === 'plot') q.targets = [[0, q.c], [q.targets[1][0], 0]];
      q.prompt = I.prompt(q);
      q.solution = I.solution(q);
      return q;
    });
  };

  const rule = (q) => (q.a > 1 ? eq2(q.a, q.b, q.d) : I.eqText(q.m, q.c));
  I.rule = rule;

  I.prompt = function (q) {
    switch (q.kind) {
      case 'readY': return 'The laser beam crosses the y-axis somewhere. Write the coordinates of the <b>y-intercept</b>, like <span class="kbd">(0, 4)</span>.';
      case 'readX': return 'The laser beam crosses the x-axis somewhere. Write the coordinates of the <b>x-intercept</b>, like <span class="kbd">(3, 0)</span>.';
      case 'calcY': return `Calculate the <b>y-intercept</b> of <span class="kbd">${rule(q)}</span>. Write it as a point.`;
      case 'calcX': return `Calculate the <b>x-intercept</b> of <span class="kbd">${rule(q)}</span>. Write it as a point${q.frac ? ' (a fraction is fine)' : ''}.`;
      case 'plot': return `Calculate both intercepts of <span class="kbd">${rule(q)}</span> on paper. Then place ship Y on the y-intercept and ship X on the x-intercept.`;
      case 'both': return q.chal
        ? `Find both intercepts of <span class="kbd">${rule(q)}</span>. Fractions are fine.`
        : `Calculate both intercepts of <span class="kbd">${rule(q)}</span>. Fractions are fine.`;
    }
    return '';
  };

  /* ---------- parsing a point that may contain fractions ---------- */
  // "(−2/3, 0)" -> [{n,d},{n,d}] | null | 'single' (one number only) | 'nonum'
  I.parsePoint = function (raw) {
    let t = String(raw == null ? '' : raw).trim().replace(/[−–—]/g, '-');
    if (!t) return null;
    t = t.replace(/^[\(\[]\s*/, '').replace(/\s*[\)\]]$/, '').replace(/\s*\/\s*/g, '/');
    const parts = t.split(/\s*[,;]\s*|\s+/).filter(Boolean);
    if (parts.length === 1) return /^[+-]?[\d./]+$/.test(parts[0]) ? 'single' : null;
    if (parts.length !== 2) return null;
    const out = [];
    for (const p of parts) {
      const u = P.parseAnswer(p);
      if (!u || u.kind !== 'num') return null;
      out.push({ n: u.r.n, d: u.r.d, frac: u.frac, simplified: u.simplified });
    }
    return out;
  };
  const eqF = (a, b) => a.n === b.n && a.d === b.d;
  const isF = (f, n) => f.n === n && f.d === 1;

  /* ---------- diagnostics ---------- */
  // which = 'y' | 'x'; t = [fx, fy] true point; u = [fx, fy] student's
  I.diagnose = function (q, which, t, u) {
    const ok = eqF(u[0], t[0]) && eqF(u[1], t[1]);
    if (ok) return null;
    const val = (f) => f.n / f.d;
    if (which === 'y') {
      if (!isF(u[0], 0)) {
        if (isF(u[1], 0)) return 'A point on the y-axis has x = 0, and it is written x first: (0, ...). Did you find the x-intercept instead?';
        return 'The y-intercept is on the y-axis, so its x-coordinate is 0. Write it as (0, ...).';
      }
      if (u[1].n === -t[1].n && u[1].d === t[1].d) return 'You have x = 0 right. Check the sign of y.';
      if (q.m && u[1].n === q.m && u[1].d === 1) return 'That is m, the gradient. The y-intercept is the value of y when x = 0, which is c.';
      return 'x = 0 is right. Now put x = 0 into the equation and check the calculation for y.';
    }
    // x-intercept
    if (!isF(u[1], 0)) {
      if (isF(u[0], 0)) return 'That point is on the y-axis. The x-intercept is on the <b>x-axis</b>, where y = 0. Put y = 0 into the equation.';
      return 'The x-intercept is on the x-axis, so its y-coordinate is 0. Write it as (..., 0).';
    }
    if (isF(u[0], 0)) return 'That is the y-intercept’s kind of point (x = 0). For the x-intercept, put <b>y = 0</b> into the equation and solve for x.';
    const t0 = val(t[0]), u0 = val(u[0]);
    if (Math.abs(u0 + t0) < 1e-9) return 'You have y = 0 right. Check the sign of x. When you move c across the equals sign it changes sign.';
    if (q.m && Math.abs(u0 - (-q.c)) < 1e-9) return 'You have found m × x = −c, but you need to <b>divide by m</b> to get x.';
    if (q.m && Math.abs(u0 - q.c / q.m) < 1e-9) return 'You divided correctly, but check the sign: moving c to the other side changes its sign.';
    if (q.m && Math.abs(u0 - (-q.c * q.m)) < 1e-9) return 'You multiplied by m. To get x on its own, <b>divide</b> by m.';
    return 'y = 0 is right. Check each step of solving 0 = mx + c: move c across, then divide by m.';
  };

  /* typed: raws = array of strings. returns {status, items:[{ok,diag}], bad} */
  I.fieldSpecs = function (q) {
    if (q.kind === 'readY' || q.kind === 'calcY') return [{ label: 'y-intercept', ph: '(0, 2)', which: 'y' }];
    if (q.kind === 'readX' || q.kind === 'calcX') return [{ label: 'x-intercept', ph: '(-2, 0)', which: 'x' }];
    if (q.kind === 'both') return [{ label: 'y-intercept', ph: '(0, 2)', which: 'y' }, { label: 'x-intercept', ph: '(-2/3, 0)', which: 'x' }];
    return [];
  };
  I.evalTyped = function (q, raws) {
    const specs = I.fieldSpecs(q), items = [];
    for (let i = 0; i < specs.length; i++) {
      const u = I.parsePoint(raws[i]);
      if (u === null) return { status: 'invalid', bad: 'point' };
      if (u === 'single') return { status: 'invalid', bad: 'single' };
      const t = q.answers[i];
      const ok = eqF(u[0], t[0]) && eqF(u[1], t[1]);
      let note = '';
      if (ok && ((u[0].frac && !u[0].simplified) || (u[1].frac && !u[1].simplified))) note = ' Your fraction is right but not simplified. Simplest form: ' + ptT(t[0], t[1]) + '.';
      items.push({ ok, diag: ok ? null : I.diagnose(q, specs[i].which, t, u), note });
    }
    return { status: items.every((i) => i.ok) ? 'correct' : 'wrong', items };
  };

  /* plot: placed = [[x,y]|null] */
  I.evalPlot = function (q, placed) {
    const items = q.targets.map((t, i) => {
      const u = placed[i];
      if (!u) return { bad: 'missing' };
      const ok = u[0] === t[0] && u[1] === t[1];
      let diag = null;
      if (!ok) {
        if (i === 0) diag = u[0] !== 0 ? 'Ship Y is the y-intercept, so it must sit on the y-axis (x = 0).' : 'Ship Y is on the y-axis. Re-check the value of y when x = 0.';
        else diag = u[1] !== 0 ? 'Ship X is the x-intercept, so it must sit on the x-axis (y = 0).' : 'Ship X is on the x-axis. Re-check the value of x when y = 0.';
      }
      return { ok, u, diag };
    });
    const bad = items.find((i) => i.bad);
    if (bad) return { status: 'invalid', items, why: bad.bad };
    return { status: items.every((i) => i.ok) ? 'correct' : 'wrong', items };
  };

  I.missMessage = function (q, r) {
    if (r.items.length === 1) return r.items[0].diag;
    const names = q.kind === 'plot' ? ['Ship Y', 'Ship X'] : ['y-intercept', 'x-intercept'];
    return r.items.map((it, i) => (it.ok ? `${names[i]}: correct.` : `${names[i]}: ${it.diag || 'not quite.'}`)).join('<br>');
  };

  I.nudge = function (q, r) {
    const needY = q.kind === 'readY' || q.kind === 'calcY' || q.kind === 'plot' || q.kind === 'both';
    const needX = q.kind === 'readX' || q.kind === 'calcX' || q.kind === 'plot' || q.kind === 'both';
    if (q.kind === 'readY') return 'Find where the beam crosses the vertical axis. Its x-coordinate is 0, so the answer looks like (0, ...).';
    if (q.kind === 'readX') return 'Find where the beam crosses the horizontal axis. Its y-coordinate is 0, so the answer looks like (..., 0).';
    const out = [];
    if (needY) out.push('<b>y-intercept:</b> put x = 0 into the equation and work out y.');
    if (needX) out.push('<b>x-intercept:</b> put y = 0 into the equation, then solve for x (move c across, then divide by m).');
    return out.join('<br>');
  };

  /* ---------- worked solutions ---------- */
  const row = (l, t) => ({ l, t });
  // lines for the y-intercept calculation
  function yLines(q) {
    const L = [];
    if (q.a > 1) {
      L.push(`x = 0: ${q.a}y = ${N(q.b)} × 0${q.d > 0 ? ' + ' + q.d : ' − ' + Math.abs(q.d)} = ${N(q.d)}`);
      L.push(`y = ${N(q.d)} ÷ ${q.a} = <b>${N(q.c)}</b>`);
    } else {
      L.push(`x = 0: y = ${N(q.m)} × 0${q.c > 0 ? ' + ' + q.c : q.c < 0 ? ' − ' + Math.abs(q.c) : ''} = <b>${N(q.c)}</b>`);
    }
    return L;
  }
  const op = (t) => `<span class="op">${t}</span>`;
  function xLines(q) {
    const k = q.a > 1 ? q.b : q.m, d = q.a > 1 ? q.d : q.c;
    const rhs = `${N(k)}x ${d > 0 ? '+ ' + d : '− ' + Math.abs(d)}`;
    const mv = d > 0 ? '− ' + d : '+ ' + Math.abs(d);
    return [
      `y = 0: 0 = ${rhs}`,
      `0 ${op(mv)} = ${rhs} ${op(mv)} (${d > 0 ? 'subtract ' + d + ' from' : 'add ' + Math.abs(d) + ' to'} both sides)`,
      `${N(-d)} = ${N(k)}x`,
      `${N(-d)} ${op('÷ ' + br(k))} = ${N(k)}x ${op('÷ ' + br(k))} (divide both sides by ${N(k)})`,
      `x = <b>${frH(q.xi)}</b>`,
    ];
  }
  I.solutionLines = function (q) {
    const L = [];
    const mth = {
      y: 'The y-intercept is on the y-axis, so x = 0. Substitute x = 0',
      x: 'The x-intercept is on the x-axis, so y = 0. Substitute y = 0 and solve for x',
    };
    const work = (arr) => arr.forEach((t, i) => L.push(row(i === 0 && !L.some((r) => r.l === 'Working') ? 'Working' : '', t)));
    if (q.kind === 'readY' || q.kind === 'readX') {
      L.push(row('Given', 'The laser beam on the grid'));
      const y = q.kind === 'readY';
      L.push(row('Working', y ? `The beam crosses the y-axis at y = <b>${N(q.c)}</b>, and on the y-axis x = 0` : `The beam crosses the x-axis at x = <b>${N(q.x0)}</b>, and on the x-axis y = 0`));
      L.push(row('Answer', y ? `<b>(0, ${N(q.c)})</b>` : `<b>(${N(q.x0)}, 0)</b>`));
      return L;
    }
    L.push(row('Given', rule(q)));
    if (q.kind === 'calcY') {
      L.push(row('Method', mth.y)); work(yLines(q));
      L.push(row('Answer', `y-intercept <b>(0, ${N(q.c)})</b>`));
    } else if (q.kind === 'calcX') {
      L.push(row('Method', mth.x)); work(xLines(q));
      L.push(row('Answer', `x-intercept <b>(${frH(q.xi)}, 0)</b>`));
    } else if (q.kind === 'plot') {
      L.push(row('Method', 'y-intercept: x = 0. x-intercept: y = 0 and solve for x')); work(yLines(q)); work(xLines(q));
      L.push(row('Answer', `Ship Y at <b>(0, ${N(q.c)})</b>, ship X at <b>(${frH(q.xi)}, 0)</b>`));
    } else {
      L.push(row('Method', 'y-intercept: x = 0. x-intercept: y = 0 and solve for x')); work(yLines(q)); work(xLines(q));
      L.push(row('Answer', `y-intercept <b>(0, ${N(q.c)})</b>; x-intercept <b>(${frH(q.xi)}, 0)</b>`));
    }
    return q.lite ? L.filter((r) => r.l !== 'Method') : L;
  };
  I.solution = (q) => I.solutionLines(q).map((r) => `<span class="lbl">${r.l}</span><span class="tx">${r.t}</span>`);

  /* ---------- teacher decoder ---------- */
  I.describe = function (q) {
    const ans = q.kind === 'plot' ? `Y(0, ${N(q.c)}) ; X(${N(q.targets[1][0])}, 0)`
      : q.answers.map((a) => ptT(a[0], a[1])).join('<br>');
    const given = q.kind === 'readY' || q.kind === 'readX' ? 'graph: ' + I.eqText(q.m === 0.5 ? 0.5 : q.m, q.c).replace('0.5x', '½x').replace('-0.5x', '−½x') : rule(q);
    return { given, answer: ans, how: q.kind === 'plot' ? 'click on grid' : q.kind === 'readY' || q.kind === 'readX' ? 'read from grid' : 'typed point(s)' };
  };

  /* warm-up: random equation with a whole or fractional x-intercept */
  I.practice = function () {
    const R = P.makeRng('PRAC|' + Math.random() + '|' + Date.now());
    const sg = () => (R.f() < 0.5 ? -1 : 1);
    const m = sg() * R.int(2, 5), c = sg() * R.int(1, 8);
    const q = { kind: 'both', m, c, a: 1 };
    q.yi = F(c, 1); q.xi = F(-c, m);
    q.answers = [[F(0), q.yi], [q.xi, F(0)]];
    q.solution = I.solution(q);
    return q;
  };
})(typeof window !== 'undefined' ? window : globalThis);
