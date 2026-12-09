/* Midpoints module: briefing sandbox, warm-up, shell hooks */
(function () {
  'use strict';
  const P = window.POTC, M = P.midpoints, N = P.n;
  const $ = (id) => document.getElementById(id);
  const ptD = (x, y) => '(' + N(x) + ', ' + N(y) + ')';
  const br = (x) => (x < 0 ? '(' + N(x) + ')' : String(x));

  const segment = (g, A, B) => {
    P.svg('line', { class: 'beam-glow', x1: A[0], y1: -A[1], x2: B[0], y2: -B[1] }, g);
    P.svg('line', { class: 'beam', x1: A[0], y1: -A[1], x2: B[0], y2: -B[1] }, g);
  };

  /* ---------- briefing sandbox ---------- */
  const sb = { A: [-4, 1], B: [2, 5], done: {} };
  const sbSvg = $('sbsvg');
  const sbGrid = P.makeGrid(sbSvg, { R: 7 });
  const CH = [
    { id: 'origin', label: 'Midpoint at the origin', test: (m) => m[0] === 0 && m[1] === 0 },
    { id: 'half', label: 'A midpoint with a .5', test: (m) => m[0] % 1 !== 0 || m[1] % 1 !== 0 },
    { id: 'yaxis', label: 'Midpoint on the y-axis', test: (m) => m[0] === 0 && m[1] !== 0 },
    { id: 'xaxis', label: 'Midpoint on the x-axis', test: (m) => m[1] === 0 && m[0] !== 0 },
  ];
  function renderSb() {
    const A = sb.A, B = sb.B;
    sbGrid.beam.textContent = ''; sbGrid.tri.textContent = ''; sbGrid.ships.textContent = '';
    const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    segment(sbGrid.beam, A, B);
    P.reticle(sbGrid.tri, mid[0], mid[1], 'M', '');
    P.draggableShip(sbGrid.ships, A[0], A[1], 'A', 'A');
    P.draggableShip(sbGrid.ships, B[0], B[1], 'B', 'B');
    $('sb-readout').innerHTML =
      `<div class="row"><span>A${P.pt(A)}</span><span>B${P.pt(B)}</span></div>` +
      `<div>x = (${P.np(A[0])} + ${P.np(B[0])}) ÷ 2 = ${N(A[0] + B[0])} ÷ 2 = <b>${N(mid[0])}</b></div>` +
      `<div>y = (${P.np(A[1])} + ${P.np(B[1])}) ÷ 2 = ${N(A[1] + B[1])} ÷ 2 = <b>${N(mid[1])}</b></div>` +
      `<div>midpoint M = <b class="big">${ptD(mid[0], mid[1])}</b></div>`;
    CH.forEach((c) => { if (c.test(mid)) sb.done[c.id] = true; });
    $('sb-chips').innerHTML = CH.map((c) => `<span class="chip${sb.done[c.id] ? ' ok' : ''}"><span class="box">${sb.done[c.id] ? '✓' : ''}</span>${c.label}</span>`).join('');
  }
  P.dragShips(sbSvg, sb, renderSb, 6);
  renderSb();

  /* ---------- warm-up ---------- */
  let wq = null, wMiss = 0, wDone = false;
  function wuNew() {
    wq = M.practice(); wMiss = 0; wDone = false;
    $('wu-radar').innerHTML = `<div class="status">Camera offline &middot; radar contacts only</div>` +
      `<div class="contact"><span class="nm">A</span><span class="xy">${P.pt(wq.A)}</span></div>` +
      `<div class="contact"><span class="nm">B</span><span class="xy">${P.pt(wq.B)}</span></div>`;
    $('wu-ans').value = ''; $('wu-ans').disabled = false; $('wu-fb').innerHTML = ''; $('wu-sol').innerHTML = '';
  }
  const wuSol = () => { $('wu-sol').innerHTML = `<div class="solution"><h3>Check against your scrap paper</h3><ol>${wq.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>`; };
  $('wu-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (wDone) return;
    const r = M.evalTyped(wq, [$('wu-ans').value]);
    if (r.status === 'invalid') { $('wu-fb').innerHTML = '<div class="feedback">Write the midpoint like <span class="kbd">(2, -1.5)</span>. A decimal or a fraction is fine. That didn’t count.</div>'; return; }
    if (r.status === 'correct') { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback hit"><b>Correct.</b> M${ptD(wq.mid[0], wq.mid[1])}. Press New pair to try another.</div>`; wuSol(); return; }
    wMiss += 1;
    if (wMiss >= 3) { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not this time.</b> The midpoint was ${ptD(wq.mid[0], wq.mid[1])}. Compare with your scrap paper.</div>`; wuSol(); }
    else $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not quite.</b> ${r.items[0].diag}${wMiss === 2 ? '<br><br>' + M.nudge(wq) : ''}</div>`;
  });
  $('wu-new').addEventListener('click', wuNew);
  wuNew();


  /* ---------- scaffold: drag the numbers into the formula (shared scaffold.js) ---------- */
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  P.Scaffold({
    chips: { ax: 'x1', bx: 'x2', ay: 'y1', by: 'y2' },
    slotOrder: ['x1', 'x2', 'y1', 'y2'],
    title: 'Midpoint formula',
    newQ: () => M.practice(),
    chipVal: (q, id) => ({ ax: q.A[0], ay: q.A[1], bx: q.B[0], by: q.B[1] }[id]),
    chipDesc: { ax: 'the x of A', bx: 'the x of B', ay: 'the y of A', by: 'the y of B' },
    chipLab: { ax: 'x of A', ay: 'y of A', bx: 'x of B', by: 'y of B' },
    coordsHTML: (chip) => `<span class="pt">A(${chip('ax')}, ${chip('ay')})</span><span class="pt">B(${chip('bx')}, ${chip('by')})</span>`,
    slotLab: { x1: 'x₁', x2: 'x₂', y1: 'y₁', y2: 'y₂' },
    slotShow: (q, s, v) => (s === 'x2' || s === 'y2' ? br(v) : N(v)),
    formulaHTML: (slot) =>
      `<div class="dd-row"><span class="op">M = (x, y), where</span></div>` +
      `<div class="dd-row"><span>x =</span><span class="op">(</span>${slot('x1')}<span class="op">+</span>${slot('x2')}<span class="op">) ÷ 2</span></div>` +
      `<div class="dd-row"><span>y =</span><span class="op">(</span>${slot('y1')}<span class="op">+</span>${slot('y2')}<span class="op">) ÷ 2</span></div>`,
    mismatch(id, slot) {
      const D = { ax: 'the x of A', bx: 'the x of B', ay: 'the y of A', by: 'the y of B' }[id];
      const isX = id[1] === 'x', slotX = slot[0] === 'x';
      const L = { x1: 'x₁', x2: 'x₂', y1: 'y₁', y2: 'y₂' }[slot];
      return isX !== slotX ? `That is ${D}. The box for ${L} needs ${slotX ? 'an x-value' : 'a y-value'}.`
        : `That is ${D}. The box for ${L} needs ${slotX ? 'the x' : 'the y'} of ${slot[1] === '1' ? 'A' : 'B'} (the ${slot[1] === '1' ? 'first' : 'second'} point).`;
    },
    givenRows: (q) => [{ l: 'Given', t: `A${P.pt(q.A)} and B${P.pt(q.B)}` }, { l: 'Method', t: 'M = ((x₁ + x₂) ÷ 2, (y₁ + y₂) ÷ 2)', n: 'the average of the x-values, and of the y-values' }],
    filledRows: (q) => [{ l: 'Working', t: `x = (${N(q.A[0])} + ${br(q.B[0])}) ÷ 2`, need: ['x1', 'x2'], n: 'x-values go in the x line' }, { l: '', t: `y = (${N(q.A[1])} + ${br(q.B[1])}) ÷ 2`, need: ['y1', 'y2'], n: 'y-values go in the y line' }],
    doneRow: (q) => `M<b>${ptD(q.mid[0], q.mid[1])}</b>`,
    doneNote: () => 'write x first, then y',
    stages(q) {
      const sx = q.A[0] + q.B[0], sy = q.A[1] + q.B[1];
      const sumHint = (v, a, b) => (u) => (near(u.val, a - b) || near(u.val, b - a) ? 'You subtracted. The formula <b>adds</b> the two values first.'
        : near(u.val, Math.abs(a) + Math.abs(b)) && (a < 0 || b < 0) ? 'Watch the negative. Adding a negative number moves you down the number line.' : `Add the two ${v}-values: ${N(a)} + ${br(b)}.`);
      const halfHint = (sum) => (u) => (near(u.val, sum) ? 'That is the sum. Now <b>halve</b> it: divide by 2.' : near(u.val, sum * 2) ? 'You doubled it. Halving means dividing by 2.' : 'Divide the sum by 2. A half is fine, like 2.5.');
      return [
        { lab: `Add the x-values: ${N(q.A[0])} + ${br(q.B[0])} =`, val: sx, row: `x = ${N(sx)} ÷ 2`, pre: 'x = ', post: ' ÷ 2', note: 'add the x-values', hint: sumHint('x', q.A[0], q.B[0]), reveal: `The answer is ${N(sx)}. Type it in to carry on.` },
        { lab: `Halve it: ${N(sx)} ÷ 2 =`, val: q.mid[0], tail: `= <b>${N(q.mid[0])}</b>`, pre: '= ', note: 'halve it', hint: halfHint(sx), reveal: `The answer is ${N(q.mid[0])}. Type it in to carry on.` },
        { lab: `Add the y-values: ${N(q.A[1])} + ${br(q.B[1])} =`, val: sy, row: `y = ${N(sy)} ÷ 2`, pre: 'y = ', post: ' ÷ 2', note: 'add the y-values', hint: sumHint('y', q.A[1], q.B[1]), reveal: `The answer is ${N(sy)}. Type it in to carry on.` },
        { lab: `Halve it: ${N(sy)} ÷ 2 =`, val: q.mid[1], tail: `= <b>${N(q.mid[1])}</b>`, pre: '= ', note: 'halve it', hint: halfHint(sy), reveal: `The answer is ${N(q.mid[1])}. Type it in to carry on.` },
      ];
    },
  });

  /* ---------- missions ---------- */
  const fits = (q) => [q.A, q.B, q.mid].every((p) => Math.abs(p[0]) <= 7 && Math.abs(p[1]) <= 7);
  const specLabel = (q) => (q.kind === 'missing' ? 'Coordinates of B' : 'Midpoint M');
  const scene = (g, q, withM) => {
    segment(g.beam, q.A, q.B);
    P.shipShape(g.ships, q.A[0], q.A[1], 'A');
    P.shipShape(g.ships, q.B[0], q.B[1], 'B');
    if (withM) { P.reticle(g.tri, q.mid[0], q.mid[1], 'M', ''); P.pointLabel(g.tri, q.mid[0], q.mid[1], ptD(q.mid[0], q.mid[1])); }
  };

  P.Shell({
    key: 'potc.midpoints.v1',
    core: M,
    canFire: (q, it) => q.kind !== 'plot' || P.plot.canFire(q, it),

    renderFigure(q, it, fig) {
      const done = it.status !== 'open';
      if (q.kind === 'plot') {
        P.plot.figure(fig, q, it, { onDone: (g, qq) => { segment(g.beam, qq.A, qq.B); P.shipShape(g.beam, qq.A[0], qq.A[1], 'A'); P.shipShape(g.beam, qq.B[0], qq.B[1], 'B'); } });
        return;
      }
      if (q.kind === 'graph') {
        fig.innerHTML = `<div class="chart"><svg id="qsvg" role="img" aria-label="Grid with ships A and B"></svg></div>`;
        const g = P.makeGrid($('qsvg'), { R: 7 });
        if (done) scene(g, q, true);
        else { P.shipShape(g.ships, q.A[0], q.A[1], 'A'); P.shipShape(g.ships, q.B[0], q.B[1], 'B'); }
        return;
      }
      if (done && fits(q)) {
        fig.innerHTML = `<div class="chart"><svg id="qsvg" role="img" aria-label="Grid showing the two ships and their midpoint"></svg></div>`;
        scene(P.makeGrid($('qsvg'), { R: 7 }), q, true);
        return;
      }
      const rows = q.kind === 'beam'
        ? `<div class="contact"><span class="nm">Beam</span><span class="xy">${M.eq(q.m, q.c)}</span></div><div class="contact"><span class="nm">Ships at</span><span class="xy">x = ${N(q.A[0])}, x = ${N(q.B[0])}</span></div>`
        : q.kind === 'missing'
          ? `<div class="contact"><span class="nm">A</span><span class="xy">${P.pt(q.A)}</span></div><div class="contact"><span class="nm">M &middot; midpoint</span><span class="xy">${P.pt(q.mid)}</span></div>`
          : `<div class="contact"><span class="nm">A</span><span class="xy">${P.pt(q.A)}</span></div><div class="contact"><span class="nm">B</span><span class="xy">${P.pt(q.B)}</span></div>`;
      fig.innerHTML = `<div class="radar-off"><div class="status">Camera offline &middot; radar contacts only</div>${rows}<p class="muted" style="font-size:15px">No grid on this one. Use the coordinates and the midpoint formula.</p></div>`;
    },

    extra: (q, it, done) => (q.kind === 'graph' && !done ? '<p class="muted" style="margin-bottom:12px;font-size:15.5px">Read both coordinates from the grid and copy them onto your paper. Then calculate.</p>'
      : q.kind === 'plot' && !done ? '<p class="muted" style="margin-bottom:12px;font-size:15.5px">Calculate the midpoint on paper first. Use a <a href="grids.html" target="_blank" rel="noopener">printable grid</a> to mark it.</p>' : ''),

    answerHTML(q, it, done, fire) {
      if (q.kind === 'plot') return P.plot.answerHTML(q, it, done, fire, (qq) => 'Midpoint M');
      return P.fieldsHTML([{ label: specLabel(q), ph: '(x, y)' }], it, done, fire);
    },
    collect(q, it) { if (q.kind !== 'plot') P.collectFields(1, it); },

    evaluate(q, it) {
      const r = q.kind === 'plot' ? M.evalPlot(q, it.data.pl || []) : M.evalTyped(q, it.data.raw || []);
      if (r.status === 'invalid') return { status: 'invalid', html: q.kind === 'plot' ? 'Place the ship on the grid first.' : 'Write the point like <span class="kbd">(2, -1.5)</span> or <span class="kbd">(5/2, -3/2)</span>. That wasn’t counted as a shot.' };
      it.data.res = r.items.map((i) => i.ok);
      if (r.status === 'correct') return { status: 'correct', detail: (q.kind === 'missing' ? 'B' : 'M') + ptD(q.ans[0], q.ans[1]) + '.' };
      return { status: 'wrong', msg: r.items[0].diag, items: r.items };
    },

    genericMiss: 'Not quite. Add the two x-values and halve, then the two y-values and halve.',
    nudge: (q) => M.nudge(q),
    revealDetail: (q) => `The ${q.kind === 'missing' ? 'other end was B' : 'midpoint was M'}${ptD(q.ans[0], q.ans[1])}. Compare the working below with your paper and correct it in a different colour.`,
    afterRender(q, it, api, done) {
      if (done) return;
      if (q.kind === 'plot') P.plot.after(q, it, api, done, () => 'Midpoint M');
      else P.focusFields(1, it);
    },
  });
})();
