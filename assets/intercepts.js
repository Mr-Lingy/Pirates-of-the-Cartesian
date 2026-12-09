/* Intercepts module: briefing sandbox, warm-up, shell hooks */
(function () {
  'use strict';
  const P = window.POTC, I = P.intercepts, N = P.n;
  const $ = (id) => document.getElementById(id);
  const fr = (f) => (f.d === 1 ? N(f.n) : N(f.n) + '/' + f.d);
  const frX = (f) => f.n / f.d;

  /* ---------- briefing sandbox ---------- */
  const sb = { m: 2, c: -4, done: {} };
  const sbGrid = P.makeGrid($('sbsvg'), { R: 7 });
  const CH = [
    { id: 'neg', label: 'A negative x-intercept', test: (s) => s.m !== 0 && -s.c / s.m < 0 },
    { id: 'y3', label: 'y-intercept at −3', test: (s) => s.c === -3 },
    { id: 'x2', label: 'x-intercept at 2', test: (s) => s.m !== 0 && -s.c / s.m === 2 },
    { id: 'orig', label: 'Both intercepts at the origin', test: (s) => s.c === 0 && s.m !== 0 },
    { id: 'none', label: 'No x-intercept (flat beam)', test: (s) => s.m === 0 && s.c !== 0 },
  ];
  function renderSb() {
    const { m, c } = sb;
    P.drawBeam(sbGrid.beam, [0, c], [1, c + m], 7);
    sbGrid.tri.textContent = ''; sbGrid.ships.textContent = '';
    P.reticle(sbGrid.tri, 0, c, 'Y', '');
    const xi = m === 0 ? null : P.reduce(-c, m);
    if (xi && Math.abs(frX(xi)) <= 7.4) P.reticle(sbGrid.tri, frX(xi), 0, 'X', '');
    $('sb-m').textContent = N(m); $('sb-c').textContent = N(c);
    let xr;
    if (m === 0) xr = c === 0 ? 'The beam lies <b>along</b> the x-axis, so every point on it is an x-intercept.' : `0 = ${c}, which is never true, so this flat beam <b>never crosses</b> the x-axis. No x-intercept.`;
    else xr = `y = 0: 0 = ${N(m)}x ${c < 0 ? '−' : '+'} ${Math.abs(c)}<br>x = ${N(-c)} ÷ ${m < 0 ? '(' + N(m) + ')' : m} = <b>${P.gHTML(xi)}</b><br>x-intercept <b>(${fr(xi)}, 0)</b>`;
    $('sb-readout').innerHTML =
      `<div class="row"><b class="big">${I.eqText(m, c)}</b></div>` +
      `<div><span class="pill" style="color:var(--rise)">y-intercept</span> x = 0: y = ${N(m)} × 0 ${c < 0 ? '−' : '+'} ${Math.abs(c)} = <b>${N(c)}</b><br>y-intercept <b>(0, ${N(c)})</b></div>` +
      `<div><span class="pill" style="color:var(--run)">x-intercept</span> ${xr}</div>`;
    CH.forEach((x) => { if (x.test(sb)) sb.done[x.id] = true; });
    $('sb-chips').innerHTML = CH.map((x) => `<span class="chip${sb.done[x.id] ? ' ok' : ''}"><span class="box">${sb.done[x.id] ? '✓' : ''}</span>${x.label}</span>`).join('');
  }
  document.querySelectorAll('[data-adj]').forEach((b) => b.addEventListener('click', () => {
    const [k, d] = b.dataset.adj.split(':');
    const lim = k === 'm' ? 5 : 7;
    sb[k] = Math.max(-lim, Math.min(lim, sb[k] + parseInt(d, 10)));
    renderSb();
  }));
  renderSb();


  /* ---------- guided practice: find the x-intercept with the balance ---------- */
  (function () {
    const F = (n, d) => P.reduce(n, d || 1);
    const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const sgn = () => (Math.random() < 0.5 ? -1 : 1);
    const al = { m: 0, c: 0, L: null, R: null, steps: [], solved: false, done: false };
    const term = (s) => {
      let h = '';
      if (s.a.n !== 0) h += (s.a.d === 1 ? (s.a.n === 1 ? '' : s.a.n === -1 ? '−' : N(s.a.n)) : P.gHTML(s.a)) + 'x';
      if (s.b.n !== 0) {
        const bt = s.b.d === 1 ? String(Math.abs(s.b.n)) : P.fracHTML(Math.abs(s.b.n), s.b.d);
        h += h ? (s.b.n < 0 ? ' − ' : ' + ') + bt : (s.b.n < 0 ? '−' : '') + bt;
      }
      return h || '0';
    };
    const eq = () => `${term(al.L)} = ${term(al.R)}`;
    const add = (p, q) => F(p.n * q.d + q.n * p.d, p.d * q.d);
    const amtOf = (raw) => {
      const m = String(raw).trim().toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '').match(/^([+-]?)(\d+(?:\/\d+)?)?(x)?$/);
      if (!m || (!m[2] && !m[3])) return null;
      let r = m[2] ? (m[2].includes('/') ? F(+m[2].split('/')[0], +m[2].split('/')[1]) : F(+m[2], 1)) : F(1, 1);
      if (m[1] === '-') r = F(-r.n, r.d);
      return r.d === 0 || !Number.isFinite(r.n) ? null : { v: r, x: !!m[3] };
    };
    const solvedNow = () => { const one = (s) => s.a.n === 1 && s.a.d === 1 && s.b.n === 0; return (one(al.R) && al.L.a.n === 0) || (one(al.L) && al.R.a.n === 0); };
    function newBeam() {
      al.m = sgn() * rnd(2, 5); al.c = sgn() * rnd(1, 9);
      al.xi = F(-al.c, al.m);
      al.L = { a: F(0), b: F(0) }; al.R = { a: F(al.m), b: F(al.c) };
      al.steps = []; al.solved = false; al.done = false;
      $('al-fb').innerHTML = ''; $('al-msg').innerHTML = ''; $('al-ptin').value = '';
      render();
    }
    function render() {
      $('al-beam').innerHTML = I.eqText(al.m, al.c);
      $('al-eq').innerHTML = eq();
      const rows = [
        { l: 'Given', t: I.eqText(al.m, al.c) },
        { l: 'Method', t: 'The x-intercept is on the x-axis, so y = 0. Substitute y = 0 and solve for x', n: '' },
        { l: 'Working', t: `y = 0: 0 = ${term({ a: F(al.m), b: F(al.c) })}` },
      ];
      al.steps.forEach((s) => { rows.push({ l: '', t: T_op(s), n: s.txt }); rows.push({ l: '', t: s.eq }); });
      if (al.solved) rows.push({ l: '', t: `x = ${term(al.R.a.n === 0 ? al.R : al.L)}` });
      if (al.done) rows.push({ l: 'Answer', t: `x-intercept <b>(${fr(al.xi)}, 0)</b>` });
      $('al-hist').innerHTML = rows.map((r) => `<li><span class="lbl">${r.l}</span><span class="tx">${r.t}</span>${r.n ? `<span class="nt">${r.n}</span>` : ''}</li>`).join('');
      $('al-apply').disabled = al.solved;
      $('al-pt').hidden = !(al.solved && !al.done);
    }
    const par = (t) => (/ [+−] /.test(t) ? `(${t})` : t);
    const T_op = (s) => `${s.wrap ? par(s.before[0]) : s.before[0]} <span class="op">${s.opT}</span> = ${s.wrap ? par(s.before[1]) : s.before[1]} <span class="op">${s.opT}</span>`;
    $('al-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (al.solved) return;
      const op = $('al-op').value, amt = amtOf($('al-amt').value), msg = $('al-msg');
      if (!amt) { msg.innerHTML = 'Enter a number like <span class="kbd">5</span> or a term like <span class="kbd">2x</span>.'; return; }
      const sides = [al.L, al.R], before = [term(al.L), term(al.R)];
      let txt, opT, wrap = false;
      if (op === 'add' || op === 'sub') {
        const k = op === 'sub' ? F(-amt.v.n, amt.v.d) : amt.v;
        sides.forEach((s) => { if (amt.x) s.a = add(s.a, k); else s.b = add(s.b, k); });
        const a = amt.x ? (amt.v.n === 1 && amt.v.d === 1 ? '' : P.gText(amt.v)) + 'x' : P.gText(amt.v);
        opT = `${op === 'add' ? '+' : '−'} ${a}`; txt = `${op === 'add' ? 'add' : 'subtract'} ${a} ${op === 'add' ? 'to' : 'from'} both sides`;
      } else {
        if (amt.x || amt.v.n === 0) { msg.innerHTML = 'Multiply or divide by a number (not zero, and not an x-term).'; return; }
        const k = op === 'mul' ? amt.v : F(amt.v.d, amt.v.n);
        sides.forEach((s) => { s.a = F(s.a.n * k.n, s.a.d * k.d); s.b = F(s.b.n * k.n, s.b.d * k.d); });
        wrap = true; opT = `${op === 'mul' ? '×' : '÷'} ${P.gText(amt.v)}`; txt = `${op === 'mul' ? 'multiply' : 'divide'} both sides by ${P.gText(amt.v)}`;
      }
      al.steps.push({ txt, opT, wrap, before, eq: eq() });
      msg.innerHTML = '';
      if (solvedNow()) { al.solved = true; $('al-fb').innerHTML = '<div class="feedback hit"><b>x is on its own.</b> Now write the x-intercept as a point.</div>'; }
      render();
      if (al.solved) $('al-ptin').focus({ preventScroll: true }); else $('al-amt').select();
    });
    $('al-pt').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const q = { kind: 'calcX', m: al.m, c: al.c, a: 1, xi: al.xi, answers: [[al.xi, F(0)]] };
      const r = I.evalTyped(q, [$('al-ptin').value]);
      if (r.status === 'invalid') { $('al-fb').innerHTML = '<div class="feedback">Write it as a point, like <span class="kbd">(3, 0)</span> or <span class="kbd">(-2/3, 0)</span>. That didn’t count.</div>'; return; }
      if (r.status === 'correct') { al.done = true; $('al-fb').innerHTML = `<div class="feedback hit"><b>Correct.</b> x-intercept (${fr(al.xi)}, 0).${r.items[0].note || ''} Copy the working into your workbook, then press New beam for another.</div>`; $('al-ptin').disabled = true; render(); return; }
      $('al-fb').innerHTML = `<div class="feedback miss"><b>Not quite.</b> ${r.items[0].diag}</div>`;
    });
    $('al-reset').addEventListener('click', () => { al.L = { a: F(0), b: F(0) }; al.R = { a: F(al.m), b: F(al.c) }; al.steps = []; al.solved = false; al.done = false; $('al-ptin').disabled = false; $('al-ptin').value = ''; $('al-fb').innerHTML = ''; $('al-msg').innerHTML = ''; render(); });
    $('al-new').addEventListener('click', () => { $('al-ptin').disabled = false; newBeam(); });
    newBeam();
  })();

  /* ---------- warm-up: both intercepts, no graph ---------- */
  let wq = null, wMiss = 0, wDone = false;
  function wuNew() {
    wq = I.practice(); wMiss = 0; wDone = false;
    $('wu-radar').innerHTML = `<div class="status">Beam equation &middot; no camera</div><div class="eq" style="font:600 clamp(24px,5vw,34px)/1.2 var(--f-mono)">${I.eqText(wq.m, wq.c)}</div>`;
    ['wu-y', 'wu-x'].forEach((id) => { $(id).value = ''; $(id).disabled = false; $(id).classList.remove('good', 'bad'); });
    $('wu-fb').innerHTML = ''; $('wu-sol').innerHTML = '';
  }
  const wuSol = () => { $('wu-sol').innerHTML = `<div class="solution"><h3>Check against your scrap paper</h3><ol>${wq.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>`; };
  $('wu-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (wDone) return;
    const r = I.evalTyped(wq, [$('wu-y').value, $('wu-x').value]);
    if (r.status === 'invalid') { $('wu-fb').innerHTML = '<div class="feedback">Write each answer as a point, like <span class="kbd">(0, 2)</span> and <span class="kbd">(-2/3, 0)</span>. That didn’t count.</div>'; return; }
    ['wu-y', 'wu-x'].forEach((id, i) => { $(id).classList.toggle('good', r.items[i].ok); $(id).classList.toggle('bad', !r.items[i].ok); });
    if (r.status === 'correct') { wDone = true; ['wu-y', 'wu-x'].forEach((id) => ($(id).disabled = true)); $('wu-fb').innerHTML = '<div class="feedback hit"><b>Both intercepts correct.</b> Press New equation to try another.</div>'; wuSol(); return; }
    wMiss += 1;
    if (wMiss >= 3) { wDone = true; ['wu-y', 'wu-x'].forEach((id) => ($(id).disabled = true)); $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not this time.</b> y-intercept (0, ${N(wq.c)}), x-intercept (${fr(wq.xi)}, 0). Compare with your scrap paper.</div>`; wuSol(); }
    else $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not quite.</b> ${I.missMessage(wq, r)}${wMiss === 2 ? '<br><br>' + I.nudge(wq, r) : ''}</div>`;
  });
  $('wu-new').addEventListener('click', wuNew);
  wuNew();

  /* ---------- missions ---------- */
  const specsOf = (q) => I.fieldSpecs(q);
  const lineThrough = (q) => (q.kind === 'readX' ? [q.x0, 0] : [0, q.c]);
  const drawLine = (g, q) => P.drawBeam(g.beam, [0, q.c], [1, q.c + q.m], 7);
  const plotBtn = (qq, i) => `${qq.labels[i]} &middot; ${i === 0 ? 'y-intercept' : 'x-intercept'}`;
  const onDone = (g, q) => drawLine(g, q);

  P.Shell({
    key: 'potc.intercepts.v1',
    core: I,
    gateText: (q) => (q.lite ? 'My working is set out on paper: Given, Working, Answer.' : 'My working is set out on paper: Given, Method, Working, Answer.'),
    canFire: (q, it) => q.kind !== 'plot' || P.plot.canFire(q, it),

    renderFigure(q, it, fig) {
      const done = it.status !== 'open';
      if (q.kind === 'plot') { P.plot.figure(fig, q, it, { onDone }); return; }
      const drawGrid = (labels) => {
        fig.innerHTML = `<div class="chart"><svg id="qsvg" role="img" aria-label="Coordinate grid with a laser beam"></svg></div>`;
        const g = P.makeGrid($('qsvg'), { R: 7 });
        drawLine(g, q);
        if (labels) {
          if (q.kind !== 'readX' && q.kind !== 'calcX') P.reticle(g.tri, 0, q.c, 'Y', '');
          if (q.kind !== 'readY' && q.kind !== 'calcY' && q.xi && Math.abs(frX(q.xi)) <= 7.4) P.reticle(g.tri, frX(q.xi), 0, 'X', '');
        }
      };
      if (q.kind === 'readY' || q.kind === 'readX') { drawGrid(done); return; }
      if (done) { drawGrid(true); return; }
      fig.innerHTML = `<div class="rulebox"><div class="cap">Beam equation &middot; no camera</div><div class="eq">${I.rule(q)}</div>` +
        `<p class="muted" style="font-size:15.5px">${q.chal ? 'The y is not on its own. You can still put x = 0 or y = 0 straight in.' : 'The graph appears once you have fired.'}</p></div>`;
    },

    extra: (q, it, done) => (q.kind === 'plot' && !done
      ? '<p class="muted" style="margin-bottom:12px;font-size:15.5px">Calculate both on paper first. Use a <a href="grids.html" target="_blank" rel="noopener">printable grid</a> if you want to sketch the line.</p>'
      : (q.kind === 'readY' || q.kind === 'readX') && !done ? '<p class="muted" style="margin-bottom:12px;font-size:15.5px">Read where the beam crosses the axis. From the next mission on, you calculate it.</p>' : ''),

    answerHTML(q, it, done, fire) {
      if (q.kind === 'plot') return P.plot.answerHTML(q, it, done, fire, plotBtn);
      return P.fieldsHTML(specsOf(q), it, done, fire);
    },
    collect(q, it) { if (q.kind !== 'plot') P.collectFields(specsOf(q).length, it); },

    evaluate(q, it) {
      if (q.kind === 'plot') {
        const r = I.evalPlot(q, it.data.pl || []);
        if (r.status === 'invalid') return { status: 'invalid', html: 'Place both ships on the grid first.' };
        it.data.res = r.items.map((i) => i.ok);
        if (r.status === 'correct') return { status: 'correct', detail: 'Both intercepts marked. The beam passes through both ships.' };
        return { status: 'wrong', msg: I.missMessage(q, r) };
      }
      const r = I.evalTyped(q, it.data.raw || []);
      if (r.status === 'invalid') {
        return { status: 'invalid', html: r.bad === 'single'
          ? 'An intercept is a <b>point</b>. Write both coordinates, like <span class="kbd">(0, 4)</span> for the y-intercept or <span class="kbd">(3, 0)</span> for the x-intercept. That wasn’t counted as a shot.'
          : 'Write each answer as a point, like <span class="kbd">(0, 4)</span> or <span class="kbd">(-2/3, 0)</span>. That wasn’t counted as a shot.' };
      }
      it.data.res = r.items.map((i) => i.ok);
      if (r.status === 'correct') {
        const note = r.items.map((i) => i.note).join('');
        return { status: 'correct', detail: q.answers.map((a) => `(${P.gHTML(a[0])}, ${P.gHTML(a[1])})`).join(' and ') + '.' + note };
      }
      return { status: 'wrong', msg: I.missMessage(q, r), items: r.items };
    },

    genericMiss: 'Not quite. Re-check which variable is zero, then the calculation.',
    nudge: (q, it, r) => I.nudge(q, r || { items: [] }),
    revealDetail: (q) => (q.kind === 'plot'
      ? `The ships were at Y(0, ${N(q.c)}) and X(${N(q.targets[1][0])}, 0). Compare the working below with your paper and correct it in a different colour.`
      : `The ${q.answers.length > 1 ? 'intercepts were ' : 'intercept was '}${q.answers.map((a) => `(${P.gHTML(a[0])}, ${P.gHTML(a[1])})`).join(' and ')}. Compare the working below with your paper and correct it in a different colour.`),

    afterRender(q, it, api, done) {
      if (done) return;
      if (q.kind === 'plot') P.plot.after(q, it, api, done, plotBtn);
      else P.focusFields(specsOf(q).length, it);
    },
  });
})();
