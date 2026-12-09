/* Targeting coordinates module: briefing diagram, sandbox, warm-up and mission hooks */
(function () {
  'use strict';
  const P = window.POTC, C = P.coordinates;
  const $ = (id) => document.getElementById(id);
  const N = P.n, PT = P.pt;

  /* ---------- labelled diagram of the plane ---------- */
  (function () {
    const svg = $('diagram');
    const g = P.makeGrid(svg, { R: 6 });
    const t = (x, y, txt, anchor) => { const e = P.svg('text', { class: 'ann', x, y: -y, 'text-anchor': anchor || 'start' }, g.tri); e.textContent = txt; };
    t(6.2, 1.15, 'x-axis', 'end');
    t(0.4, 5.75, 'y-axis');
    t(-0.3, -1.5, 'origin (0, 0)', 'end');
    P.drawGuides(g.tri, [2, 4]);
    P.shipShape(g.ships, 2, 4, 'A');
    t(2.4, 4.9, '(2, 4)');
    t(2, -1.35, 'x = 2', 'middle');
    t(-1.0, 3.85, 'y = 4', 'end');
  })();

  /* ---------- sandbox: one ship, live readout ---------- */
  const sb = { A: [3, -2], done: {} };
  const sbSvg = $('sbsvg');
  const sbGrid = P.makeGrid(sbSvg, { R: 7 });
  const CH = [
    { id: 'origin', label: 'The origin', test: (p) => p[0] === 0 && p[1] === 0 },
    { id: 'xaxis', label: 'A point on the x-axis', test: (p) => p[1] === 0 && p[0] !== 0 },
    { id: 'yaxis', label: 'A point on the y-axis', test: (p) => p[0] === 0 && p[1] !== 0 },
    { id: 'negneg', label: 'Both coordinates negative', test: (p) => p[0] < 0 && p[1] < 0 },
    { id: 'upleft', label: 'Left of the y-axis, above the x-axis', test: (p) => p[0] < 0 && p[1] > 0 },
  ];
  const across = (x) => (x === 0 ? '0 across: it is on the y-axis' : `${Math.abs(x)} ${x > 0 ? 'right' : 'left'} of the y-axis`);
  const updown = (y) => (y === 0 ? '0 up or down: it is on the x-axis' : `${Math.abs(y)} ${y > 0 ? 'above' : 'below'} the x-axis`);
  function renderSandbox() {
    sbGrid.tri.textContent = ''; sbGrid.ships.textContent = '';
    P.drawGuides(sbGrid.tri, sb.A);
    P.draggableShip(sbGrid.ships, sb.A[0], sb.A[1], 'A', 'A');
    const [x, y] = sb.A;
    $('sb-readout').innerHTML =
      `<div class="row"><span class="big">A${PT(sb.A)}</span></div>` +
      `<div><span style="color:var(--run)">x = <b>${N(x)}</b></span> &nbsp;${across(x)}</div>` +
      `<div><span style="color:var(--rise)">y = <b>${N(y)}</b></span> &nbsp;${updown(y)}</div>`;
    CH.forEach((c) => { if (c.test(sb.A)) sb.done[c.id] = true; });
    $('sb-chips').innerHTML = CH.map((c) => `<span class="chip${sb.done[c.id] ? ' ok' : ''}"><span class="box">${sb.done[c.id] ? '✓' : ''}</span>${c.label}</span>`).join('');
  }
  P.dragShips(sbSvg, sb, renderSandbox, 6);
  renderSandbox();

  /* ---------- warm-up: call the shot ---------- */
  const wuSvg = $('wusvg');
  let wq = null, wMiss = 0, wDone = false;
  function wuDraw(showGuides) {
    const g = P.makeGrid(wuSvg, { R: 7 });
    P.shipShape(g.ships, wq.targets[0][0], wq.targets[0][1], 'A');
    if (showGuides) P.drawGuides(g.tri, wq.targets[0]);
  }
  function wuNew() {
    wq = C.practice(); wMiss = 0; wDone = false;
    wuDraw(false);
    $('wu-ans').value = ''; $('wu-ans').disabled = false;
    $('wu-fb').innerHTML = ''; $('wu-sol').innerHTML = '';
  }
  const wuSolution = () => { $('wu-sol').innerHTML = `<div class="solution"><h3>Check against your scrap paper</h3><ol>${wq.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>`; };
  $('wu-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (wDone) return;
    const u = C.parsePoint($('wu-ans').value);
    if (u === null || u === 'decimal') { $('wu-fb').innerHTML = '<div class="feedback">Write the coordinates like <span class="kbd">(3, -2)</span>: x first, then y, as whole numbers.</div>'; return; }
    const t = wq.targets[0];
    if (u[0] === t[0] && u[1] === t[1]) {
      wDone = true; $('wu-ans').disabled = true; wuDraw(true);
      $('wu-fb').innerHTML = `<div class="feedback hit"><b>Correct.</b> A${PT(t)}. Press New point to try another.</div>`;
      wuSolution();
    } else {
      wMiss += 1;
      const d = C.diagnose(t, u, 'read') || 'Not quite. Count across from the y-axis for x, then up or down from the x-axis for y.';
      if (wMiss >= 3) { wDone = true; $('wu-ans').disabled = true; wuDraw(true); $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not this time.</b> The point was A${PT(t)}.</div>`; wuSolution(); }
      else { if (wMiss === 2) wuDraw(true); $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not quite.</b> ${d}${wMiss === 2 ? '<br><br>Look where the dashed lines meet the axes.' : ''}</div>`; }
    }
  });
  $('wu-new').addEventListener('click', wuNew);
  wuNew();

  /* ---------- missions ---------- */
  const lbls = (q) => q.targets.map((t, i) => `${q.labels[i]}${PT(t)}`).join('  ');
  const fieldSpecs = (q) => q.targets.map((t, i) => ({ label: q.targets.length === 1 ? 'Coordinates of A' : q.labels[i], ph: '(x, y)' }));

  P.Shell({
    key: 'potc.coordinates.v1',
    core: C,
    gateText: () => 'My working is set out on paper: Given, Working, Answer.',
    canFire: (q, it) => q.kind === 'read' || P.plot.canFire(q, it),

    renderFigure(q, it, fig) {
      if (q.kind === 'plot') { P.plot.figure(fig, q, it); return; }
      const done = it.status !== 'open';
      fig.innerHTML = `<div class="chart"><svg id="qsvg" role="img" aria-label="Coordinate grid showing ${q.targets.length > 1 ? 'three ships' : 'one ship'}"></svg></div>`;
      const g = P.makeGrid($('qsvg'), { R: 7 });
      const showG = it.att >= 2 || done;
      q.targets.forEach((t, i) => {
        if (showG) P.drawGuides(g.tri, t);
        P.shipShape(g.ships, t[0], t[1], q.labels[i]);
        if (done) P.pointLabel(g.tri, t[0], t[1], PT(t));
      });
    },

    extra: (q, it, done) => (q.kind === 'plot' && !done
      ? '<p class="muted" style="margin-bottom:12px;font-size:15.5px">On paper, sketch a set of axes (or use a <a href="grids.html" target="_blank" rel="noopener">printable grid</a>) and mark each target with its number.</p>' : ''),

    answerHTML: (q, it, done, fire) => (q.kind === 'plot' ? P.plot.answerHTML(q, it, done, fire) : P.fieldsHTML(fieldSpecs(q), it, done, fire)),
    collect(q, it) { if (q.kind === 'read') P.collectFields(q.targets.length, it); },

    evaluate(q, it) {
      const r = q.kind === 'read' ? C.evalRead(q, it.data.raw || []) : C.evalPlot(q, it.data.pl || []);
      if (r.status === 'invalid') {
        const why = r.items.find((i) => i.bad).bad;
        return { status: 'invalid', html: why === 'decimal' ? 'Coordinates here are whole numbers. That wasn\u2019t counted as a shot.' : why === 'missing' ? 'Place every target on the grid first.' : 'Write each answer like <span class="kbd">(3, -2)</span>: x first, then y. That wasn\u2019t counted as a shot.' };
      }
      it.data.res = r.items.map((i) => i.ok);
      if (r.status === 'correct') return { status: 'correct', detail: q.kind === 'read' ? lbls(q) : 'All targets on the mark.', items: r.items };
      return { status: 'wrong', msg: C.missMessage(q, r), items: r.items };
    },

    genericMiss: 'Not quite. Remember x first (across), then y (up or down), counting from the origin.',
    nudge: (q, it, r) => C.nudge(q, r),
    revealDetail: (q) => (q.kind === 'read'
      ? `The coordinates were ${lbls(q)}. Compare the working below with your paper and correct it in a different colour.`
      : `The targets were ${q.targets.map((t, i) => (q.targets.length > 1 ? q.labels[i] + ' ' : '') + PT(t)).join(', ')}, shown on the grid. Correct your paper in a different colour.`),

    afterRender(q, it, api, done) {
      if (done) return;
      if (q.kind === 'read') P.focusFields(q.targets.length, it);
      else P.plot.after(q, it, api, done);
    },
  });
})();
