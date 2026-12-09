/* Distance module: briefing sandbox, warm-up, drag scaffold, shell hooks */
(function () {
  'use strict';
  const P = window.POTC, D = P.distance, N = P.n;
  const $ = (id) => document.getElementById(id);
  const br = (x) => (x < 0 ? '(' + N(x) + ')' : String(x));
  const isSq = (n) => Number.isInteger(Math.sqrt(n));
  const d2Of = (A, B) => (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2;
  const distHTML = (d2) => (isSq(d2) ? `<b>${Math.sqrt(d2)}</b>` : `<b>${D.surdText(d2)}</b> ≈ ${Math.sqrt(d2).toFixed(1)}`);

  const segment = (g, A, B) => {
    P.svg('line', { class: 'beam-glow', x1: A[0], y1: -A[1], x2: B[0], y2: -B[1] }, g);
    P.svg('line', { class: 'beam', x1: A[0], y1: -A[1], x2: B[0], y2: -B[1] }, g);
  };
  // dashed legs of the right-angled triangle, labelled with the differences
  const legs = (g, A, B, labels) => {
    g.textContent = '';
    const dx = B[0] - A[0], dy = B[1] - A[1], c = [B[0], A[1]];
    if (dx !== 0) P.svg('line', { class: 'run-l', x1: A[0], y1: -A[1], x2: c[0], y2: -c[1] }, g);
    if (dy !== 0) P.svg('line', { class: 'rise-l', x1: c[0], y1: -c[1], x2: B[0], y2: -B[1] }, g);
    if (!labels) return;
    if (dx !== 0) { const t = P.svg('text', { class: 'run-t', x: (A[0] + c[0]) / 2, y: -A[1] + (dy > 0 ? 0.75 : -0.5), 'text-anchor': 'middle' }, g); t.textContent = Math.abs(dx); }
    if (dy !== 0) { const right = dx >= 0 && c[0] < 5; const t = P.svg('text', { class: 'rise-t', x: c[0] + (right ? 0.3 : -0.3), y: -(A[1] + B[1]) / 2 + 0.15, 'text-anchor': right ? 'start' : 'end' }, g); t.textContent = Math.abs(dy); }
  };

  /* ---------- briefing sandbox ---------- */
  const sb = { A: [-3, -1], B: [1, 2], done: {} };
  const sbSvg = $('sbsvg');
  const sbGrid = P.makeGrid(sbSvg, { R: 7 });
  const CH = [
    { id: 'five', label: 'A distance of exactly 5', test: (d2) => d2 === 25 },
    { id: 'ten', label: 'A distance of exactly 10', test: (d2) => d2 === 100 },
    { id: 'surd', label: 'A distance that is not whole', test: (d2) => d2 > 0 && !isSq(d2) },
    { id: 'flat', label: 'A flat line (same y)', test: (d2, A, B) => d2 > 0 && A[1] === B[1] },
  ];
  function renderSb() {
    const A = sb.A, B = sb.B, dx = B[0] - A[0], dy = B[1] - A[1], d2 = dx * dx + dy * dy;
    sbGrid.beam.textContent = ''; sbGrid.ships.textContent = '';
    legs(sbGrid.tri, A, B, true);
    if (d2 > 0) segment(sbGrid.beam, A, B);
    P.draggableShip(sbGrid.ships, A[0], A[1], 'A', 'A');
    P.draggableShip(sbGrid.ships, B[0], B[1], 'B', 'B');
    $('sb-readout').innerHTML =
      `<div class="row"><span>A${P.pt(A)}</span><span>B${P.pt(B)}</span></div>` +
      `<div>x₂ − x₁ = ${N(B[0])} − ${br(A[0])} = <b>${N(dx)}</b></div>` +
      `<div>y₂ − y₁ = ${N(B[1])} − ${br(A[1])} = <b>${N(dy)}</b></div>` +
      `<div>d = √(${br(dx)}² + ${br(dy)}²) = √(${dx * dx} + ${dy * dy}) = √${d2}</div>` +
      `<div>distance = ${d2 === 0 ? '<b class="big">0</b> (same point)' : `<b class="big">${isSq(d2) ? Math.sqrt(d2) : D.surdText(d2)}</b>${isSq(d2) ? '' : ' ≈ ' + Math.sqrt(d2).toFixed(1)}`}</div>`;
    CH.forEach((c) => { if (c.test(d2, A, B)) sb.done[c.id] = true; });
    $('sb-chips').innerHTML = CH.map((c) => `<span class="chip${sb.done[c.id] ? ' ok' : ''}"><span class="box">${sb.done[c.id] ? '✓' : ''}</span>${c.label}</span>`).join('');
  }
  P.dragShips(sbSvg, sb, renderSb, 6);
  renderSb();

  /* ---------- warm-up ---------- */
  let wq = null, wMiss = 0, wDone = false;
  function wuNew() {
    wq = D.practice(); wMiss = 0; wDone = false;
    $('wu-radar').innerHTML = `<div class="status">Camera offline &middot; radar contacts only</div>` +
      `<div class="contact"><span class="nm">A</span><span class="xy">${P.pt(wq.A)}</span></div>` +
      `<div class="contact"><span class="nm">B</span><span class="xy">${P.pt(wq.B)}</span></div>`;
    $('wu-ans').value = ''; $('wu-ans').disabled = false; $('wu-fb').innerHTML = ''; $('wu-sol').innerHTML = '';
  }
  const wuSol = () => { $('wu-sol').innerHTML = `<div class="solution"><h3>Check against your scrap paper</h3><ol>${wq.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>`; };
  $('wu-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (wDone) return;
    const r = D.evalTyped(wq, [$('wu-ans').value]);
    if (r.status === 'invalid') { $('wu-fb').innerHTML = '<div class="feedback">Enter a whole number, a surd like <span class="kbd">√13</span>, or a decimal like <span class="kbd">6.4</span>. That didn’t count.</div>'; return; }
    if (r.status === 'correct') { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback hit"><b>Correct.</b> d = ${distHTML(wq.d2s[0])}.${r.items[0].note} Press New pair to try another.</div>`; wuSol(); return; }
    wMiss += 1;
    if (wMiss >= 3) { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not this time.</b> d = ${distHTML(wq.d2s[0])}. Compare with your scrap paper.</div>`; wuSol(); }
    else $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not quite.</b> ${r.items[0].diag}${wMiss === 2 ? '<br><br>' + D.nudge(wq) : ''}</div>`;
  });
  $('wu-new').addEventListener('click', wuNew);
  wuNew();

  /* ---------- scaffold: drag the numbers into the formula ---------- */
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  P.Scaffold({
    chips: { ax: 'x1', bx: 'x2', ay: 'y1', by: 'y2' },
    slotOrder: ['x2', 'x1', 'y2', 'y1'],
    title: 'Distance formula',
    newQ: () => D.practice(),
    chipVal: (q, id) => ({ ax: q.A[0], ay: q.A[1], bx: q.B[0], by: q.B[1] }[id]),
    chipDesc: { ax: 'the x of A', bx: 'the x of B', ay: 'the y of A', by: 'the y of B' },
    chipLab: { ax: 'x of A', ay: 'y of A', bx: 'x of B', by: 'y of B' },
    coordsHTML: (chip) => `<span class="pt">A(${chip('ax')}, ${chip('ay')})</span><span class="pt">B(${chip('bx')}, ${chip('by')})</span>`,
    slotLab: { x1: 'x₁', x2: 'x₂', y1: 'y₁', y2: 'y₂' },
    slotShow: (q, s, v) => (s === 'x1' || s === 'y1' ? br(v) : N(v)),
    formulaHTML: (slot) =>
      `<div class="dd-row"><span class="op">d = √( (x₂ − x₁)² + (y₂ − y₁)² ), where</span></div>` +
      `<div class="dd-row"><span>x₂ − x₁ =</span>${slot('x2')}<span class="op">−</span>${slot('x1')}</div>` +
      `<div class="dd-row"><span>y₂ − y₁ =</span>${slot('y2')}<span class="op">−</span>${slot('y1')}</div>`,
    mismatch(id, slot) {
      const D2 = { ax: 'the x of A', bx: 'the x of B', ay: 'the y of A', by: 'the y of B' }[id];
      const isX = id[1] === 'x', slotX = slot[0] === 'x';
      const L = { x1: 'x₁', x2: 'x₂', y1: 'y₁', y2: 'y₂' }[slot];
      return isX !== slotX ? `That is ${D2}. The box for ${L} needs ${slotX ? 'an x-value' : 'a y-value'}.`
        : `That is ${D2}. The box for ${L} needs ${slotX ? 'the x' : 'the y'} of ${slot[1] === '1' ? 'A' : 'B'} (the ${slot[1] === '1' ? 'first' : 'second'} point).`;
    },
    givenRows: (q) => [{ l: 'Given', t: `A${P.pt(q.A)} and B${P.pt(q.B)}` }, { l: 'Method', t: 'd = √((x₂ − x₁)² + (y₂ − y₁)²)', n: 'Pythagoras on the two points' }],
    filledRows: (q) => [{ l: 'Working', t: `x₂ − x₁ = ${N(q.B[0])} − ${br(q.A[0])}`, need: ['x1', 'x2'], n: 'second x minus first x' }, { l: '', t: `y₂ − y₁ = ${N(q.B[1])} − ${br(q.A[1])}`, need: ['y1', 'y2'], n: 'second y minus first y' }],
    doneRow: (q) => `d = ${distHTML(q.d2s[0])}`,
    doneNote: (q) => (isSq(q.d2s[0]) ? 'a whole number: a perfect square' : 'exact value, then 1 d.p.'),
    stages(q) {
      const dx = q.B[0] - q.A[0], dy = q.B[1] - q.A[1], dx2 = dx * dx, dy2 = dy * dy, sum = dx2 + dy2;
      const subHint = (a, b, sub) => (u) => (near(u.val, -sub) ? 'Check the order: it is the second point minus the first, ' + N(b) + ' − ' + br(a) + '. Squaring would hide the sign, but write it correctly.'
        : near(u.val, a + b) && a >= 0 ? 'You added. Find the difference: second value minus first value, ' + N(b) + ' − ' + br(a) + '.' : near(Math.abs(u.val), Math.abs(a + b)) && a < 0 ? 'Subtracting a negative number adds: ' + N(b) + ' − ' + br(a) + ' = ' + N(b) + ' + ' + N(-a) + '.' : 'Subtract: ' + N(b) + ' − ' + br(a) + '.');
      const sqHint = (v) => (u) => (near(u.val, 2 * v) ? 'Squaring means multiplying by itself, not doubling.' : near(u.val, -v * v) ? 'A negative number squared is positive: ' + br(v) + ' × ' + br(v) + '.' : `Multiply ${br(v)} by itself: ${br(v)} × ${br(v)}.`);
      return [
        { lab: `x-difference: ${N(q.B[0])} − ${br(q.A[0])} =`, val: dx, row: `x-difference = ${N(dx)}`, pre: 'x-difference = ', note: q.A[0] < 0 ? 'minus a negative is plus' : 'subtract the x-values', hint: subHint(q.A[0], q.B[0], dx), reveal: `The answer is ${N(dx)}. Type it in to carry on.` },
        { lab: `y-difference: ${N(q.B[1])} − ${br(q.A[1])} =`, val: dy, row: `y-difference = ${N(dy)}`, pre: 'y-difference = ', note: q.A[1] < 0 ? 'minus a negative is plus' : 'subtract the y-values', hint: subHint(q.A[1], q.B[1], dy), reveal: `The answer is ${N(dy)}. Type it in to carry on.` },
        { lab: `Square the x-difference: ${br(dx)}² =`, val: dx2, row: `d = √(${dx2} + ${br(dy)}²)`, pre: 'd = √(', post: ` + ${br(dy)}²)`, note: 'square the x-difference', hint: sqHint(dx), reveal: `The answer is ${dx2}. Type it in to carry on.` },
        { lab: `Square the y-difference: ${br(dy)}² =`, val: dy2, tail: `= √(${dx2} + ${dy2})`, pre: `= √(${dx2} + `, post: ')', note: 'square the y-difference', hint: sqHint(dy), reveal: `The answer is ${dy2}. Type it in to carry on.` },
        { lab: `Add the squares: ${dx2} + ${dy2} =`, val: sum, tail: `= √${sum}`, pre: '= √', note: 'add the squares', hint: (u) => (near(u.val, dx2 - dy2) || near(u.val, dy2 - dx2) ? 'You subtracted. Pythagoras <b>adds</b> the two squares.' : `Add ${dx2} + ${dy2}.`), reveal: `The answer is ${sum}. Type it in to carry on.` },
        { lab: `Square root: √${sum} = (whole number, √ form, or 1 d.p.)`,
          check(raw) {
            const r = D.checkOne(raw, sum, 'either', { pair: [q.A, q.B] });
            if (r.invalid) return { status: 'invalid', msg: 'Enter a whole number, a surd like √13, or a decimal. That didn’t count.' };
            return r.ok ? { status: 'ok' } : { status: 'wrong', msg: near(Math.sqrt(sum) * Math.sqrt(sum), sum) && isSq(sum) ? `√${sum} is a whole number. Which number multiplied by itself gives ${sum}?` : `Take the square root of ${sum}. If it is not a whole number, write √${sum} (or its simplest surd form) or round to 1 d.p.` };
          },
          pre: '= ', note: 'square root',
          tail: isSq(sum) ? `= <b>${Math.sqrt(sum)}</b>` : D.surdText(sum) === '√' + sum ? `≈ <b>${Math.sqrt(sum).toFixed(1)}</b>` : `= <b>${D.surdText(sum)}</b> ≈ ${Math.sqrt(sum).toFixed(1)}`,
          reveal: `The answer is ${isSq(sum) ? Math.sqrt(sum) : D.surdText(sum) + ' (about ' + Math.sqrt(sum).toFixed(1) + ')'}. Type it in to carry on.` },
      ];
    },
  });

  /* ---------- missions ---------- */
  const fits = (q) => q.pairs.every(([p, r]) => [p, r].every((pt) => Math.abs(pt[0]) <= 7 && Math.abs(pt[1]) <= 7)) && (q.kind !== 'two' || [q.T, q.A, q.B].every((pt) => Math.abs(pt[0]) <= 7 && Math.abs(pt[1]) <= 7));
  const scene = (g, q) => {
    q.pairs.forEach(([p, r], i) => { segment(g.beam, p, r); legs(i ? P.svg('g', {}, g.tri) : g.tri, p, r, q.kind !== 'two'); });
    if (q.kind === 'two') {
      P.shipShape(g.ships, q.T[0], q.T[1], 'T'); P.shipShape(g.ships, q.A[0], q.A[1], 'A'); P.shipShape(g.ships, q.B[0], q.B[1], 'B');
    } else { P.shipShape(g.ships, q.A[0], q.A[1], 'A'); P.shipShape(g.ships, q.B[0], q.B[1], 'B'); }
  };

  P.Shell({
    key: 'potc.distance.v1',
    core: D,

    renderFigure(q, it, fig) {
      const done = it.status !== 'open';
      if (q.kind === 'graph') {
        fig.innerHTML = `<div class="chart"><svg id="qsvg" role="img" aria-label="Grid with ships A and B"></svg></div>`;
        const g = P.makeGrid($('qsvg'), { R: 7 });
        if (done) scene(g, q); else { P.shipShape(g.ships, q.A[0], q.A[1], 'A'); P.shipShape(g.ships, q.B[0], q.B[1], 'B'); }
        return;
      }
      if (done && fits(q)) {
        fig.innerHTML = `<div class="chart"><svg id="qsvg" role="img" aria-label="Grid showing the ships and the distance between them"></svg></div>`;
        scene(P.makeGrid($('qsvg'), { R: 7 }), q);
        return;
      }
      const c = (n, pt) => `<div class="contact"><span class="nm">${n}</span><span class="xy">${P.pt(pt)}</span></div>`;
      const rows = q.kind === 'beam'
        ? `<div class="contact"><span class="nm">Beam</span><span class="xy">${D.eq(q.m, q.c)}</span></div><div class="contact"><span class="nm">Ships at</span><span class="xy">x = ${N(q.A[0])}, x = ${N(q.B[0])}</span></div>`
        : q.kind === 'two' ? c('T · target', q.T) + c('A', q.A) + c('B', q.B) : c('A', q.A) + c('B', q.B);
      fig.innerHTML = `<div class="radar-off"><div class="status">Camera offline &middot; radar contacts only</div>${rows}<p class="muted" style="font-size:15px">No grid on this one. Use the coordinates and Pythagoras.</p></div>`;
    },

    extra: (q, it, done) => (q.kind === 'graph' && !done ? '<p class="muted" style="margin-bottom:12px;font-size:15.5px">Read both coordinates from the grid and copy them onto your paper. Then calculate.</p>' : ''),
    answerHTML: (q, it, done, fire) => P.fieldsHTML(D.fieldSpecs(q), it, done, fire),
    collect(q, it) { P.collectFields(D.fieldSpecs(q).length, it); },

    evaluate(q, it) {
      const r = D.evalTyped(q, it.data.raw || []);
      if (r.status === 'invalid') return { status: 'invalid', html: 'Enter a whole number, a surd like <span class="kbd">√13</span>, or a decimal like <span class="kbd">6.4</span>. That wasn’t counted as a shot.' };
      it.data.res = r.items.map((i) => i.ok);
      if (r.status === 'correct') {
        const note = r.items.map((i) => i.note || '').join('');
        const txt = q.d2s.map((d2, i) => (q.kind === 'two' ? ['TA', 'TB'][i] + ' = ' : 'd = ') + distHTML(d2)).join(', ');
        return { status: 'correct', detail: txt + '.' + note };
      }
      return { status: 'wrong', msg: D.missMessage(q, r), items: r.items };
    },
    genericMiss: 'Not quite. Subtract, square, add, then square root.',
    nudge: (q) => D.nudge(q),
    revealDetail: (q) => `The ${q.kind === 'two' ? 'distances were ' : 'distance was '}${q.d2s.map((d2) => distHTML(d2)).join(' and ')}. Compare the working below with your paper and correct it in a different colour.`,
    afterRender(q, it, api, done) { if (!done) P.focusFields(D.fieldSpecs(q).length, it); },
  });
})();

/* ---------- symbol keypad: inserts √ into the answer box last used ---------- */
(function () {
  const bar = document.createElement('div');
  bar.className = 'symkeys';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Symbol keypad');
  bar.innerHTML = '<span class="lab">Keypad</span>' +
    '<button type="button" data-ins="√" aria-label="Square root symbol" title="Square root">√</button>' +
    '<button type="button" data-ins="(" aria-label="Open bracket">(</button>' +
    '<button type="button" data-ins=")" aria-label="Close bracket">)</button>';
  document.body.appendChild(bar);
  document.body.style.paddingBottom = '88px'; // so the keypad never hides the last content
  let last = null;
  const isText = (e) => e && e.tagName === 'INPUT' && /^(text|search|)$/.test(e.type) && !e.disabled && !e.readOnly;
  document.addEventListener('focusin', (ev) => { if (isText(ev.target)) last = ev.target; });
  // keep focus in the input when a key is pressed with the mouse
  bar.addEventListener('mousedown', (ev) => ev.preventDefault());
  bar.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-ins]');
    if (!b) return;
    let el = last;
    if (!isText(el) || !document.contains(el)) el = document.querySelector('#ans0:not([disabled]),#dd-in:not([disabled]),#wu-ans:not([disabled])');
    if (!isText(el)) return;
    const s = el.selectionStart == null ? el.value.length : el.selectionStart;
    const e = el.selectionEnd == null ? s : el.selectionEnd;
    el.value = el.value.slice(0, s) + b.dataset.ins + el.value.slice(e);
    el.focus();
    const pos = s + b.dataset.ins.length;
    try { el.setSelectionRange(pos, pos); } catch (_) {}
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
})();
