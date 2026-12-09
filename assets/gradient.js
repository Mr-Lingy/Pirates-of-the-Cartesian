/* Gradient module: briefing sandbox, warm-up, and hooks for the shared mission shell */
(function () {
  'use strict';
  const P = window.POTC, G = P.gradient;
  const $ = (id) => document.getElementById(id);

  /* ---------- briefing sandbox ---------- */
  const sb = { A: [-3, -2], B: [3, 2], done: {} };
  const sbSvg = $('sbsvg');
  const sbGrid = P.makeGrid(sbSvg, { R: 7 });
  const CHALLENGES = [
    { id: 'two', label: 'Gradient 2', test: (m) => m && !m.undef && m.n === 2 && m.d === 1 },
    { id: 'half', label: 'Gradient 1/2', test: (m) => m && !m.undef && m.n === 1 && m.d === 2 },
    { id: 'down', label: 'A beam sloping down', test: (m) => m && !m.undef && m.n < 0 },
    { id: 'zero', label: 'Zero gradient', test: (m) => m && !m.undef && m.n === 0 },
    { id: 'undef', label: 'Undefined gradient', test: (m) => m && m.undef },
  ];
  function sbGradient() {
    const run = sb.B[0] - sb.A[0], rise = sb.B[1] - sb.A[1];
    if (run === 0 && rise === 0) return null;
    return run === 0 ? { undef: true } : P.reduce(rise, run);
  }
  function renderSandbox() {
    P.drawBeam(sbGrid.beam, sb.A, sb.B, 7);
    if (sb.A[0] === sb.B[0] && sb.A[1] === sb.B[1]) sbGrid.beam.textContent = '';
    P.drawTriangle(sbGrid.tri, sb.A, sb.B, true);
    sbGrid.ships.textContent = '';
    P.draggableShip(sbGrid.ships, sb.A[0], sb.A[1], 'A', 'A');
    P.draggableShip(sbGrid.ships, sb.B[0], sb.B[1], 'B', 'B');
    const [x1, y1] = sb.A, [x2, y2] = sb.B, rise = y2 - y1, run = x2 - x1, m = sbGradient();
    let mTxt, tag;
    if (!m) { mTxt = 'Both ships are on the same square. Move one.'; tag = ''; }
    else if (m.undef) { mTxt = `${P.n(rise)} ÷ 0 can’t be worked out, so <b class="big">undefined</b>`; tag = '<span class="pill" style="color:var(--rise)">Straight up</span>'; }
    else if (m.n === 0) { mTxt = `0 ÷ ${P.n(run)} = <b class="big">0</b>`; tag = '<span class="pill" style="color:var(--run)">Flat</span>'; }
    else {
      mTxt = `${P.n(rise)} ÷ ${P.n(run)} = <b class="big">${P.gHTML(m)}</b>`;
      tag = m.n > 0 ? '<span class="pill" style="color:var(--hit)">Slopes up</span>' : '<span class="pill" style="color:var(--miss)">Slopes down</span>';
    }
    $('sb-readout').innerHTML =
      `<div class="row"><span>A${P.pt(sb.A)}</span><span>B${P.pt(sb.B)}</span>${tag}</div>` +
      `<div>rise = ${P.np(y2)} − ${P.np(y1)} = <b>${P.n(rise)}</b></div>` +
      `<div>run = ${P.np(x2)} − ${P.np(x1)} = <b>${P.n(run)}</b></div>` +
      `<div>gradient = ${mTxt}</div>`;
    CHALLENGES.forEach((c) => { if (c.test(m)) sb.done[c.id] = true; });
    $('sb-chips').innerHTML = CHALLENGES.map((c) =>
      `<span class="chip${sb.done[c.id] ? ' ok' : ''}"><span class="box">${sb.done[c.id] ? '✓' : ''}</span>${c.label}</span>`).join('');
  }
  P.dragShips(sbSvg, sb, renderSandbox, 6);
  renderSandbox();


  /* ---------- guided practice: drag the numbers into the gradient formula ---------- */
  (function () {
    const N = P.n;
    const br = (x) => (x < 0 ? '(' + N(x) + ')' : String(x));
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    P.Scaffold({
      title: 'Gradient formula',
      chips: { ax: 'x1', ay: 'y1', bx: 'x2', by: 'y2' },
      slotOrder: ['y2', 'y1', 'x2', 'x1'],
      newQ: () => G.practice(),
      chipVal: (q, id) => ({ ax: q.p1[0], ay: q.p1[1], bx: q.p2[0], by: q.p2[1] }[id]),
      chipDesc: { ax: 'the x of A', bx: 'the x of B', ay: 'the y of A', by: 'the y of B' },
      chipLab: { ax: 'x of A', ay: 'y of A', bx: 'x of B', by: 'y of B' },
      coordsHTML: (chip) => `<span class="pt">A(${chip('ax')}, ${chip('ay')})</span><span class="pt">B(${chip('bx')}, ${chip('by')})</span>`,
      slotLab: { x1: 'x₁', x2: 'x₂', y1: 'y₁', y2: 'y₂' },
      slotShow: (q, s, v) => (s === 'x1' || s === 'y1' ? br(v) : N(v)),
      formulaHTML: (slot) =>
        `<div class="dd-row"><span class="op">m = rise ÷ run, where</span></div>` +
        `<div class="dd-row"><span>rise =</span>${slot('y2')}<span class="op">−</span>${slot('y1')}</div>` +
        `<div class="dd-row"><span>run =</span>${slot('x2')}<span class="op">−</span>${slot('x1')}</div>`,
      mismatch(id, slot) {
        const D = { ax: 'the x of A', bx: 'the x of B', ay: 'the y of A', by: 'the y of B' }[id];
        const isX = id[1] === 'x', slotX = slot[0] === 'x';
        const L = { x1: 'x₁', x2: 'x₂', y1: 'y₁', y2: 'y₂' }[slot];
        return isX !== slotX ? `That is ${D}. The box for ${L} needs ${slotX ? 'an x-value' : 'a y-value'}.`
          : `That is ${D}. The box for ${L} needs ${slotX ? 'the x' : 'the y'} of ${slot[1] === '1' ? 'A' : 'B'} (the ${slot[1] === '1' ? 'first' : 'second'} point).`;
      },
      givenRows: (q) => [{ l: 'Given', t: `A${P.pt(q.p1)} and B${P.pt(q.p2)}` }, { l: 'Method', t: 'm = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁)', n: 'gradient is rise over run' }],
      filledRows: (q) => [
        { l: 'Working', t: `rise = ${N(q.p2[1])} − ${br(q.p1[1])}`, need: ['y1', 'y2'], n: 'second y minus first y' },
        { l: '', t: `run = ${N(q.p2[0])} − ${br(q.p1[0])}`, need: ['x1', 'x2'], n: 'second x minus first x' },
      ],
      doneRow: (q) => `m = <b>${P.gText(q.m)}</b>`,
      doneNote: (q) => (q.m.undef ? 'run is 0, so undefined' : q.m.n === 0 ? 'flat beam: rise is 0' : 'simplest form'),
      stages(q) {
        const dy = q.p2[1] - q.p1[1], dx = q.p2[0] - q.p1[0];
        const subHint = (a, b, sub) => (u) => (near(u.val, -sub) ? 'Check the order: it is the second point minus the first, ' + N(b) + ' − ' + br(a) + '.'
          : near(u.val, a + b) && a < 0 ? 'Subtracting a negative number adds: ' + N(b) + ' − ' + br(a) + ' = ' + N(b) + ' + ' + N(-a) + '.' : near(u.val, a + b) ? 'You added. Find the change: second value minus first value, ' + N(b) + ' − ' + br(a) + '.' : 'Subtract: ' + N(b) + ' − ' + br(a) + '.');
        const ansTxt = P.gText(q.m);
        return [
          { lab: `Rise: ${N(q.p2[1])} − ${br(q.p1[1])} =`, val: dy, row: `rise = ${N(dy)}`, pre: 'rise = ', note: q.p1[1] < 0 ? 'minus a negative is plus' : 'up is positive, down is negative', hint: subHint(q.p1[1], q.p2[1], dy), reveal: `The answer is ${N(dy)}. Type it in to carry on.` },
          { lab: `Run: ${N(q.p2[0])} − ${br(q.p1[0])} =`, val: dx, row: `run = ${N(dx)}`, pre: 'run = ', note: q.p1[0] < 0 ? 'minus a negative is plus' : 'right is positive, left is negative', hint: subHint(q.p1[0], q.p2[0], dx), reveal: `The answer is ${N(dx)}. Type it in to carry on.` },
          { lab: `Gradient: ${N(dy)} ÷ ${br(dx)} =  (simplest form${dx === 0 ? ', or the word undefined' : ''})`,
            check(raw) {
              const u = P.parseAnswer(raw);
              if (!u || (u.kind !== 'num' && u.kind !== 'undef' && u.kind !== 'divzero')) return { status: 'invalid', msg: 'Enter a number, a fraction like 3/4' + (dx === 0 ? ', or the word undefined' : '') + '. That didn’t count.' };
              if (G.isCorrect(q, u)) {
                if (u.kind === 'num' && u.frac && !u.simplified) return { status: 'wrong', msg: 'That is the right value, but simplify the fraction first.' };
                return { status: 'ok' };
              }
              return { status: 'wrong', msg: G.diagnose(q, u) || (dx === 0 ? 'The run is 0, so you cannot divide. What do we call that?' : `Divide the rise by the run: ${N(dy)} ÷ ${br(dx)}, then simplify.`) };
            },
            row: `m = ${N(dy)} ÷ ${br(dx)} = <b>${ansTxt}</b>`, pre: `m = ${N(dy)} ÷ ${br(dx)} = `, note: dx === 0 ? 'run is 0, so undefined' : 'simplify the fraction',
            reveal: `The answer is ${ansTxt}. Type it in to carry on.` },
        ];
      },
    });
  })();

  /* ---------- warm-up: coordinates only ---------- */
  let wq = null, wMiss = 0, wDone = false;
  function wuNew() {
    wq = G.practice(); wMiss = 0; wDone = false;
    $('wu-radar').innerHTML =
      `<div class="status">Camera offline &middot; radar contacts only</div>` +
      `<div class="contact"><span class="nm">A</span><span class="xy">${P.pt(wq.p1)}</span></div>` +
      `<div class="contact"><span class="nm">B</span><span class="xy">${P.pt(wq.p2)}</span></div>`;
    $('wu-ans').value = ''; $('wu-ans').disabled = false;
    $('wu-fb').innerHTML = ''; $('wu-sol').innerHTML = '';
  }
  const wuSolution = () => { $('wu-sol').innerHTML = `<div class="solution"><h3>Check against your scrap paper</h3><ol>${wq.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>`; };
  $('wu-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (wDone) return;
    const u = P.parseAnswer($('wu-ans').value);
    if (!u) { $('wu-fb').innerHTML = '<div class="feedback">Enter a whole number, a fraction like <span class="kbd">-3/4</span>, or the word <span class="kbd">undefined</span>.</div>'; return; }
    if (G.isCorrect(wq, u)) {
      wDone = true; $('wu-ans').disabled = true;
      $('wu-fb').innerHTML = `<div class="feedback hit"><b>Correct.</b> Gradient ${P.gHTML(wq.m)}. Press New pair to try another.</div>`;
      wuSolution();
    } else {
      wMiss += 1;
      const d = G.diagnose(wq, u) || 'Not quite. Check each subtraction, and keep the same order on the top and the bottom.';
      if (wMiss >= 3) { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not this time.</b> The gradient was ${P.gHTML(wq.m)}. Compare the working with your scrap paper.</div>`; wuSolution(); }
      else $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not quite.</b> ${d}${wMiss === 2 ? '<br><br>' + G.nudgeCoords(wq) : ''}</div>`;
    }
  });
  $('wu-new').addEventListener('click', wuNew);
  wuNew();

  /* ---------- missions (shared shell) ---------- */
  P.Shell({
    key: 'potc.gradient.v1',
    core: G,
    renderFigure(q, it, fig) {
      const done = it.status !== 'open';
      if (q.kind === 'coords' && !done) {
        fig.innerHTML =
          `<div class="radar-off"><div class="status">Camera offline &middot; radar contacts only</div>` +
          `<div class="contact"><span class="nm">A &middot; ${q.names[0]}</span><span class="xy">${P.pt(q.p1)}</span></div>` +
          `<div class="contact"><span class="nm">B &middot; ${q.names[1]}</span><span class="xy">${P.pt(q.p2)}</span></div>` +
          `<p class="muted" style="font-size:15px">No grid on this one. Use the coordinates and the gradient formula.</p></div>`;
        return;
      }
      fig.innerHTML = `<div class="chart"><svg id="qsvg" role="img" aria-label="Coordinate grid showing two ships joined by a laser beam"></svg></div>`;
      const g = P.makeGrid($('qsvg'), { R: 7 });
      P.drawBeam(g.beam, q.p1, q.p2, 7);
      if (done) P.drawTriangle(g.tri, q.p1, q.p2, true);
      P.shipShape(g.ships, q.p1[0], q.p1[1], 'A');
      P.shipShape(g.ships, q.p2[0], q.p2[1], 'B');
    },
    extra: (q, it, done) => (q.kind === 'graph' && !done ? '<p class="muted" style="margin-bottom:12px;font-size:15.5px">Read both coordinates from the grid and copy them onto your paper.</p>' : ''),
    answerHTML: (q, it, done, fire) =>
      `<div class="fire-row"><div class="field"><label for="ans">Gradient</label>` +
      `<input id="ans" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. -3/4" value="${P.esc(it.data.raw || '')}" ${done ? 'disabled' : ''}></div>${fire}</div>`,
    collect: (q, it) => { it.data.raw = $('ans').value; },
    evaluate(q, it) {
      const u = P.parseAnswer(it.data.raw);
      if (!u) return { status: 'invalid', html: 'Enter a whole number, a fraction like <span class="kbd">-3/4</span>, a decimal, or the word <span class="kbd">undefined</span>. That wasn’t counted as a shot.' };
      if (G.isCorrect(q, u)) {
        const note = u.kind === 'num' && u.frac && !u.simplified ? ` Your fraction is right but not simplified. Simplest form: <b>${P.gHTML(q.m)}</b>.` : '';
        return { status: 'correct', detail: `Gradient ${P.gHTML(q.m)}.${note}` };
      }
      return { status: 'wrong', msg: G.diagnose(q, u) };
    },
    genericMiss: 'Not quite. Re-check both coordinates on your paper, then the rise and the run.',
    nudge: (q) => G.nudgeCoords(q),
    revealDetail: (q) => `The gradient was ${P.gHTML(q.m)}. Compare the working below with your paper and correct it in a different colour.`,
    afterRender(q, it, api, done) {
      if (done) return;
      const a = $('ans');
      a.focus({ preventScroll: true });
      if (it.att > 0) a.select();
    },
  });
})();
