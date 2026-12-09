/* Number patterns module: briefing sandbox, warm-up, shell hooks */
(function () {
  'use strict';
  const P = window.POTC, T = P.patterns, N = P.n;
  const $ = (id) => document.getElementById(id);

  const table = (xs, ys, opts) => {
    opts = opts || {};
    const ask = opts.ask || [], found = opts.found || {};
    const cells = (arr, isY) => arr.map((v, i) => {
      if (isY && ask.includes(i)) {
        return found[i] != null ? `<td class="found">${N(found[i])}</td>` : '<td class="ask">?</td>';
      }
      return `<td>${N(v)}</td>`;
    }).join('');
    let step = '';
    if (opts.steps) step = `<tr><td class="stepcell" style="border:0"></td>${xs.slice(1).map((x, i) => `<td class="stepcell" colspan="1">${i === 0 ? '' : ''}</td>`).join('')}<td class="stepcell"></td></tr>`;
    return `<div class="vt-wrap"><table class="vt" aria-label="Table of values"><tr><th scope="row">x</th>${cells(xs, false)}</tr><tr><th scope="row">y</th>${cells(ys, true)}</tr></table></div>`;
  };

  /* ---------- briefing sandbox: m and c sliders on the grid ---------- */
  const sb = { m: 2, c: 1, done: {} };
  const sbSvg = $('sbsvg');
  const sbGrid = P.makeGrid(sbSvg, { R: 7 });
  const CH = [
    { id: 'c0', label: 'Through the origin', test: (s) => s.c === 0 && s.m !== 0 },
    { id: 'neg', label: 'Slopes down', test: (s) => s.m < 0 },
    { id: 'flat', label: 'Flat beam', test: (s) => s.m === 0 },
    { id: 'c3', label: 'Crosses the y-axis at 3', test: (s) => s.c === 3 },
    { id: 'm3', label: 'Steep: m = 3', test: (s) => s.m === 3 },
  ];
  function renderSb() {
    const { m, c } = sb;
    P.drawBeam(sbGrid.beam, [0, c], [1, c + m], 7);
    sbGrid.tri.textContent = '';
    sbGrid.ships.textContent = '';
    for (let x = -3; x <= 3; x++) {
      const y = m * x + c;
      if (Math.abs(y) <= 7) P.shipShape(sbGrid.ships, x, y, x === 0 ? '' : '', { cls: x === 0 ? '' : '' });
    }
    $('sb-m').textContent = N(m); $('sb-c').textContent = N(c);
    const rows = [-2, -1, 0, 1, 2].map((x) => `<td>${m * x + c}</td>`.replace(/-/g, '−')).join('');
    $('sb-readout').innerHTML =
      `<div class="row"><b class="big">${T.eqText(m, c)}</b></div>` +
      `<div class="vt-wrap"><table class="vt" style="font-size:16px"><tr><th scope="row">x</th>${[-2, -1, 0, 1, 2].map((x) => `<td>${N(x)}</td>`).join('')}</tr><tr><th scope="row">y</th>${rows}</tr></table></div>` +
      `<div>y goes ${m > 0 ? 'up' : m < 0 ? 'down' : 'nowhere'} by <b>${Math.abs(m)}</b> each time x goes up by 1. When x = 0, y = <b>${N(c)}</b>.</div>`;
    CH.forEach((x) => { if (x.test(sb)) sb.done[x.id] = true; });
    $('sb-chips').innerHTML = CH.map((x) => `<span class="chip${sb.done[x.id] ? ' ok' : ''}"><span class="box">${sb.done[x.id] ? '✓' : ''}</span>${x.label}</span>`).join('');
  }
  document.querySelectorAll('[data-adj]').forEach((b) => b.addEventListener('click', () => {
    const [k, d] = b.dataset.adj.split(':');
    sb[k] = Math.max(-5, Math.min(5, sb[k] + parseInt(d, 10)));
    renderSb();
  }));
  renderSb();


  /* ---------- guided practice: build the rule from a table ---------- */
  (function () {
    const br = (x) => (x < 0 ? '(' + N(x) + ')' : String(x));
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    const pick = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    let cur = null;
    function newQ() {
      let m = 0; while (m === 0) m = (Math.random() < 0.5 ? -1 : 1) * pick(1, 6);
      let c = 0; while (c === 0) c = pick(-8, 8);
      const a = pick(1, 3), d = pick(1, 2);
      const xs = [0, 1, 2, 3].map((k) => a + d * k), ys = xs.map((x) => m * x + c);
      cur = { m, c, xs, ys };
      return cur;
    }
    P.Scaffold({
      title: 'Finding the rule',
      newLabel: 'New table',
      chips: { ax: 'x1', bx: 'x2', ay: 'y1', by: 'y2' },
      slotOrder: ['y2', 'y1', 'x2', 'x1'],
      newQ,
      chipVal: (q, id) => ({ ax: q.xs[0], bx: q.xs[1], ay: q.ys[0], by: q.ys[1] }[id]),
      chipDesc: { ax: 'the first x', bx: 'the second x', ay: 'the first y', by: 'the second y' },
      chipLab: { ax: '1st x', bx: '2nd x', ay: '1st y', by: '2nd y' },
      coordsHTML: (chip) => `<div class="vt-wrap"><table class="vt dd-vt" aria-label="Table of values"><tr><th scope="row">x</th><td>${chip('ax')}</td><td>${chip('bx')}</td><td>${N(cur.xs[2])}</td><td>${N(cur.xs[3])}</td></tr><tr><th scope="row">y</th><td>${chip('ay')}</td><td>${chip('by')}</td><td>${N(cur.ys[2])}</td><td>${N(cur.ys[3])}</td></tr></table></div>`,
      slotLab: { x1: 'x₁', x2: 'x₂', y1: 'y₁', y2: 'y₂' },
      slotShow: (q, s, v) => (s === 'x1' || s === 'y1' ? br(v) : N(v)),
      formulaHTML: (slot) =>
        `<div class="dd-row"><span>change in y =</span>${slot('y2')}<span class="op">−</span>${slot('y1')}</div>` +
        `<div class="dd-row"><span>change in x =</span>${slot('x2')}<span class="op">−</span>${slot('x1')}</div>` +
        `<div class="dd-row"><span class="op">m = change in y ÷ change in x</span></div>`,
      mismatch(id, slot) {
        const D = { ax: 'the first x', bx: 'the second x', ay: 'the first y', by: 'the second y' }[id];
        const isX = id[1] === 'x', slotX = slot[0] === 'x';
        const L = { x1: 'x₁', x2: 'x₂', y1: 'y₁', y2: 'y₂' }[slot];
        return isX !== slotX ? `That is ${D}. The box for ${L} needs ${slotX ? 'an x-value' : 'a y-value'}.`
          : `That is ${D}. The box for ${L} needs the ${slot[1] === '1' ? 'first' : 'second'} ${slotX ? 'x' : 'y'} in the table.`;
      },
      givenRows: (q) => [
        { l: 'Given', t: `x: ${q.xs.map(N).join(', ')} and y: ${q.ys.map(N).join(', ')}` },
        { l: 'Method', t: 'y = mx + c. m = change in y ÷ change in x. Then find c', n: 'm first, then c' },
      ],
      filledRows: (q) => [
        { l: 'Working', t: `change in y = ${N(q.ys[1])} − ${br(q.ys[0])}`, need: ['y1', 'y2'], n: 'second y minus first y' },
        { l: '', t: `change in x = ${N(q.xs[1])} − ${br(q.xs[0])}`, need: ['x1', 'x2'], n: 'second x minus first x' },
      ],
      doneRow: (q) => `<b>${T.eqText(q.m, q.c)}</b>`,
      doneNote: () => 'rule found and checked',
      stages(q) {
        const [x1, x2, x3] = q.xs, [y1, y2, y3] = q.ys, dy = y2 - y1, dx = x2 - x1, m = q.m, c = q.c, prod = m * x1;
        const rev = (v) => `The answer is ${N(v)}. Type it in to carry on.`;
        const sign = c >= 0 ? '+ ' + c : '− ' + Math.abs(c);
        return [
          { lab: `Change in y: ${N(y2)} − ${br(y1)} =`, val: dy, row: `change in y = ${N(dy)}`, pre: 'change in y = ', note: 'second y minus first y',
            hint: (u) => (near(u.val, -dy) ? 'Check the order: second y minus first y.' : 'Subtract: ' + N(y2) + ' − ' + br(y1) + '.'), reveal: rev(dy) },
          { lab: `Change in x: ${N(x2)} − ${br(x1)} =`, val: dx, row: `change in x = ${N(dx)}`, pre: 'change in x = ', note: 'second x minus first x',
            hint: (u) => (near(u.val, -dx) ? 'Check the order: second x minus first x.' : 'Subtract: ' + N(x2) + ' − ' + br(x1) + '.'), reveal: rev(dx) },
          { lab: `Gradient: m = ${N(dy)} ÷ ${N(dx)} =`, val: m, row: `m = ${N(dy)} ÷ ${N(dx)} = <b>${N(m)}</b>`, pre: `m = ${N(dy)} ÷ ${N(dx)} = `, note: 'm is the gradient',
            hint: (u) => (near(u.val, dy) ? 'That is the change in y. Divide it by the change in x to get m.' : near(u.val * m, 1) ? 'Upside down: divide the change in y by the change in x.' : `Divide ${N(dy)} by ${N(dx)}.`), reveal: rev(m) },
          { lab: `Put x = ${N(x1)} and y = ${N(y1)} into y = mx + c. First work out m × x: ${br(m)} × ${br(x1)} =`, val: prod,
            row: `${N(y1)} = ${br(m)} × ${br(x1)} + c = ${N(prod)} + c`, pre: `${N(y1)} = ${br(m)} × ${br(x1)} + c = `, post: ' + c', note: 'substitute a pair from the table',
            hint: () => `Multiply the gradient by x: ${br(m)} × ${br(x1)}.`, reveal: rev(prod) },
          { lab: `${N(y1)} = ${N(prod)} + c, so c = ${N(y1)} − ${br(prod)} =`, val: c, row: `c = ${N(y1)} − ${br(prod)} = <b>${N(c)}</b>`, pre: `c = ${N(y1)} − ${br(prod)} = `, note: 'c is where the line meets the y-axis',
            hint: (u) => (near(u.val, y1 + prod) ? 'Move the product across by subtracting it, not adding: c = y − m × x.' : `Subtract ${br(prod)} from ${N(y1)}.`), reveal: rev(c) },
          { lab: 'Write the rule in the form y = mx + c:',
            check(raw) {
              const r = T.parseEq(raw);
              if (!r || r === 'frac' || !r.hasX) return { status: 'invalid', msg: 'Write the rule like y = 3x + 2, with x in it.' };
              if (r.m === m && r.c === c) return { status: 'ok' };
              if (r.m === c && r.c === m) return { status: 'wrong', msg: 'You have swapped m and c. m is the gradient (the number with x) and c is the number on its own.' };
              return { status: 'wrong', msg: `Use the m = ${N(m)} and c = ${N(c)} you found.` };
            },
            row: `${T.eqText(m, c)}`, pre: '', note: 'm and c into y = mx + c', reveal: `The rule is ${T.eqText(m, c)}. Type it in to carry on.` },
          { lab: `Check with the next column: put x = ${N(x3)} into your rule. y =`, val: y3,
            row: `check x = ${N(x3)}: y = ${br(m)} × ${br(x3)} ${sign} = <b>${N(y3)}</b>`, pre: `check x = ${N(x3)}: y = ${br(m)} × ${br(x3)} ${sign} = `, note: 'it matches the table, so the rule works',
            hint: () => `Work out ${br(m)} × ${br(x3)} ${sign}.`, reveal: rev(y3) },
        ];
      },
    });
  })();

  /* ---------- warm-up: write the rule from a table ---------- */
  let wq = null, wMiss = 0, wDone = false;
  function wuNew() {
    wq = T.practice(); wMiss = 0; wDone = false;
    $('wu-radar').innerHTML = `<div class="status">Convoy log</div>${table(wq.xs, wq.ys)}<p class="muted" style="font-size:15px">x = 0 is in the table, so you can read c straight off.</p>`;
    $('wu-ans').value = ''; $('wu-ans').disabled = false; $('wu-fb').innerHTML = ''; $('wu-sol').innerHTML = '';
  }
  const wuSol = () => { $('wu-sol').innerHTML = `<div class="solution"><h3>Check against your scrap paper</h3><ol>${wq.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>`; };
  $('wu-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (wDone) return;
    const u = T.parseEq($('wu-ans').value);
    if (u === null || u === 'frac') { $('wu-fb').innerHTML = '<div class="feedback">Write the rule like <span class="kbd">y = 3x + 2</span>. Whole numbers only. That didn’t count.</div>'; return; }
    const d = T.diagnoseEq(wq, u);
    if (!d) { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback hit"><b>Correct.</b> ${T.eqText(wq.m, wq.c)}. Press New table to try another.</div>`; wuSol(); return; }
    wMiss += 1;
    if (wMiss >= 3) { wDone = true; $('wu-ans').disabled = true; $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not this time.</b> The rule was ${T.eqText(wq.m, wq.c)}. Compare with your scrap paper.</div>`; wuSol(); }
    else $('wu-fb').innerHTML = `<div class="feedback miss"><b>Not quite.</b> ${d}${wMiss === 2 ? '<br><br>' + T.nudge(wq, { items: [] }) : ''}</div>`;
  });
  $('wu-new').addEventListener('click', wuNew);
  wuNew();

  /* ---------- missions ---------- */
  const specsOf = (q) => T.fieldSpecs(q);
  const onDone = (g, q) => {
    const m = q.m, c = q.c;
    P.drawBeam(g.beam, [0, c], [1, c + m], 7);
  };

  P.Shell({
    key: 'potc.patterns.v1',
    core: T,
    gateText: (q) => (q.lite ? 'My working is set out on paper: Given, Working, Answer.' : 'My working is set out on paper: Given, Method, Working, Answer.'),
    canFire: (q, it) => q.kind !== 'plot' || P.plot.canFire(q, it),

    renderFigure(q, it, fig) {
      const done = it.status !== 'open';
      if (q.kind === 'plot') { P.plot.figure(fig, q, it, { onDone: onDone }); return; }
      if (q.kind === 'cont') {
        const ask = [4, 5], xs = q.xs.concat(ask), ys = q.ys.slice(0, 4).concat(q.answers);
        const found = {}; if (done) { found[4] = q.answers[0]; found[5] = q.answers[1]; }
        fig.innerHTML = `<div class="rulebox"><div class="cap">Convoy log</div>${table(xs, ys.map((v, i) => v), { ask: [4, 5], found })}</div>`;
        return;
      }
      if (q.kind === 'sub') {
        fig.innerHTML = `<div class="rulebox"><div class="cap">Rule</div><div class="eq">${T.eqText(q.m, q.c)}</div><p class="muted" style="font-size:15.5px">${q.ask.length > 1 ? 'Find y for each value of x.' : 'Find y when x = ' + N(q.ask[0]) + '.'} Substitute, then calculate.</p></div>`;
        return;
      }
      if (q.kind === 'eq') {
        fig.innerHTML = `<div class="rulebox"><div class="cap">Convoy log</div>${table(q.xs, q.ys)}<p class="muted" style="font-size:15.5px">${done ? '' : 'The rule has the form y = mx + c.'}</p></div>`;
        return;
      }
      fig.innerHTML = `<div class="rulebox"><div class="cap">Supply ledger</div><p style="font-size:18px">${q.prompt.split('Let <b>')[0]}</p><div class="mc-split"><div><b class="c">c</b> = the amount at the start (x = 0)</div><div><b class="m">m</b> = the change for each 1 step of x</div></div></div>`;
    },

    extra: (q, it, done) => (q.kind === 'plot' && !done
      ? '<p class="muted" style="margin-bottom:12px;font-size:15.5px">On paper, make a table of values first. Then plot each point on your own axes or a <a href="grids.html" target="_blank" rel="noopener">printable grid</a>.</p>' : ''),

    answerHTML(q, it, done, fire) {
      if (q.kind === 'plot') return P.plot.answerHTML(q, it, done, fire, (qq, i) => `${qq.labels[i]} &middot; x = ${N(qq.xs[i])}`);
      return P.fieldsHTML(specsOf(q), it, done, fire);
    },
    collect(q, it) { if (q.kind !== 'plot') P.collectFields(specsOf(q).length, it); },

    evaluate(q, it) {
      if (q.kind === 'plot') {
        const r = T.evalPlot(q, it.data.pl || []);
        if (r.status === 'invalid') return { status: 'invalid', html: 'Place every ship on the grid first.' };
        it.data.res = r.items.map((i) => i.ok);
        if (r.status === 'correct') return { status: 'correct', detail: 'All three ships on the mark, in a straight line.' };
        return { status: 'wrong', msg: T.missMessage(q, r) };
      }
      const r = T.evalTyped(q, it.data.raw || []);
      if (r.status === 'invalid') {
        return { status: 'invalid', html: r.bad === 'eq'
          ? 'Write the rule like <span class="kbd">y = 3x + 2</span>, with x in it. That wasn’t counted as a shot.'
          : r.bad === 'eqnum' ? 'Use whole numbers in the rule, like <span class="kbd">y = 3x + 2</span>. That wasn’t counted as a shot.'
          : 'Enter each answer as a whole number, such as <span class="kbd">-7</span>. That wasn’t counted as a shot.' };
      }
      it.data.res = r.items.map((i) => i.ok);
      if (r.status === 'correct') return { status: 'correct', detail: q.kind === 'eq' ? T.eqText(q.m, q.c) + '.' : q.kind === 'real' ? `${T.eqText(T.rule(q).m, q.c)}.` : 'All values correct.' };
      return { status: 'wrong', msg: T.missMessage(q, r), items: r.items };
    },

    genericMiss: 'Not quite. Re-check the working on your paper, one line at a time.',
    nudge: (q, it, r) => T.nudge(q, r || { items: [] }),
    revealDetail: (q) => (q.kind === 'plot'
      ? `The ships were at ${q.targets.map((t, i) => q.labels[i] + ' ' + P.pt(t)).join(', ')}. Compare the working below with your paper and correct it in a different colour.`
      : q.kind === 'eq' || q.kind === 'real'
        ? `The rule was ${T.eqText(T.rule(q).m, q.c)}. Compare the working below with your paper and correct it in a different colour.`
        : `The answers were ${q.answers.map(N).join(', ')}. Compare the working below with your paper and correct it in a different colour.`),

    afterRender(q, it, api, done) {
      if (done) return;
      if (q.kind === 'plot') P.plot.after(q, it, api, done, (qq, i) => `${qq.labels[i]} &middot; x = ${N(qq.xs[i])}`);
      else P.focusFields(specsOf(q).length, it);
    },
  });
})();
