/* Transposing formulas (manual 2.7): solve equations, then rearrange into y = mx + c. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const T = (P.transposing = {});
  T.PREFIX = 'TRN';
  T.COUNT = 8;
  const N = P.n;

  const TITLES = ['Undo the signal', 'Both sides of the wire', 'Open the brackets', 'Full decode', 'Isolate y', 'Divide everything', 'Fraction signals', 'Back to y = mx + c'];
  const CATS = ['solve ax + b = c', 'solve with x on both sides', 'solve with brackets', 'brackets and x on both sides', 'make y the subject (add or subtract)',
    'make y the subject (divide every term)', 'make y the subject (fractional gradient)', 'rearrange, then name m and c'];

  /* ---------- rationals ---------- */
  const F = (n, d) => P.reduce(n, d || 1);
  const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
  const neg = (a) => ({ n: -a.n, d: a.d });
  const divK = (a, k) => F(a.n, a.d * k);
  const eqF = (a, b) => a.n === b.n && a.d === b.d;
  const mText = (m) => (m.d === 1 ? (m.n === 1 ? '' : m.n === -1 ? '−' : N(m.n)) : P.gHTML(m));
  const cPart = (c) => (c.n === 0 ? '' : (c.n < 0 ? ' − ' : ' + ') + (c.d === 1 ? String(Math.abs(c.n)) : P.fracHTML(Math.abs(c.n), c.d)));
  const exprHTML = (m, c) => {
    if (m.n === 0) return c.d === 1 ? N(c.n) : P.gHTML(c);
    return mText(m) + 'x' + cPart(c);
  };
  T.exprHTML = (m, c) => 'y = ' + exprHTML(m, c);

  const lin = (a, b, v) => {
    v = v || 'x';
    let s = '';
    if (a !== 0) s += (a === 1 ? '' : a === -1 ? '−' : N(a)) + v;
    if (b !== 0) s += s ? (b > 0 ? ' + ' + b : ' − ' + Math.abs(b)) : N(b);
    return s || '0';
  };
  const br = (a, b, v) => `${a}(${v} ${b >= 0 ? '+' : '−'} ${Math.abs(b)})`;
  const sub = (b) => (b >= 0 ? '− ' + b : '+ ' + Math.abs(b));   // "subtract b" text for the working
  const sgnT = (v) => (v < 0 ? '− ' + Math.abs(v) : '+ ' + v);

  /* ---------- generator ---------- */
  const VARS = ['x', 'x', 'v', 'p', 'n', 't', 'w'];
  T.generate = function (seed) {
    seed = P.cleanSeed(seed);
    const R = P.makeRng(T.PREFIX + '|' + seed);
    const sg = () => (R.f() < 0.5 ? -1 : 1);
    const qs = [];

    // 1: ax + b = c
    { const v = R.pick(VARS), a = (R.f() < 0.25 ? -1 : 1) * R.int(2, 9), b = sg() * R.int(1, 12), x0 = sg() * R.int(1, 9), c = a * x0 + b;
      qs.push({ kind: 'lin', v, x0, cf: { a, b, c: 0, d: c }, eq: `${lin(a, b, v)} = ${N(c)}`,
        traps: [[(c + b) / a, 'Check what you do with the ' + N(b) + '. To undo ' + (b > 0 ? '+' : '−') + ' ' + Math.abs(b) + ', do the opposite to <b>both</b> sides.'],
          [c - b, 'You have dealt with the ' + Math.abs(b) + ' but not the multiplication yet. Divide both sides by ' + N(a) + '.'],
          [c / a, 'The ' + Math.abs(b) + ' has to be undone first (do the same to both sides), then divide.']] }); }
    // 2: ax + b = cx + d
    { const v = R.pick(VARS), cc = R.int(1, 8);
      let a; do { a = R.int(2, 9); } while (a === cc);
      const b = sg() * R.int(1, 10), x0 = sg() * R.int(1, 8), d = (a - cc) * x0 + b;
      qs.push({ kind: 'lin', v, x0, cf: { a, b, c: cc, d }, eq: `${lin(a, b, v)} = ${lin(cc, d, v)}`,
        traps: [[(d - b) / (a + cc), 'To get the ' + v + '-terms together, <b>subtract</b> ' + (cc === 1 ? '' : cc) + v + ' from both sides. You added it.'],
          [(d + b) / (a - cc), 'Check the sign when you move the ' + N(b) + ' across.'],
          [(b - d) / (a - cc), 'Your answer is the opposite sign. Re-check each move across the equals sign.']] }); }
    // 3: a(x + b) = c
    { const v = R.pick(VARS), a = R.int(2, 6), b = sg() * R.int(1, 9), x0 = sg() * R.int(1, 9), c = a * (x0 + b);
      qs.push({ kind: 'br', v, x0, a, b, eq: `${br(a, b, v)} = ${N(c)}`, c,
        traps: [[c / a + b, 'Dividing by ' + a + ' gives ' + v + ' ' + (b >= 0 ? '+' : '−') + ' ' + Math.abs(b) + ' = ... Then undo the ' + (b >= 0 ? '+' : '−') + ' ' + Math.abs(b) + ' by doing the opposite.'],
          [(c - b) / a, 'The bracket multiplies <b>everything</b> inside it: ' + a + '(' + v + ' ' + (b >= 0 ? '+' : '−') + ' ' + Math.abs(b) + ') = ' + a + v + ' ' + (b >= 0 ? '+' : '−') + ' ' + a * Math.abs(b) + '.'],
          [c / a, 'Dividing by ' + a + ' leaves ' + v + ' ' + (b >= 0 ? '+' : '−') + ' ' + Math.abs(b) + '. There is still one more step.']] }); }
    // 4: a(x + b) + c = dx + e
    { const v = R.pick(VARS), a = R.int(2, 5), b = sg() * R.int(1, 8), c0 = sg() * R.int(1, 9), x0 = sg() * R.int(1, 8);
      let d; do { d = R.int(1, 9); } while (d === a);
      const e = a * (x0 + b) + c0 - d * x0;
      qs.push({ kind: 'br2', v, x0, a, b, c0, d, e, eq: `${br(a, b, v)} ${c0 >= 0 ? '+' : '−'} ${Math.abs(c0)} = ${lin(d, e, v)}`,
        traps: [[(e - b - c0) / (a - d), 'Expand the bracket fully: ' + a + '(' + v + ' ' + (b >= 0 ? '+' : '−') + ' ' + Math.abs(b) + ') gives ' + a + v + ' ' + (b >= 0 ? '+' : '−') + ' ' + a * Math.abs(b) + ', not just ' + a + v + '.'],
          [(e - a * b - c0) / (a + d), 'Subtract the ' + d + v + ' from both sides. You added it.'],
          [(e + a * b + c0) / (a - d), 'Check the sign when you move the constants across the equals sign.']] }); }
    // 5: y + ax = b etc
    { const a = R.int(1, 6), b = sg() * R.int(1, 9), f = R.int(0, 2), A = f === 1 ? -a : a;
      const ax = a === 1 ? 'x' : a + 'x';
      const eq = f === 0 ? `y + ${ax} = ${N(b)}` : f === 1 ? `y − ${ax} = ${N(b)}` : `${ax} + y = ${N(b)}`;
      qs.push({ kind: 'rear', std: { A, B: 1, C: b }, eq }); }
    // 6: ay = bx + c
    { const a = R.int(2, 5), m = sg() * R.int(1, 5), c0 = sg() * R.int(1, 6), b = a * m, cc = a * c0;
      const second = m > 0 && R.f() < 0.5;
      const eq = second ? `${a}y − ${b === 1 ? '' : b}x = ${N(cc)}` : `${a}y = ${lin(b, cc, 'x')}`;
      qs.push({ kind: 'rear', std: { A: -b, B: a, C: cc }, eq }); }
    // 7: ax + by = c  (fraction result)
    { for (;;) {
        const a = sg() * R.int(1, 7), b = R.int(2, 5), C = sg() * R.int(1, 12);
        if (a % b === 0 && C % b === 0) continue;
        qs.push({ kind: 'rear', std: { A: a, B: b, C }, eq: `${a === 1 ? '' : a === -1 ? '−' : N(a)}x + ${b}y = ${N(C)}` });
        break;
      } }
    // 8: ay - bx = c, then name m and c
    { const a = R.int(2, 5), b = R.int(1, 6), C = sg() * R.int(1, 12);
      qs.push({ kind: 'rear', both: true, std: { A: -b, B: a, C }, eq: `${a}y − ${b === 1 ? '' : b}x = ${N(C)}` }); }

    return qs.map((q, i) => {
      q.n = i + 1; q.title = TITLES[i]; q.cat = CATS[i];
      if (q.kind === 'rear') {
        const { A, B, C } = q.std;
        q.m = F(-A, B); q.c = F(C, B);
        q.traps = rearTraps(q);
      }
      q.prompt = T.prompt(q);
      q.solution = T.solution(q);
      return q;
    });
  };

  function rearTraps(q) {
    const { A, B, C } = q.std, t = { m: q.m, c: q.c };
    const L = [];
    const push = (m, c, msg) => { if (!(eqF(m, t.m) && eqF(c, t.c))) L.push({ m, c, msg }); };
    const SIGN = 'Check the sign of the x-term. When a term moves to the other side of the equals sign, its sign changes.';
    const DIV = 'Divide <b>every</b> term by the number in front of y, not just one of them.';
    push(F(A, B), t.c, SIGN);
    push(t.m, neg(t.c), 'Check the sign of the constant when it moves across.');
    if (B !== 1) {
      push(F(-A, 1), F(C, 1), DIV);
      push(t.m, F(C, 1), DIV);
      push(F(-A, 1), t.c, DIV);
      push(F(A, 1), F(C, 1), DIV);
      push(t.m, F(C, -B), 'Look again at the constant: divide it by the number in front of y.');
    }
    return L;
  }

  T.prompt = function (q) {
    if (q.kind === 'lin' || q.kind === 'br' || q.kind === 'br2') return `Solve for <b>${q.v}</b>: <span class="kbd">${q.eq}</span>. Show every step on paper.`;
    if (q.both) return `Rearrange <span class="kbd">${q.eq}</span> into the form <b>y = mx + c</b>. Then state the gradient and the y-intercept.`;
    return `Rearrange <span class="kbd">${q.eq}</span> to make <b>y</b> the subject: y = mx + c. Fractions are fine.`;
  };

  /* ---------- parsing y = mx + c with fractions ---------- */
  const ratTok = (t) => {
    let m;
    if ((m = t.match(/^(\d+)$/))) return F(parseInt(m[1], 10), 1);
    if ((m = t.match(/^(\d+)\/(\d+)$/))) return +m[2] === 0 ? null : F(parseInt(m[1], 10), parseInt(m[2], 10));
    if ((m = t.match(/^(\d*)\.(\d+)$/))) return F(parseInt((m[1] || '0') + m[2], 10), Math.pow(10, m[2].length));
    return null;
  };
  // returns {m,c,hasX,oneFrac} | null | 'xsub' (starts with x =)
  T.parseExpr = function (raw) {
    let t = String(raw == null ? '' : raw).toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/[*×]/g, '');
    if (!t) return null;
    if (/^x=/.test(t)) return 'xsub';
    t = t.replace(/^y=/, '');
    if (!t || /[=y]/.test(t)) return null;
    let oneFrac = false;
    const wrapped = t.match(/^\((.+)\)\/(\d+)$/);
    let divisor = 1;
    if (wrapped && /x/.test(wrapped[1]) && /[+-]/.test(wrapped[1].replace(/^[+-]/, ''))) { t = wrapped[1]; divisor = parseInt(wrapped[2], 10); oneFrac = true; if (divisor === 0) return null; }
    // split into signed terms at depth 0
    const terms = []; let depth = 0, cur = '';
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (ch === '(') depth++; if (ch === ')') depth--;
      if ((ch === '+' || ch === '-') && depth === 0 && cur !== '') { terms.push(cur); cur = ch; } else cur += ch;
    }
    if (depth !== 0) return null;
    if (cur) terms.push(cur);
    let m = F(0, 1), c = F(0, 1), hasX = false;
    for (let term of terms) {
      let s = 1;
      if (term[0] === '+') term = term.slice(1); else if (term[0] === '-') { s = -1; term = term.slice(1); }
      if (!term) return null;
      let a;
      if ((a = term.match(/^(\(?[\d./]*\)?)x(?:\/(\d+))?$/))) {
        let coef = a[1].replace(/[()]/g, '');
        let r = coef === '' ? F(1, 1) : ratTok(coef);
        if (!r) return null;
        if (a[2]) { if (+a[2] === 0) return null; r = divK(r, parseInt(a[2], 10)); }
        if (s < 0) r = neg(r);
        m = add(m, r); hasX = true;
      } else {
        const r = ratTok(term.replace(/[()]/g, ''));
        if (!r) return null;
        c = add(c, s < 0 ? neg(r) : r);
      }
    }
    if (divisor !== 1) { m = divK(m, divisor); c = divK(c, divisor); }
    return { m, c, hasX, oneFrac };
  };

  /* ---------- checking ---------- */
  // numeric answer: strip "x =" prefix
  T.parseVal = function (raw) {
    let t = String(raw == null ? '' : raw).trim().toLowerCase().replace(/^[a-z]\s*=\s*/, '');
    const u = P.parseAnswer(t);
    return u && u.kind === 'num' ? u : null;
  };

  T.fieldSpecs = function (q) {
    if (q.kind === 'lin' || q.kind === 'br' || q.kind === 'br2') return [{ label: q.v + ' =', ph: 'e.g. -3', type: 'val' }];
    if (q.both) return [{ label: 'Rule', ph: 'y = mx + c', type: 'expr' }, { label: 'Gradient m', ph: 'e.g. 1/2', type: 'rat', key: 'm' }, { label: 'y-intercept c', ph: 'e.g. -4', type: 'rat', key: 'c' }];
    return [{ label: 'Rule', ph: 'y = mx + c', type: 'expr' }];
  };

  T.evalTyped = function (q, raws) {
    const specs = T.fieldSpecs(q), items = [];
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i], raw = raws[i];
      if (s.type === 'val') {
        const u = T.parseVal(raw);
        if (!u) return { status: 'invalid', bad: 'val' };
        const ok = u.val === q.x0;
        let diag = null;
        if (!ok) {
          const hit = q.traps.find((tr) => Number.isFinite(tr[0]) && Math.abs(tr[0] - u.val) < 1e-9 && tr[0] !== q.x0);
          diag = hit ? hit[1] : (u.val === -q.x0 ? 'Your answer is the opposite sign. Re-check each move across the equals sign.' : 'Check each step. Do the same operation to both sides, and use a check: put your answer back in the original equation.');
        }
        items.push({ ok, diag });
      } else if (s.type === 'expr') {
        const u = T.parseExpr(raw);
        if (u === 'xsub') return { status: 'invalid', bad: 'xsub' };
        if (!u || !u.hasX) return { status: 'invalid', bad: 'expr' };
        const ok = eqF(u.m, q.m) && eqF(u.c, q.c);
        let diag = null, note = '';
        if (!ok) {
          const hit = q.traps.find((tr) => eqF(tr.m, u.m) && eqF(tr.c, u.c));
          if (hit) diag = hit.msg;
          else if (eqF(u.m, q.m)) diag = 'Your x-term is right. Check the constant term.';
          else if (eqF(u.c, q.c)) diag = 'Your constant is right. Check the x-term.';
          else diag = 'Get y on its own: move the other terms across (changing their signs), then divide every term by the number in front of y.';
        } else if (u.oneFrac) note = ' Correct, but y = mx + c form has separate terms. Write it as <b>' + T.exprHTML(q.m, q.c) + '</b>.';
        items.push({ ok, diag, note });
      } else {
        const u = P.parseAnswer(raw);
        if (!u || u.kind !== 'num') return { status: 'invalid', bad: 'rat' };
        const t = q[s.key];
        const ok = eqF(u.r, t);
        items.push({ ok, diag: ok ? null : (s.key === 'm' ? 'm is the number multiplying x once y is on its own. Read it from your rearranged equation.' : 'c is the constant term once y is on its own. Read it from your rearranged equation.') });
      }
    }
    return { status: items.every((i) => i.ok) ? 'correct' : 'wrong', items };
  };

  T.missMessage = function (q, r) {
    if (r.items.length === 1) return r.items[0].diag;
    const names = T.fieldSpecs(q).map((s) => s.label);
    return r.items.map((it, i) => (it.ok ? `${names[i]}: correct.` : `${names[i]}: ${it.diag || 'not quite.'}`)).join('<br>');
  };

  T.nudge = function (q) {
    if (q.kind === 'lin') {
      const cf = q.cf, v = q.v;
      if (cf.c === 0) return `First step: ${cf.b >= 0 ? 'subtract' : 'add'} ${Math.abs(cf.b)} on both sides. That leaves ${cf.a === 1 ? '' : cf.a}${v} on its own on the left.`;
      return `First step: ${cf.c > 0 ? 'subtract' : 'add'} ${Math.abs(cf.c) === 1 ? '' : Math.abs(cf.c)}${v} from both sides, so the ${v}-terms are on one side only.`;
    }
    if (q.kind === 'br') return `Two ways in: divide both sides by ${q.a} first, or expand the bracket first. Either is fine.`;
    if (q.kind === 'br2') return `First step: expand the bracket (multiply ${q.a} by <b>both</b> terms inside). Then collect the ${q.v}-terms on one side.`;
    const { A, B } = q.std;
    if (B === 1) return `Move the x-term to the other side. Remember its sign changes.`;
    return `Step 1: get the ${A === 0 ? '' : 'x-term'} onto the right side (its sign changes). Step 2: divide <b>every</b> term by ${B}.`;
  };

  /* ---------- worked solutions ---------- */
  const row = (l, t) => ({ l, t });
  /* a step shown the way it is written in a workbook: the operation in red on both sides, then the simplified line */
  const op = (t) => `<span class="op">${t}</span>`;
  const par = (t) => (/ [+−] /.test(t) ? `(${t})` : t);
  const opLine = (L, R, o, wrap) => `${wrap ? par(L) : L} ${op(o)} = ${wrap ? par(R) : R} ${op(o)}`;
  T.opLine = opLine;
  T.solutionLines = function (q) {
    const L = [row('Given', q.kind === 'rear' ? q.eq : q.eq + ' (solve for ' + q.v + ')')];
    const v = q.v;
    const W = (t) => L.push(row(L.some((r) => r.l === 'Working') ? '' : 'Working', t));
    const side = 'Do the same to both sides, undoing operations in reverse BODMAS order';
    if (q.kind === 'lin') {
      const { a, b, c, d } = q.cf;
      L.push(row('Method', side));
      if (c === 0) {
        W(`${lin(a, b, v)} = ${N(d)}`);
        W(`${opLine(lin(a, b, v), N(d), sub(b))} (${b >= 0 ? 'subtract' : 'add'} ${Math.abs(b)} on both sides)`);
        W(`${lin(a, 0, v)} = ${N(d - b)}`);
        W(`${opLine(lin(a, 0, v), N(d - b), '÷ ' + (a < 0 ? '(' + N(a) + ')' : a), true)} (divide both sides by ${N(a)})`);
        W(`${v} = <b>${N(q.x0)}</b>`);
      } else {
        const k = a - c;
        W(`${lin(a, b, v)} = ${lin(c, d, v)}`);
        W(`${opLine(lin(a, b, v), lin(c, d, v), '− ' + (c === 1 ? '' : c) + v)} (subtract ${c === 1 ? '' : c}${v} from both sides)`);
        W(`${lin(k, b, v)} = ${N(d)}`);
        W(`${opLine(lin(k, b, v), N(d), sub(b))} (${b >= 0 ? 'subtract' : 'add'} ${Math.abs(b)} on both sides)`);
        W(`${lin(k, 0, v)} = ${N(d - b)}`);
        W(`${opLine(lin(k, 0, v), N(d - b), '÷ ' + (k < 0 ? '(' + N(k) + ')' : k), true)} (divide both sides by ${N(k)})`);
        W(`${v} = <b>${N(q.x0)}</b>`);
      }
    } else if (q.kind === 'br') {
      L.push(row('Method', side));
      W(`${br(q.a, q.b, v)} = ${N(q.c)}`);
      W(`${opLine(br(q.a, q.b, v), N(q.c), '÷ ' + q.a)} (divide both sides by ${q.a})`);
      W(`${v} ${sgnT(q.b)} = ${N(q.c / q.a)}`);
      W(`${opLine(`${v} ${sgnT(q.b)}`, N(q.c / q.a), sub(q.b))} (${q.b >= 0 ? 'subtract' : 'add'} ${Math.abs(q.b)} on both sides)`);
      W(`${v} = <b>${N(q.x0)}</b>`);
    } else if (q.kind === 'br2') {
      const { a, b, c0, d, e } = q, k = a - d, cst = a * b + c0;
      L.push(row('Method', 'Expand the bracket, then do the same to both sides'));
      W(`${br(a, b, v)} ${sgnT(c0)} = ${lin(d, e, v)}`);
      W(`${a}${v} ${sgnT(a * b)} ${sgnT(c0)} = ${lin(d, e, v)} (expand: ${a} × ${v} and ${a} × ${N(b)})`);
      W(`${lin(a, cst, v)} = ${lin(d, e, v)}`);
      W(`${opLine(lin(a, cst, v), lin(d, e, v), '− ' + (d === 1 ? '' : d) + v)} (subtract ${d === 1 ? '' : d}${v} from both sides)`);
      W(`${lin(k, cst, v)} = ${N(e)}`);
      W(`${opLine(lin(k, cst, v), N(e), sub(cst))} (${cst >= 0 ? 'subtract' : 'add'} ${Math.abs(cst)} on both sides)`);
      W(`${lin(k, 0, v)} = ${N(e - cst)}`);
      W(`${opLine(lin(k, 0, v), N(e - cst), '÷ ' + (k < 0 ? '(' + N(k) + ')' : k), true)} (divide both sides by ${N(k)})`);
      W(`${v} = <b>${N(q.x0)}</b>`);
    }
    if (q.kind === 'lin' || q.kind === 'br' || q.kind === 'br2') {
      const lv = q.kind === 'lin' ? q.cf.a * q.x0 + q.cf.b : q.kind === 'br' ? q.c : q.a * (q.x0 + q.b) + q.c0;
      const rv = q.kind === 'lin' ? q.cf.c * q.x0 + q.cf.d : q.kind === 'br' ? q.c : q.d * q.x0 + q.e;
      W(`Check: put ${v} = ${N(q.x0)} back in. Left side = ${N(lv)}, right side = ${N(rv)} ✓`);
      L.push(row('Answer', `${v} = <b>${N(q.x0)}</b>`));
      return L;
    }
    // rearranging
    const { A, B, C } = q.std;
    L.push(row('Method', 'Get y on its own. Move terms across (their signs change), then divide <b>every</b> term by the number in front of y'));
    if (B === 1) {
      W(q.eq);
      { const [eL, eR] = q.eq.split(' = '); W(`${opLine(eL, eR, (A >= 0 ? '− ' : '+ ') + (Math.abs(A) === 1 ? '' : Math.abs(A)) + 'x')} (${A >= 0 ? 'subtract' : 'add'} ${Math.abs(A) === 1 ? '' : Math.abs(A)}x ${A >= 0 ? 'from' : 'to'} both sides)`); }
      W(`y = ${N(C)} ${A >= 0 ? '−' : '+'} ${Math.abs(A) === 1 ? '' : Math.abs(A)}x`);
      W(`y = ${exprHTML(q.m, q.c)} (write the x-term first)`);
    } else {
      const ax = A === 0 ? '' : `${A > 0 ? '−' : '+'} ${Math.abs(A) === 1 ? '' : Math.abs(A)}x`;
      W(q.eq);
      if (A !== 0 && !/^\d+y = /.test(q.eq)) {
        const [eL, eR] = q.eq.split(' = ');
        W(`${opLine(eL, eR, (A > 0 ? '− ' : '+ ') + (Math.abs(A) === 1 ? '' : Math.abs(A)) + 'x')} (${A > 0 ? 'subtract' : 'add'} ${Math.abs(A) === 1 ? '' : Math.abs(A)}x ${A > 0 ? 'from' : 'to'} both sides)`);
        W(`${B}y = ${lin(-A, C, 'x')}`);
      }
      W(`${opLine(`${B}y`, lin(-A, C, 'x'), '÷ ' + B, true)} (divide <b>every</b> term by ${B})`);
      W(`y = ${exprHTML(q.m, q.c)}`);
    }
    if (q.both) {
      W(`Compare with y = mx + c: m = <b>${P.gHTML(q.m)}</b>, c = <b>${P.gHTML(q.c)}</b>`);
      L.push(row('Answer', `<b>${T.exprHTML(q.m, q.c)}</b>, gradient ${P.gHTML(q.m)}, y-intercept ${P.gHTML(q.c)}`));
    } else L.push(row('Answer', `<b>${T.exprHTML(q.m, q.c)}</b>`));
    return L;
  };
  T.solution = (q) => T.solutionLines(q).map((r) => `<span class="lbl">${r.l}</span><span class="tx">${r.t}</span>`);

  T.describe = function (q) {
    const ans = q.kind === 'rear' ? T.exprHTML(q.m, q.c) + (q.both ? `<br>m = ${P.gText(q.m)}, c = ${P.gText(q.c)}` : '') : q.v + ' = ' + N(q.x0);
    return { given: q.eq, answer: ans, how: q.kind === 'rear' ? 'typed rule' : 'typed value' };
  };

  /* warm-up: a quick equation with a whole-number answer */
  T.practice = function () {
    const R = P.makeRng('PRAC|' + Math.random() + '|' + Date.now());
    const sg = () => (R.f() < 0.5 ? -1 : 1);
    const a = (R.f() < 0.2 ? -1 : 1) * R.int(2, 8), b = sg() * R.int(1, 12), x0 = sg() * R.int(1, 9);
    const q = { kind: 'lin', v: 'x', x0, cf: { a, b, c: 0, d: a * x0 + b }, eq: `${lin(a, b)} = ${N(a * x0 + b)}` };
    q.traps = [[(a * x0 + b + b) / a, 'Check what you do with the ' + N(b) + ': do the opposite to <b>both</b> sides.'], [a * x0, 'You have dealt with the ' + Math.abs(b) + ' but not the multiplication yet. Divide both sides by ' + N(a) + '.']];
    q.solution = T.solution(q);
    return q;
  };
})(typeof window !== 'undefined' ? window : globalThis);
