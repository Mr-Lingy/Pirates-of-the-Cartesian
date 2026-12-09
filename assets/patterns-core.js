/* Number patterns module: tables of values, substitution, plotting, finding y = mx + c. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const T = (P.patterns = {});
  T.PREFIX = 'PAT';
  T.COUNT = 8;
  const { n: N, pt: PT } = P;

  const TITLES = ['Convoy log', 'Cannon count', 'Back in time', 'Chart the convoy', 'The pattern has a rule', 'Starting from one', 'Counting in twos', 'Paying the shipwright'];
  const CATS = ['continue a table', 'substitute (x positive)', 'substitute (x negative)', 'plot from an equation', 'find y = mx + c (table has x = 0)',
    'find y = mx + c (table starts at x = 1)', 'find y = mx + c (x goes up by 2)', 'real-life equation'];

  /* ---------- formatting ---------- */
  // y = mx + c as text, e.g. y = −3x + 2, y = x − 4, y = 2x
  T.eqText = function (m, c) {
    let s = 'y = ' + (m === 1 ? 'x' : m === -1 ? '−x' : N(m) + 'x');
    if (c > 0) s += ' + ' + c; else if (c < 0) s += ' − ' + Math.abs(c);
    return s;
  };
  const val = (m, c, x) => m * x + c;
  const sgn = () => 1;

  /* ---------- parse "y = 3x + 2" and friends -> {m,c} | null | 'frac' ---------- */
  T.parseEq = function (raw) {
    let t = String(raw == null ? '' : raw).toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/\*/g, '').replace(/×/g, '');
    if (!t) return null;
    t = t.replace(/^y=/, '');
    if (!t || /[=]/.test(t)) return null;
    if (/[./]/.test(t)) return 'frac';
    const terms = t.match(/[+-]?[^+-]+/g);
    if (!terms || terms.join('') !== t) return null;
    let m = 0, c = 0, seenX = false, seenC = false;
    for (const term of terms) {
      let a;
      if ((a = term.match(/^([+-]?)(\d*)x$/))) {
        if (seenX) return null;
        seenX = true;
        m = (a[2] === '' ? 1 : parseInt(a[2], 10)) * (a[1] === '-' ? -1 : 1);
      } else if ((a = term.match(/^([+-]?)(\d+)$/))) {
        if (seenC) return null;
        seenC = true;
        c = parseInt(a[2], 10) * (a[1] === '-' ? -1 : 1);
      } else return null;
    }
    return { m, c, hasX: seenX };
  };

  /* ---------- generator ---------- */
  const REAL = [
    { fixed: 'A shipwright charges a fixed fee of $C and then $M for every cannon fitted.', y: 'total cost in $', x: 'cannons fitted', ask: (k) => `What is the total cost for ${k} cannons?`, sign: 1, unit: '$' },
    { fixed: 'A supply boat leaves port already carrying C crates and picks up M more at every island it passes.', y: 'crates on board', x: 'islands passed', ask: (k) => `How many crates are on board after ${k} islands?`, sign: 1, unit: '' },
    { fixed: 'The crew sets sail with C barrels of water and drinks M barrels every day.', y: 'barrels left', x: 'days at sea', ask: (k) => `How many barrels are left after ${k} days?`, sign: -1, unit: '' },
    { fixed: 'A navigator charges a $C chart fee, plus $M for each day of pilotage.', y: 'total cost in $', x: 'days of pilotage', ask: (k) => `What is the total cost for ${k} days?`, sign: 1, unit: '$' },
  ];

  T.generate = function (seed) {
    seed = P.cleanSeed(seed);
    const R = P.makeRng(T.PREFIX + '|' + seed);
    const sg = () => (R.f() < 0.5 ? -1 : 1);
    const qs = [];

    // 1 continue: x = 0..3 given, y at x = 4, 5
    { const m = sg() * R.int(2, 6), c = R.int(-5, 9);
      qs.push({ kind: 'cont', m, c, xs: [0, 1, 2, 3], ask: [4, 5] }); }
    // 2 substitute, x positive
    { const m = sg() * R.int(2, 7), c = (R.f() < 0.5 ? -1 : 1) * R.int(1, 9), k = R.int(2, 9);
      qs.push({ kind: 'sub', m, c, ask: [k] }); }
    // 3 substitute, negative x (three values, includes at least two negatives)
    { const m = sg() * R.int(2, 5), c = (R.f() < 0.5 ? -1 : 1) * R.int(1, 8);
      const a = R.int(-6, -3), b = R.int(-2, -1), d = R.int(1, 4);
      qs.push({ kind: 'sub', m, c, ask: [a, b, d], neg: true }); }
    // 4 plot from equation, y within -6..6
    { for (;;) {
        const m = sg() * R.int(1, 3), c = R.int(-3, 3);
        const pool = R.shuffle([-3, -2, -1, 0, 1, 2, 3]).slice(0, 3).sort((p, q) => p - q);
        const pts = pool.map((x) => [x, val(m, c, x)]);
        if (pts.every((p) => Math.abs(p[1]) <= 6) && new Set(pts.map((p) => p[1])).size === 3 && pool.indexOf(0) < 0 === (c !== 0 || true)) {
          qs.push({ kind: 'plot', m, c, xs: pool, targets: pts, labels: ['1', '2', '3'] });
          break;
        }
      } }
    // 5 equation, table includes x = 0 (c can be 0)
    { const m = sg() * R.int(2, 6), c = R.f() < 0.2 ? 0 : (R.f() < 0.5 ? -1 : 1) * R.int(1, 9);
      qs.push({ kind: 'eq', m, c, xs: [0, 1, 2, 3], hint: 'zero' }); }
    // 6 equation, table starts at x = 1
    { const m = sg() * R.int(2, 6), c = (R.f() < 0.5 ? -1 : 1) * R.int(1, 8);
      qs.push({ kind: 'eq', m, c, xs: [1, 2, 3, 4], hint: 'one' }); }
    // 7 equation, x goes up by 2
    { const m = sg() * R.int(2, 5), c = (R.f() < 0.5 ? -1 : 1) * R.int(1, 8), x0 = R.pick([0, 1, 2]);
      qs.push({ kind: 'eq', m, c, xs: [x0, x0 + 2, x0 + 4, x0 + 6], hint: 'twos' }); }
    // 8 real life: write the equation, then use it
    { const ctx = R.pick(REAL);
      const m = R.int(2, 9), k = R.int(3, 8);
      const c = ctx.sign < 0 ? m * k + R.int(8, 30) : R.int(2, 9) * 5;
      qs.push({ kind: 'real', ctx, m, c, ask: [k], mm: ctx.sign * m }); }

    return qs.map((q, i) => {
      q.n = i + 1; q.title = TITLES[i]; q.cat = CATS[i]; q.lite = q.n <= 4;
      if (q.kind === 'real') { q.eqm = q.mm; }
      q.ys = q.xs ? q.xs.map((x) => val(q.m, q.c, x)) : null;
      T.finish(q);
      q.solution = T.solution(q);
      return q;
    });
  };

  // the true rule for each question, in m/c form
  T.rule = (q) => (q.kind === 'real' ? { m: q.mm, c: q.c } : { m: q.m, c: q.c });

  // answers (numbers) for typed fields
  T.finish = function (q) {
    const r = T.rule(q);
    if (q.kind === 'cont' || q.kind === 'sub') q.answers = q.ask.map((x) => val(r.m, r.c, x));
    if (q.kind === 'real') q.answers = [T.eqText(r.m, r.c), val(r.m, r.c, q.ask[0])];
    q.prompt = T.prompt(q);
  };

  T.prompt = function (q) {
    switch (q.kind) {
      case 'cont': return 'The convoy log follows a pattern. Work out the next two values of y.';
      case 'sub': return `Use the rule <span class="kbd">${T.eqText(q.m, q.c)}</span> to find y for ${q.ask.length > 1 ? 'each value of x' : 'the value of x'} below.`;
      case 'plot': return `The ships for <span class="kbd">${T.eqText(q.m, q.c)}</span> sit at x = ${q.xs.map(N).join(', ')}. Work out each y on paper, then place the ships on the grid.`;
      case 'eq': return 'Find the rule for this pattern, written as y = mx + c.';
      case 'real': return `${q.ctx.fixed.replace('$C', '$' + q.c).replace(' C ', ' ' + q.c + ' ').replace('$M', '$' + q.m).replace(' M ', ' ' + q.m + ' ')} Let <b>x</b> be the ${q.ctx.x} and <b>y</b> the ${q.ctx.y}. Write the equation, then use it.`;
    }
    return '';
  };

  /* ---------- checking ---------- */
  const near = (a, b) => a === b;
  T.parseNum = function (raw) {
    const u = P.parseAnswer(raw);
    if (!u || u.kind !== 'num') return null;
    return u;
  };

  // diagnostics for a numeric y-value
  T.diagnoseValue = function (q, i, u) {
    const r = T.rule(q), x = q.ask[i], t = val(r.m, r.c, x);
    if (u.val !== Math.round(u.val)) return 'The answer here is a whole number. Re-check the multiplication.';
    const v = u.val;
    if (q.kind === 'cont') {
      const last = val(r.m, r.c, 3);
      if (v === last + r.m * (x - 3) * -1) return 'Check the direction. When y is going ' + (r.m > 0 ? 'up' : 'down') + ' each step, keep going that way.';
      if (i === 1 && v === val(r.m, r.c, 3) + r.m) return 'That is only one step on from x = 3. Each step in x adds the same amount, and x = 5 is two steps on.';
      if (v === val(r.m, r.c, x - 1)) return 'That is the value for the row before. Add the change once more.';
      return 'Find how much y changes each time x goes up by 1. Then keep adding that change (a negative change means y goes down).';
    }
    if (v === r.m * x) return 'It looks like c was left out. Multiply m by x first, then add c.';
    if (v === r.m * x - r.c && r.c !== 0) return 'Check how c is added. Keep its sign: in y = mx + c, the c is added on.';
    if (x < 0 && v === r.m * Math.abs(x) + r.c) return 'x is negative here, so m × x has the opposite sign to m. Use brackets: m × (' + N(x) + ').';
    if (v === x + r.c) return 'You need m × x, not just x. Multiply first.';
    if (v === r.m + x + r.c) return 'm and x are multiplied, not added.';
    if (v === -t && t !== 0) return 'You are the right size but the wrong sign. Check m × x, then the + c.';
    return 'Check the multiplication m × x first (watch the signs), then add c.';
  };

  // diagnostics for an equation. u = {m,c}
  T.diagnoseEq = function (q, u) {
    const r = T.rule(q);
    const mOk = u.m === r.m, cOk = u.c === r.c;
    if (!u.hasX) return 'Your rule needs an x in it. Write it as y = mx + c.';
    if (mOk && cOk) return null;
    if (u.m === r.c && u.c === r.m && r.m !== r.c) return 'You have swapped m and c. m is the number multiplying x (how much y changes per step). c is what y is when x = 0.';
    const step = q.xs ? q.xs[1] - q.xs[0] : 1;
    if (mOk && !cOk) {
      if (q.xs && q.xs[0] !== 0 && u.c === val(r.m, r.c, q.xs[0])) return 'Your m is right. But c is y when <b>x = 0</b>, not the first y in the table. Work backwards to x = 0.';
      if (u.c === -r.c) return 'Your m is right. Check the sign of c.';
      return 'Your m is right. Check c: it is the value of y when x = 0. Use y = mx + c with one pair from the table.';
    }
    if (cOk && !mOk) {
      if (step !== 1 && u.m === r.m * step) return 'Your c is right. m is how much y changes when x goes up by <b>1</b>. This table goes up in steps of ' + step + '.';
      if (u.m === -r.m) return 'Your c is right. Check the sign of m. Does y go up or down as x goes up?';
      return 'Your c is right. Check m: how much does y change when x goes up by 1?';
    }
    if (u.m === 0) return 'Your rule has no x term, so y never changes. Look for how much y changes each step.';
    if (q.xs && u.m === q.ys[0] && u.c === q.xs[0]) return 'Looks like you used the first x and y from the table. Find the change in y per step for m, then work out c.';
    return 'Find m first: the change in y for each 1 step in x. Then find c by substituting a pair from the table into y = mx + c.';
  };

  /* typed answers for q: raws = array of strings.
     returns {status:'invalid'|'correct'|'wrong', items:[{ok,diag}], bad} */
  T.evalTyped = function (q, raws) {
    const out = [];
    const specs = T.fieldSpecs(q);
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const raw = raws[i];
      if (s.type === 'eq') {
        const u = T.parseEq(raw);
        if (u === null) return { status: 'invalid', bad: 'eq' };
        if (u === 'frac') return { status: 'invalid', bad: 'eqnum' };
        if (!u.hasX) return { status: 'invalid', bad: 'eq' };
        const r = T.rule(q);
        const d = T.diagnoseEq(q, u);
        out.push({ ok: u.hasX && u.m === r.m && u.c === r.c, diag: d, u });
      } else {
        const u = T.parseNum(raw);
        if (!u) return { status: 'invalid', bad: 'num' };
        const t = q.answers[q.kind === 'real' ? 1 : i];
        const ok = u.val === t;
        const idx = q.kind === 'real' ? 0 : i;
        out.push({ ok, diag: ok ? null : T.diagnoseValue(q, idx, u), u });
      }
    }
    return { status: out.every((o) => o.ok) ? 'correct' : 'wrong', items: out };
  };

  T.fieldSpecs = function (q) {
    if (q.kind === 'cont') return q.ask.map((x) => ({ label: 'y when x = ' + x, ph: 'e.g. 12', type: 'num' }));
    if (q.kind === 'sub') return q.ask.map((x) => ({ label: 'y when x = ' + N(x), ph: 'e.g. -7', type: 'num' }));
    if (q.kind === 'eq') return [{ label: 'Rule', ph: 'y = mx + c', type: 'eq' }];
    if (q.kind === 'real') return [{ label: 'Equation', ph: 'y = mx + c', type: 'eq' }, { label: 'y when x = ' + q.ask[0], ph: 'e.g. 35', type: 'num' }];
    return [];
  };

  /* plot: placed = [[x,y]|null] */
  T.evalPlot = function (q, placed) {
    const items = q.targets.map((t, i) => {
      const u = placed[i];
      if (!u) return { bad: 'missing' };
      const ok = u[0] === t[0] && u[1] === t[1];
      let diag = null;
      if (!ok) {
        if (u[0] !== t[0]) diag = `Ship ${q.labels[i]} should sit at x = ${N(t[0])}. Move it across to that line.`;
        else if (u[1] === -t[1]) diag = 'The x is right but the height is flipped. Check the sign of y.';
        else if (Math.abs(u[1] - t[1]) === 1) diag = 'The x is right. The height is 1 out. Re-check the calculation of y.';
        else diag = 'The x is right. Re-check y = mx + c with this x.';
      }
      return { ok, u, diag };
    });
    const bad = items.find((i) => i.bad);
    if (bad) return { status: 'invalid', items, why: bad.bad };
    return { status: items.every((i) => i.ok) ? 'correct' : 'wrong', items };
  };

  T.missMessage = function (q, r) {
    if (r.items.length === 1) return r.items[0].diag;
    return r.items.map((it, i) => {
      const lab = q.kind === 'plot' ? 'Ship ' + q.labels[i] : T.fieldSpecs(q)[i].label;
      return it.ok ? `${lab}: correct.` : `${lab}: ${it.diag || 'not quite.'}`;
    }).join('<br>');
  };

  T.nudge = function (q, r) {
    const rule = T.rule(q);
    if (q.kind === 'plot') {
      return q.targets.map((t, i) => `Ship ${q.labels[i]}: x = ${N(t[0])}, so y = ${N(rule.m)} × ${t[0] < 0 ? '(' + N(t[0]) + ')' : t[0]} ${rule.c < 0 ? '− ' + Math.abs(rule.c) : '+ ' + rule.c}. Calculate it, then go up or down from the x-axis.`).join('<br>');
    }
    if (q.kind === 'eq' || q.kind === 'real') {
      if (q.kind === 'real' && r.items[0] && !r.items[0].ok) return 'The number that is there at the start (when x = 0) is c. The amount added or taken away each time is m.';
      if (q.kind === 'real') return 'Put your equation into the question: replace x with the number given and work out y.';
      const d = q.xs[1] - q.xs[0];
      return `Work out the change in y between two neighbouring rows, then divide by the change in x (${d}). That is m. To find c, put one pair from the table into y = mx + c.`;
    }
    if (q.kind === 'sub') return 'Write the substitution with brackets round negatives, e.g. y = 3 × (−2) + 5. Multiply first, then add or subtract.';
    return `The change in y each step is ${N(rule.m)}. Add it to the last y in the table to get the next one.`;
  };

  /* ---------- worked solutions in the four-line set-out ---------- */
  const br = (x) => (x < 0 ? '(' + N(x) + ')' : String(x));
  const addC = (c) => (c < 0 ? ' − ' + Math.abs(c) : ' + ' + c);
  T.solutionLines = function (q) {
    const L = [];
    const r = T.rule(q);
    const row = (a, b) => ({ l: a, t: b });
    if (q.kind === 'cont') {
      L.push(row('Given', 'x = 0, 1, 2, 3 gives y = ' + q.ys.map(N).join(', ')));
      L.push(row('Method', 'Linear pattern: y changes by the same amount each time x goes up by 1'));
      L.push(row('Working', `change = ${N(q.ys[1])} − ${br(q.ys[0])} = <b>${N(r.m)}</b>`));
      let prev = q.ys[3];
      q.ask.forEach((x, i) => {
        const nx = prev + r.m;
        L.push(row('', `x = ${x}: ${N(prev)} ${r.m < 0 ? '− ' + Math.abs(r.m) : '+ ' + r.m} = <b>${N(nx)}</b>`));
        prev = nx;
      });
      L.push(row('Answer', q.ask.map((x, i) => `y = <b>${N(q.answers[i])}</b> when x = ${x}`).join(', ')));
    } else if (q.kind === 'sub') {
      L.push(row('Given', T.eqText(r.m, r.c) + ', ' + q.ask.map((x) => 'x = ' + N(x)).join(', ')));
      L.push(row('Method', 'Substitute x into y = mx + c. Multiply first, then add c'));
      q.ask.forEach((x, i) => {
        const mul = r.m * x;
        L.push(row(i === 0 ? 'Working' : '', `x = ${N(x)}: y = ${N(r.m)} × ${br(x)}${addC(r.c)} = ${N(mul)}${addC(r.c)} = <b>${N(q.answers[i])}</b>`));
      });
      L.push(row('Answer', q.ask.map((x, i) => `y = <b>${N(q.answers[i])}</b> when x = ${N(x)}`).join(', ')));
    } else if (q.kind === 'plot') {
      L.push(row('Given', T.eqText(r.m, r.c) + ', x = ' + q.xs.map(N).join(', ')));
      L.push(row('Method', 'Substitute each x into y = mx + c to get a point (x, y), then plot it'));
      q.targets.forEach((t, i) => {
        L.push(row(i === 0 ? 'Working' : '', `x = ${N(t[0])}: y = ${N(r.m)} × ${br(t[0])}${addC(r.c)} = <b>${N(t[1])}</b>`));
      });
      L.push(row('Answer', 'Plot ' + q.targets.map((t, i) => `<b>${q.labels[i]} ${PT(t)}</b>`).join(', ') + '. The three ships lie on one straight beam'));
    } else if (q.kind === 'eq') {
      const xs = q.xs, ys = q.ys, dx = xs[1] - xs[0], dy = ys[1] - ys[0];
      L.push(row('Given', 'x: ' + xs.join(', ') + ' and y: ' + ys.map(N).join(', ')));
      L.push(row('Method', 'y = mx + c. m = change in y ÷ change in x. c = y when x = 0'));
      L.push(row('Working', `m = ${N(dy)} ÷ ${dx} = <b>${N(r.m)}</b>`));
      if (xs[0] === 0) L.push(row('', `c = y when x = 0, so c = <b>${N(ys[0])}</b>`));
      else {
        L.push(row('', `Use x = ${xs[0]}, y = ${N(ys[0])}: ${N(ys[0])} = ${N(r.m)} × ${br(xs[0])} + c`));
        L.push(row('', `${N(ys[0])} = ${N(r.m * xs[0])} + c, so c = ${N(ys[0])} − ${br(r.m * xs[0])} = <b>${N(r.c)}</b>`));
      }
      L.push(row('Answer', '<b>' + T.eqText(r.m, r.c) + '</b>'));
    } else if (q.kind === 'real') {
      L.push(row('Given', q.ctx.fixed.replace('$C', '$' + q.c).replace(' C ', ' ' + q.c + ' ').replace('$M', '$' + q.m).replace(' M ', ' ' + q.m + ' ')));
      L.push(row('Method', `y = mx + c. c is the starting amount (x = 0). m is the change for each 1 step: ${r.m < 0 ? 'negative, because it goes down' : 'positive, because it goes up'}`));
      L.push(row('Working', `c = ${q.c}, m = ${N(r.m)}, so <b>${T.eqText(r.m, r.c)}</b>`));
      L.push(row('', `x = ${q.ask[0]}: y = ${N(r.m)} × ${q.ask[0]}${addC(r.c)} = <b>${N(q.answers[1])}</b>`));
      L.push(row('Answer', `<b>${T.eqText(r.m, r.c)}</b>; y = <b>${N(q.answers[1])}</b> when x = ${q.ask[0]}`));
    }
    return q.lite ? L.filter((r) => r.l !== 'Method') : L;
  };
  T.solution = (q) => T.solutionLines(q).map((r) => `<span class="lbl">${r.l}</span><span class="tx">${r.t}</span>`);

  /* ---------- teacher decoder ---------- */
  T.describe = function (q) {
    const tbl = q.xs && q.kind !== 'plot' ? `x: ${q.xs.map(N).join(', ')}<br>y: ${q.kind === 'cont' ? q.ys.slice(0, 4).map(N).join(', ') : q.ys.map(N).join(', ')}` : '';
    if (q.kind === 'cont') return { given: tbl, answer: q.ask.map((x, i) => `x=${x}: ${N(q.answers[i])}`).join('<br>'), how: 'two typed values' };
    if (q.kind === 'sub') return { given: T.eqText(q.m, q.c) + '<br>x = ' + q.ask.map(N).join(', '), answer: q.ask.map((x, i) => `x=${N(x)}: ${N(q.answers[i])}`).join('<br>'), how: 'typed values' };
    if (q.kind === 'plot') return { given: T.eqText(q.m, q.c) + '<br>x = ' + q.xs.map(N).join(', '), answer: q.targets.map((t) => PT(t)).join(' ; '), how: 'click on grid' };
    if (q.kind === 'eq') return { given: tbl, answer: T.eqText(q.m, q.c), how: 'typed rule' };
    const r = T.rule(q);
    return { given: q.ctx.x + ' → ' + q.ctx.y + '<br>c = ' + q.c + ', m = ' + N(r.m), answer: T.eqText(r.m, r.c) + '<br>y = ' + N(q.answers[1]) + ' at x = ' + q.ask[0], how: 'equation + value' };
  };

  /* warm-up: a table with x = 0..3 and a rule to find */
  T.practice = function () {
    const R = P.makeRng('PRAC|' + Math.random() + '|' + Date.now());
    const m = (R.f() < 0.5 ? -1 : 1) * R.int(1, 6), c = R.int(-6, 8);
    const q = { kind: 'eq', m, c, xs: [0, 1, 2, 3], hint: 'zero' };
    q.ys = q.xs.map((x) => val(m, c, x));
    T.finish(q);
    q.solution = T.solution(q);
    return q;
  };
})(typeof window !== 'undefined' ? window : globalThis);
