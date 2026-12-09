/* Transposing module: balance sandbox, warm-up, shell hooks */
(function () {
  'use strict';
  const P = window.POTC, T = P.transposing, N = P.n;
  const $ = (id) => document.getElementById(id);
  const F = (n, d) => P.reduce(n, d || 1);

  /* ---------- sandbox: keep the equation balanced ---------- */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const sgn = () => (Math.random() < 0.5 ? -1 : 1);
  const sb = { L: null, R: null, steps: [], two: false, usedDiv: false, solvedCount: 0, done: {}, solved: false };
  function newEq(two) {
    const a = rnd(2, 7), b = sgn() * rnd(1, 9), x0 = sgn() * rnd(1, 8);
    let c = 0; if (two) { do { c = rnd(1, 6); } while (c === a); }
    const d = (a - c) * x0 + b;
    sb.L = { a: F(a), b: F(b) }; sb.R = { a: F(c), b: F(d) }; sb.start = JSON.parse(JSON.stringify([sb.L, sb.R]));
    sb.steps = []; sb.two = !!two; sb.usedDiv = false; sb.solved = false;
    renderSb();
  }
  const termHTML = (s) => {
    let h = '';
    if (s.a.n !== 0) h += (s.a.d === 1 ? (s.a.n === 1 ? '' : s.a.n === -1 ? '−' : N(s.a.n)) : P.gHTML(s.a)) + 'x';
    if (s.b.n !== 0) {
      const bt = s.b.d === 1 ? String(Math.abs(s.b.n)) : P.fracHTML(Math.abs(s.b.n), s.b.d);
      h += h ? (s.b.n < 0 ? ' − ' : ' + ') + bt : (s.b.n < 0 ? '−' : '') + bt;
    }
    return h || '0';
  };
  const eqHTML = () => `${termHTML(sb.L)} = ${termHTML(sb.R)}`;
  const addR = (p, q) => F(p.n * q.d + q.n * p.d, p.d * q.d);
  function parseAmt(raw, op) {
    const m = String(raw).trim().toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '').match(/^([+-]?)(\d+(?:\/\d+)?)?(x)?$/);
    if (!m || (!m[2] && !m[3])) return null;
    let r = m[2] ? (m[2].includes('/') ? F(+m[2].split('/')[0], +m[2].split('/')[1]) : F(+m[2], 1)) : F(1, 1);
    if (m[1] === '-') r = F(-r.n, r.d);
    if (r.d === 0 || !Number.isFinite(r.n)) return null;
    return { v: r, x: !!m[3] };
  }
  function solvedNow() {
    const one = (s) => s.a.n === 1 && s.a.d === 1 && s.b.n === 0;
    const zero = (s) => s.a.n === 0;
    return (one(sb.L) && zero(sb.R)) || (one(sb.R) && zero(sb.L));
  }
  function apply() {
    const op = $('sb-op').value, amt = parseAmt($('sb-amt').value, op);
    const msg = $('sb-msg');
    if (sb.solved) return;
    if (!amt) { msg.innerHTML = 'Enter a number like <span class="kbd">5</span> or a term like <span class="kbd">2x</span>.'; return; }
    const sides = [sb.L, sb.R];
    const before = [termHTML(sb.L), termHTML(sb.R)];
    let txt, opT;
    if (op === 'add' || op === 'sub') {
      const k = op === 'sub' ? F(-amt.v.n, amt.v.d) : amt.v;
      sides.forEach((s) => { if (amt.x) s.a = addR(s.a, k); else s.b = addR(s.b, k); });
      opT = `${op === 'add' ? '+' : '\u2212'} ${amt.x ? (amt.v.n === 1 && amt.v.d === 1 ? '' : P.gText(amt.v)) + 'x' : P.gText(amt.v)}`;
      txt = `${op === 'add' ? 'add' : 'subtract'} ${amt.x ? (amt.v.n === 1 && amt.v.d === 1 ? '' : P.gText(amt.v)) + 'x' : P.gText(amt.v)} ${op === 'add' ? 'to' : 'from'} both sides`;
    } else {
      if (amt.x || amt.v.n === 0) { msg.innerHTML = 'Multiply or divide by a number (not zero, and not an x-term).'; return; }
      const k = op === 'mul' ? amt.v : F(amt.v.d, amt.v.n);
      sides.forEach((s) => { s.a = F(s.a.n * k.n, s.a.d * k.d); s.b = F(s.b.n * k.n, s.b.d * k.d); });
      if (op === 'div') sb.usedDiv = true;
      opT = `${op === 'mul' ? '\u00D7' : '\u00F7'} ${P.gText(amt.v)}`;
      txt = `${op === 'mul' ? 'multiply' : 'divide'} both sides by ${P.gText(amt.v)}`;
    }
    sb.steps.push({ txt, eq: eqHTML(), before, opT, wrap: op === 'mul' || op === 'div' });
    msg.innerHTML = '';
    if (solvedNow()) { sb.solved = true; sb.done.one = true; if (sb.two) sb.done.two = true; if (sb.usedDiv) sb.done.div = true; }
    renderSb();
  }
  function renderSb() {
    $('sb-eq').innerHTML = eqHTML();
    $('sb-hist').innerHTML = `<li><span class="lbl">Start</span><span class="tx">${(() => { const [L, R] = sb.start; const t = (s) => termHTML(s); return t(L) + ' = ' + t(R); })()}</span></li>` +
      sb.steps.map((s) => `<li><span class="lbl"></span><span class="tx">${T.opLine(s.before[0], s.before[1], s.opT, s.wrap)}</span><span class="nt">${s.txt}</span></li><li><span class="lbl"></span><span class="tx">${s.eq}</span></li>`).join('');
    $('sb-done').hidden = !sb.solved;
    if (sb.solved) $('sb-done').innerHTML = `<b>Solved in ${sb.steps.length} step${sb.steps.length === 1 ? '' : 's'}.</b> Copy the working into your workbook, then press New equation for another.`;
    $('sb-apply').disabled = sb.solved;
    const CH = [{ id: 'one', label: 'Solve an equation' }, { id: 'two', label: 'Solve one with x on both sides' }, { id: 'div', label: 'Use a division' }];
    $('sb-chips').innerHTML = CH.map((x) => `<span class="chip${sb.done[x.id] ? ' ok' : ''}"><span class="box">${sb.done[x.id] ? '✓' : ''}</span>${x.label}</span>`).join('');
  }
  $('sb-form').addEventListener('submit', (ev) => { ev.preventDefault(); apply(); });
  $('sb-reset').addEventListener('click', () => { sb.L = JSON.parse(JSON.stringify(sb.start[0])); sb.R = JSON.parse(JSON.stringify(sb.start[1])); sb.steps = []; sb.solved = false; sb.usedDiv = false; $('sb-msg').innerHTML = ''; renderSb(); });
  $('sb-new').addEventListener('click', () => { $('sb-msg').innerHTML = ''; newEq(!sb.two); });
  newEq(false);

  /* ---------- warm-up ---------- */
  let wq = null, wMiss = 0, wDone = false;
  function wuNew() {
    wq = T.practice(); wMiss = 0; wDone = false;
    $('wu-radar').innerHTML = `<div class="status">Garbled signal</div><div style="font:600 clamp(24px,5vw,34px)/1.2 var(--f-mono)">${wq.eq}</div>`;
    $('wu-ans').value = ''; $('wu-ans').disabled = false; $('wu-fb').innerHTML = ''; $('wu-sol').innerHTML = '';
  }
  const wuSol = () => { $('wu-sol').innerHTML = `<div class="solution"><h3>Check against your scrap paper</h3><ol>${wq.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>`; };
  $('wu-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (wDone) return;
    const r = T.evalTyped(wq, [$('wu-ans').value]);
    if (r.status === 'invalid') { $('wu-fb').innerHTML = '<div class="feedback">Enter a whole number, like <span class="kbd">-3</span>. That didn’t count.</div>'; return; }
    if (r.status === 'correct') { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback hit"><b>Correct.</b> x = ${N(wq.x0)}. Press New equation to try another.</div>`; wuSol(); return; }
    wMiss += 1;
    if (wMiss >= 3) { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not this time.</b> x = ${N(wq.x0)}. Compare with your scrap paper.</div>`; wuSol(); }
    else $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not quite.</b> ${r.items[0].diag}${wMiss === 2 ? '<br><br>' + T.nudge(wq) : ''}</div>`;
  });
  $('wu-new').addEventListener('click', wuNew);
  wuNew();

  /* ---------- missions ---------- */
  const specsOf = (q) => T.fieldSpecs(q);
  P.Shell({
    key: 'potc.transposing.v1',
    core: T,

    renderFigure(q, it, fig) {
      const done = it.status !== 'open';
      if (q.kind === 'rear' && done) {
        fig.innerHTML = `<div class="chart"><svg id="qsvg" role="img" aria-label="Graph of the rearranged line"></svg></div>`;
        const g = P.makeGrid($('qsvg'), { R: 7 });
        const m = q.m.n / q.m.d, c = q.c.n / q.c.d;
        P.drawBeam(g.beam, [0, c], [1, c + m], 7);
        return;
      }
      const cap = q.kind === 'rear' ? 'Equation to rearrange' : 'Garbled signal';
      const tip = q.kind === 'rear'
        ? (q.both ? 'Get y on its own, then read m and c. The graph appears once you have fired.' : 'Get y on its own. The graph of your line appears once you have fired.')
        : 'Whatever you do to one side, do to the other. Check by putting your answer back in.';
      fig.innerHTML = `<div class="rulebox"><div class="cap">${cap}</div><div class="eq">${q.eq}</div><p class="muted" style="font-size:15.5px">${tip}</p></div>`;
    },

    answerHTML: (q, it, done, fire) => P.fieldsHTML(specsOf(q), it, done, fire),
    collect(q, it) { P.collectFields(specsOf(q).length, it); },

    evaluate(q, it) {
      const r = T.evalTyped(q, it.data.raw || []);
      if (r.status === 'invalid') {
        const msg = { val: 'Enter your answer as a whole number, like <span class="kbd">-3</span> (or <span class="kbd">' + q.v + ' = -3</span>).',
          xsub: 'Make <b>y</b> the subject: write the rule as <span class="kbd">y = …</span>.',
          expr: 'Write the rule like <span class="kbd">y = 3x + 2</span> or <span class="kbd">y = 1/2x - 4</span>, with y on its own on the left.',
          rat: 'Enter m and c as numbers or fractions, like <span class="kbd">-3</span> or <span class="kbd">1/2</span>.' }[r.bad];
        return { status: 'invalid', html: msg + ' That wasn’t counted as a shot.' };
      }
      it.data.res = r.items.map((i) => i.ok);
      if (r.status === 'correct') {
        const note = r.items.map((i) => i.note || '').join('');
        return { status: 'correct', detail: (q.kind === 'rear' ? T.exprHTML(q.m, q.c) : q.v + ' = ' + N(q.x0)) + '.' + note };
      }
      return { status: 'wrong', msg: T.missMessage(q, r), items: r.items };
    },

    genericMiss: 'Not quite. Check each step, doing the same to both sides.',
    nudge: (q) => T.nudge(q),
    revealDetail: (q) => `The answer was ${q.kind === 'rear' ? T.exprHTML(q.m, q.c) : q.v + ' = ' + N(q.x0)}. Compare the working below with your paper and correct it in a different colour.`,
    afterRender(q, it, api, done) { if (!done) P.focusFields(specsOf(q).length, it); },
  });
})();
